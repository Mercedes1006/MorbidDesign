import type {
  Artwork,
  AspectRatio,
  PaletteSwatch,
  ProviderConfig,
  ProviderId,
  ReferenceItem,
  StudioDraft,
  UsageLedgerEntry,
  UsageSettings,
} from '../types/atelier';
import { compileStudioPrompt } from '../utils/promptCompiler';
import { extractPaletteFromImageUrl } from '../utils/paletteExtractor';
import { evaluateBudgetGuard, isFreeProvider } from './budgetGuard';
import { getDimensionsForAspect, renderDarkroomPlate } from './darkroomEngine';

export interface ProviderMeta {
  id: ProviderId;
  name: string;
  shortName: string;
  isFree: boolean;
  requiresKey: boolean;
  description: string;
  models: string[];
}

export interface ServerProviderStatus {
  google: boolean;
  openai: boolean;
  replicate: boolean;
}

export const PROVIDERS_CATALOG: Record<ProviderId, ProviderMeta> = {
  'atelier-darkroom': {
    id: 'atelier-darkroom',
    name: 'Atelier Darkroom Engine (Offline)',
    shortName: 'Darkroom Offline',
    isFree: true,
    requiresKey: false,
    description:
      'Deterministic local Canvas fine-art etching & chiaroscuro synthesizer. Zero API cost, instant offline plates.',
    models: ['atelier-etching-v3', 'atelier-mezzotint-v3', 'atelier-herbarium-v3'],
  },
  'google-imagen': {
    id: 'google-imagen',
    name: 'Google Gemini / Imagen',
    shortName: 'Google Imagen',
    isFree: false,
    requiresKey: true,
    description:
      'Gemini 2.5 Flash Image (with visual Moodboard reference conditioning) and Imagen 4 / 3 via Google AI Studio API.',
    models: [
      'gemini-2.5-flash-image',
      'imagen-4.0-generate-001',
      'imagen-4.0-fast-generate-001',
      'imagen-4.0-ultra-generate-001',
      'imagen-3.0-generate-002',
    ],
  },
  'openai-images': {
    id: 'openai-images',
    name: 'OpenAI Images',
    shortName: 'OpenAI',
    isFree: false,
    requiresKey: true,
    description:
      'OpenAI Images API (gpt-image-1 / dall-e-3) with strict pre-flight cost ledger tracking.',
    models: ['gpt-image-1', 'gpt-image-1-mini', 'dall-e-3'],
  },
  'replicate-flux': {
    id: 'replicate-flux',
    name: 'Replicate (FLUX / SDXL)',
    shortName: 'Replicate',
    isFree: false,
    requiresKey: true,
    description:
      'Replicate models API for FLUX 1.1 Pro, FLUX Schnell, or fine-tuned SDXL checkpoints (proxied in dev).',
    models: [
      'black-forest-labs/flux-1.1-pro',
      'black-forest-labs/flux-schnell',
      'stability-ai/sdxl',
    ],
  },
  'local-sd': {
    id: 'local-sd',
    name: 'Local Stable Diffusion / ComfyUI',
    shortName: 'Local SD',
    isFree: true,
    requiresKey: false,
    description:
      'Connects to a local Automatic1111 WebUI (port 7860) or ComfyUI bridge on your machine at $0.00 cost.',
    models: ['sdxl-dark-atelier-fp16', 'juggernaut-xl-v9', 'flux-dev-local'],
  },
};

export interface GenerationOutcome {
  ok: boolean;
  artwork?: Artwork;
  ledgerEntry: UsageLedgerEntry;
  error?: string;
}

export async function fetchServerProviderStatus(): Promise<ServerProviderStatus> {
  try {
    const res = await fetch('/api/provider-status', { signal: AbortSignal.timeout(2500) });
    if (!res.ok) return { google: false, openai: false, replicate: false };
    const data = (await res.json()) as Partial<ServerProviderStatus>;
    return {
      google: Boolean(data.google),
      openai: Boolean(data.openai),
      replicate: Boolean(data.replicate),
    };
  } catch {
    return { google: false, openai: false, replicate: false };
  }
}

export async function testGoogleConnection(
  apiKey: string,
  endpointUrl: string,
): Promise<{ ok: boolean; message: string; imageModels?: string[] }> {
  try {
    const serverStatus = await fetchServerProviderStatus();
    const trimmedKey = apiKey.trim();
    const useProxy = serverStatus.google && !trimmedKey;

    if (!trimmedKey && !useProxy) {
      return {
        ok: false,
        message: 'No Google API key configured. Enter your key or connect GEMINI_API_KEY.',
      };
    }

    const base = useProxy
      ? '/api/google/v1beta'
      : endpointUrl.replace(/\/$/, '') || 'https://generativelanguage.googleapis.com/v1beta';

    const headers: Record<string, string> = {};
    if (trimmedKey) headers['x-goog-api-key'] = trimmedKey;

    const res = await fetch(`${base}/models?pageSize=100`, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      const txt = await res.text();
      return {
        ok: false,
        message: `Google API returned HTTP ${res.status}: ${txt.slice(0, 140)}`,
      };
    }

    const json = (await res.json()) as { models?: Array<{ name?: string }> };
    const names = (json.models ?? [])
      .map((m) => (m.name ?? '').replace(/^models\//, ''))
      .filter((n) => /imagen|image/i.test(n));

    return {
      ok: true,
      imageModels: names,
      message: `Connected to Google AI Studio (${names.length > 0 ? `${names.length} image models available: ${names.slice(0, 4).join(', ')}` : 'API key valid'})`,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Google connection test failed.',
    };
  }
}

export async function testLocalSdConnection(
  endpointUrl: string,
): Promise<{ ok: boolean; message: string }> {
  try {
    const clean = endpointUrl.replace(/\/$/, '');
    const res = await fetch(`${clean}/sdapi/v1/sd-models`, {
      method: 'GET',
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) {
      return { ok: false, message: `Server responded with HTTP ${res.status}` };
    }
    const models = (await res.json()) as unknown[];
    return {
      ok: true,
      message: `Connected (${Array.isArray(models) ? models.length : 0} local models detected)`,
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? `Unreachable (${err.message}). Ensure A1111 runs with --api --cors-allow-origins=*`
          : 'Unreachable local SD server.',
    };
  }
}

function mapOpenAiSize(aspect: AspectRatio): string {
  if (aspect === '3:4' || aspect === '2:3' || aspect === '9:16') return '1024x1536';
  if (aspect === '4:3' || aspect === '16:9') return '1536x1024';
  return '1024x1024';
}

async function imageUrlToInlineData(
  imageUrl: string,
): Promise<{ mimeType: string; data: string } | null> {
  try {
    if (imageUrl.startsWith('data:')) {
      const match = imageUrl.match(/^data:([^;]+);base64,(.+)$/);
      if (match) return { mimeType: match[1], data: match[2] };
      return null;
    }
    const res = await fetch(imageUrl);
    if (!res.ok) return null;
    const blob = await res.blob();
    const mimeType = blob.type || 'image/jpeg';
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
    const base64 = dataUrl.split(',')[1];
    return base64 ? { mimeType, data: base64 } : null;
  } catch {
    return null;
  }
}

async function measureImageDimensions(
  imageUrl: string,
  fallback: { width: number; height: number },
): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () =>
      resolve({
        width: img.naturalWidth || fallback.width,
        height: img.naturalHeight || fallback.height,
      });
    img.onerror = () => resolve(fallback);
    img.src = imageUrl;
  });
}

export async function runPlateGeneration(params: {
  draft: StudioDraft;
  pinnedReferences: ReferenceItem[];
  providerConfig: ProviderConfig;
  usageSettings: UsageSettings;
  usageLedger: UsageLedgerEntry[];
  batchId?: string | null;
  parentId?: string | null;
  titleOverride?: string;
}): Promise<GenerationOutcome> {
  const {
    draft,
    pinnedReferences,
    providerConfig,
    usageSettings,
    usageLedger,
    batchId = null,
    parentId = null,
    titleOverride,
  } = params;

  const compiledPrompt = compileStudioPrompt(
    draft.freeformPrompt,
    draft.tokens,
    draft.styleBlend,
    pinnedReferences,
  );
  const now = new Date().toISOString();
  const excerpt = compiledPrompt.slice(0, 120) || draft.title;

  const guard = evaluateBudgetGuard(
    draft.provider,
    draft.tier,
    1,
    usageSettings,
    usageLedger,
  );

  if (!guard.allowed) {
    const blockedEntry: UsageLedgerEntry = {
      id: `led-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: now,
      provider: draft.provider,
      model: providerConfig.model,
      tier: draft.tier,
      status: 'blocked',
      estimatedCostUsd: guard.estimatedUnitCostUsd,
      actualCostUsd: 0,
      promptExcerpt: excerpt,
      artworkId: null,
      batchId,
      reason: guard.blockReason,
    };
    return {
      ok: false,
      ledgerEntry: blockedEntry,
      error: guard.blockReason,
    };
  }

  const seed = draft.seedLocked
    ? draft.seed
    : Math.floor(100000 + Math.random() * 899999);
  const dims = getDimensionsForAspect(draft.aspectRatio, draft.tier);
  const artworkId = `art-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const free = isFreeProvider(draft.provider);

  try {
    let imageUrl = '';
    let width = dims.width;
    let height = dims.height;
    let palette: PaletteSwatch[] = [];

    if (draft.provider === 'atelier-darkroom') {
      const refPalette = pinnedReferences.find((r) => r.colorWeight >= 30)?.palette;
      const rendered = renderDarkroomPlate({
        prompt: compiledPrompt,
        seed,
        aspectRatio: draft.aspectRatio,
        tier: draft.tier,
        referencePalette: refPalette,
      });
      imageUrl = rendered.imageUrl;
      width = rendered.width;
      height = rendered.height;
      palette = rendered.palette;
    } else if (draft.provider === 'local-sd') {
      const clean = providerConfig.endpointUrl.replace(/\/$/, '');
      const res = await fetch(`${clean}/sdapi/v1/txt2img`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: compiledPrompt,
          negative_prompt: draft.negativePrompt,
          seed,
          steps: draft.steps,
          cfg_scale: draft.cfgScale,
          width: dims.width,
          height: dims.height,
        }),
      });
      if (!res.ok) throw new Error(`Local SD returned HTTP ${res.status}`);
      const json = (await res.json()) as { images?: string[] };
      if (!json.images?.[0]) throw new Error('Local SD returned no image data.');
      imageUrl = `data:image/png;base64,${json.images[0]}`;
      palette = await extractPaletteFromImageUrl(imageUrl, 6);
    } else if (draft.provider === 'google-imagen') {
      const serverStatus = await fetchServerProviderStatus();
      const trimmedKey = providerConfig.apiKey.trim();
      const useProxy = serverStatus.google && !trimmedKey;

      if (!trimmedKey && !useProxy) {
        throw new Error(
          'Missing Google Gemini / Imagen API key. Save GEMINI_API_KEY or paste your key in Ledger & Guardrails.',
        );
      }

      const model = providerConfig.model || 'gemini-2.5-flash-image';
      const base = useProxy
        ? '/api/google/v1beta'
        : providerConfig.endpointUrl.replace(/\/$/, '') ||
          'https://generativelanguage.googleapis.com/v1beta';

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (trimmedKey) headers['x-goog-api-key'] = trimmedKey;

      const fullPrompt = draft.negativePrompt.trim()
        ? `${compiledPrompt}. Strictly avoid: ${draft.negativePrompt.trim()}.`
        : compiledPrompt;

      if (model.startsWith('gemini-')) {
        const parts: Array<
          { text: string } | { inlineData: { mimeType: string; data: string } }
        > = [];

        // Attach up to 3 pinned Moodboard references for real visual conditioning!
        const activeRefs = pinnedReferences.slice(0, 3);
        if (activeRefs.length > 0) {
          parts.push({
            text:
              'Use the attached visual reference study/studies for lighting mood, brushwork texture, and pigment harmony according to their listed weights. Generate a brand-new original fine-art image (do not copy literally):',
          });
          for (const ref of activeRefs) {
            const inline = await imageUrlToInlineData(ref.imageUrl);
            if (inline) {
              parts.push({
                text: `Reference "${ref.title}" (style influence ${ref.styleWeight}%, composition ${ref.compositionWeight}%, color harmony ${ref.colorWeight}%):`,
              });
              parts.push({ inlineData: inline });
            }
          }
        }

        parts.push({
          text: `Generate a museum-grade artwork with aspect ratio ${draft.aspectRatio}. ${fullPrompt}`,
        });

        const generationConfig: Record<string, unknown> = {
          responseModalities: ['TEXT', 'IMAGE'],
        };
        if (model.includes('2.5')) {
          generationConfig.imageConfig = { aspectRatio: draft.aspectRatio };
        }

        const res = await fetch(
          `${base}/models/${encodeURIComponent(model)}:generateContent`,
          {
            method: 'POST',
            headers,
            body: JSON.stringify({
              contents: [{ role: 'user', parts }],
              generationConfig,
            }),
          },
        );

        if (!res.ok) {
          const text = await res.text();
          throw new Error(`Google Gemini Image API error (${res.status}): ${text.slice(0, 220)}`);
        }

        const json = (await res.json()) as {
          candidates?: Array<{
            finishReason?: string;
            content?: {
              parts?: Array<{
                text?: string;
                inlineData?: { mimeType?: string; data?: string };
                inline_data?: { mime_type?: string; data?: string };
              }>;
            };
          }>;
          promptFeedback?: { blockReason?: string };
        };

        if (json.promptFeedback?.blockReason) {
          throw new Error(`Google safety filter blocked request: ${json.promptFeedback.blockReason}`);
        }

        const responseParts = json.candidates?.[0]?.content?.parts ?? [];
        const imgPart = responseParts.find((p) => p.inlineData?.data || p.inline_data?.data);
        const rawData = imgPart?.inlineData?.data ?? imgPart?.inline_data?.data;
        const mime = imgPart?.inlineData?.mimeType ?? imgPart?.inline_data?.mime_type ?? 'image/png';

        if (!rawData) {
          const textNote = responseParts.map((p) => p.text).filter(Boolean).join(' ').slice(0, 180);
          throw new Error(
            textNote
              ? `Gemini returned text instead of an image: "${textNote}"`
              : `Gemini returned no image data (finishReason: ${json.candidates?.[0]?.finishReason ?? 'unknown'}).`,
          );
        }

        imageUrl = `data:${mime};base64,${rawData}`;
        const measured = await measureImageDimensions(imageUrl, dims);
        width = measured.width;
        height = measured.height;
        palette = await extractPaletteFromImageUrl(imageUrl, 6);
      } else {
        // Imagen 4 / Imagen 3 :predict endpoint
        const res = await fetch(
          `${base}/models/${encodeURIComponent(model)}:predict`,
          {
            method: 'POST',
            headers,
            body: JSON.stringify({
              instances: [{ prompt: fullPrompt }],
              parameters: {
                sampleCount: 1,
                aspectRatio: draft.aspectRatio,
              },
            }),
          },
        );

        if (!res.ok) {
          const text = await res.text();
          throw new Error(`Google Imagen API error (${res.status}): ${text.slice(0, 220)}`);
        }

        const json = (await res.json()) as {
          predictions?: Array<{ bytesBase64Encoded?: string; mimeType?: string }>;
        };
        const pred = json.predictions?.[0];
        if (!pred?.bytesBase64Encoded) {
          throw new Error('Google Imagen returned no image bytes.');
        }

        imageUrl = `data:${pred.mimeType ?? 'image/png'};base64,${pred.bytesBase64Encoded}`;
        const measured = await measureImageDimensions(imageUrl, dims);
        width = measured.width;
        height = measured.height;
        palette = await extractPaletteFromImageUrl(imageUrl, 6);
      }
    } else if (draft.provider === 'openai-images') {
      const serverStatus = await fetchServerProviderStatus();
      const trimmedKey = providerConfig.apiKey.trim();
      const useProxy = serverStatus.openai && !trimmedKey;
      if (!trimmedKey && !useProxy) {
        throw new Error('Missing OpenAI API key. Configure it in Ledger & Guardrails.');
      }
      const endpoint = useProxy
        ? '/api/openai/v1/images/generations'
        : providerConfig.endpointUrl;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (trimmedKey) headers.Authorization = `Bearer ${trimmedKey}`;

      const model = providerConfig.model || 'gpt-image-1';
      const payload: Record<string, unknown> = {
        model,
        prompt: compiledPrompt,
        size: mapOpenAiSize(draft.aspectRatio),
      };
      if (model === 'dall-e-3') {
        payload.response_format = 'b64_json';
        payload.quality = draft.tier === 'masterpiece' ? 'hd' : 'standard';
      } else {
        payload.quality =
          draft.tier === 'masterpiece' ? 'high' : draft.tier === 'balanced' ? 'medium' : 'low';
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`OpenAI API error (${res.status}): ${text.slice(0, 180)}`);
      }
      const json = (await res.json()) as { data?: Array<{ b64_json?: string; url?: string }> };
      const first = json.data?.[0];
      if (first?.b64_json) {
        imageUrl = `data:image/png;base64,${first.b64_json}`;
      } else if (first?.url) {
        imageUrl = first.url;
      } else {
        throw new Error('OpenAI returned an empty image payload.');
      }
      const measured = await measureImageDimensions(imageUrl, dims);
      width = measured.width;
      height = measured.height;
      palette = await extractPaletteFromImageUrl(imageUrl, 6);
    } else if (draft.provider === 'replicate-flux') {
      const serverStatus = await fetchServerProviderStatus();
      const trimmedKey = providerConfig.apiKey.trim();
      const useProxy = serverStatus.replicate || !providerConfig.endpointUrl.startsWith('http');
      if (!trimmedKey && !serverStatus.replicate) {
        throw new Error('Missing Replicate API token. Configure it in Ledger & Guardrails.');
      }
      const model = providerConfig.model || 'black-forest-labs/flux-1.1-pro';
      const endpoint = useProxy
        ? `/api/replicate/v1/models/${model}/predictions`
        : `https://api.replicate.com/v1/models/${model}/predictions`;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Prefer: 'wait',
      };
      if (trimmedKey) headers.Authorization = `Bearer ${trimmedKey}`;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          input: {
            prompt: compiledPrompt,
            aspect_ratio: draft.aspectRatio,
            seed,
          },
        }),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Replicate API error (${res.status}): ${text.slice(0, 180)}`);
      }
      const json = (await res.json()) as { output?: string | string[] };
      const outUrl = Array.isArray(json.output) ? json.output[0] : json.output;
      if (!outUrl) throw new Error('Replicate did not return an output URL.');
      imageUrl = outUrl;
      const measured = await measureImageDimensions(imageUrl, dims);
      width = measured.width;
      height = measured.height;
      palette = await extractPaletteFromImageUrl(imageUrl, 6);
    }

    const artwork: Artwork = {
      id: artworkId,
      title: titleOverride || draft.title.trim() || `Atelier Plate #${seed % 1000}`,
      imageUrl,
      prompt: compiledPrompt,
      negativePrompt: draft.negativePrompt,
      tokens: structuredClone(draft.tokens),
      styleBlend: structuredClone(draft.styleBlend),
      provider: draft.provider,
      model: providerConfig.model,
      tier: draft.tier,
      aspectRatio: draft.aspectRatio,
      width,
      height,
      seed,
      steps: draft.steps,
      cfgScale: draft.cfgScale,
      estimatedCostUsd: guard.estimatedUnitCostUsd,
      actualCostUsd: free ? 0 : guard.estimatedUnitCostUsd,
      isSimulated: draft.provider === 'atelier-darkroom',
      seriesId: draft.seriesId,
      presetId: draft.presetId,
      referenceIds: pinnedReferences.map((r) => r.id),
      parentId,
      batchId,
      tags: [...draft.tags],
      rating: 0,
      favorite: false,
      notes: '',
      palette,
      createdAt: now,
    };

    const ledgerEntry: UsageLedgerEntry = {
      id: `led-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: now,
      provider: draft.provider,
      model: providerConfig.model,
      tier: draft.tier,
      status: draft.provider === 'atelier-darkroom' ? 'simulated' : 'completed',
      estimatedCostUsd: guard.estimatedUnitCostUsd,
      actualCostUsd: free ? 0 : guard.estimatedUnitCostUsd,
      promptExcerpt: excerpt,
      artworkId,
      batchId,
      reason:
        draft.provider === 'atelier-darkroom'
          ? 'Zero-Paid Darkroom Engine · Offline Plate'
          : draft.provider === 'local-sd'
            ? 'Local SD Inference ($0.00)'
            : `Live Cloud API (${providerConfig.model} · ${draft.tier})`,
    };

    return { ok: true, artwork, ledgerEntry };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Generation failed unexpectedly.';
    const failedEntry: UsageLedgerEntry = {
      id: `led-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: now,
      provider: draft.provider,
      model: providerConfig.model,
      tier: draft.tier,
      status: 'failed',
      estimatedCostUsd: guard.estimatedUnitCostUsd,
      actualCostUsd: 0,
      promptExcerpt: excerpt,
      artworkId: null,
      batchId,
      reason: message,
    };
    return { ok: false, ledgerEntry: failedEntry, error: message };
  }
}
