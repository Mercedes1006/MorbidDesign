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
      'Direct browser REST call to Google Generative Language Imagen / Gemini image models using your own API key.',
    models: ['imagen-3.0-generate-002', 'gemini-2.5-flash-image'],
  },
  'openai-images': {
    id: 'openai-images',
    name: 'OpenAI Images',
    shortName: 'OpenAI',
    isFree: false,
    requiresKey: true,
    description:
      'Direct OpenAI Images API (gpt-image-1 / dall-e-3) with strict pre-flight cost ledger tracking.',
    models: ['gpt-image-1', 'dall-e-3'],
  },
  'replicate-flux': {
    id: 'replicate-flux',
    name: 'Replicate (FLUX / SDXL)',
    shortName: 'Replicate',
    isFree: false,
    requiresKey: true,
    description:
      'Replicate predictions API for FLUX 1.1 Pro, FLUX Schnell, or fine-tuned gothic SDXL checkpoints.',
    models: ['black-forest-labs/flux-1.1-pro', 'black-forest-labs/flux-schnell', 'stability-ai/sdxl'],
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

function mapOpenAiSize(aspect: AspectRatio): string {
  if (aspect === '3:4' || aspect === '2:3' || aspect === '9:16') return '1024x1536';
  if (aspect === '4:3' || aspect === '16:9') return '1536x1024';
  return '1024x1024';
}

export async function testLocalSdConnection(endpointUrl: string): Promise<{ ok: boolean; message: string }> {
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
    return { ok: true, message: `Connected (${Array.isArray(models) ? models.length : 0} local models detected)` };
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
    } else if (draft.provider === 'openai-images') {
      if (!providerConfig.apiKey.trim()) {
        throw new Error('Missing OpenAI API key. Configure it in Providers & Guardrails.');
      }
      const res = await fetch(providerConfig.endpointUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${providerConfig.apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: providerConfig.model || 'gpt-image-1',
          prompt: compiledPrompt,
          size: mapOpenAiSize(draft.aspectRatio),
          quality: draft.tier === 'masterpiece' ? 'high' : draft.tier === 'balanced' ? 'medium' : 'low',
        }),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`OpenAI API error (${res.status}): ${text.slice(0, 160)}`);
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
      palette = await extractPaletteFromImageUrl(imageUrl, 6);
    } else if (draft.provider === 'google-imagen') {
      if (!providerConfig.apiKey.trim()) {
        throw new Error('Missing Google Gemini / Imagen API key. Configure it in Providers & Guardrails.');
      }
      const model = providerConfig.model || 'imagen-3.0-generate-002';
      const base = providerConfig.endpointUrl.replace(/\/$/, '');
      const res = await fetch(
        `${base}/models/${encodeURIComponent(model)}:predict?key=${encodeURIComponent(providerConfig.apiKey.trim())}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            instances: [{ prompt: compiledPrompt }],
            parameters: {
              sampleCount: 1,
              aspectRatio: draft.aspectRatio,
            },
          }),
        },
      );
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Google Imagen API error (${res.status}): ${text.slice(0, 160)}`);
      }
      const json = (await res.json()) as {
        predictions?: Array<{ bytesBase64Encoded?: string; mimeType?: string }>;
      };
      const pred = json.predictions?.[0];
      if (!pred?.bytesBase64Encoded) {
        throw new Error('Google Imagen returned no image bytes.');
      }
      imageUrl = `data:${pred.mimeType ?? 'image/png'};base64,${pred.bytesBase64Encoded}`;
      palette = await extractPaletteFromImageUrl(imageUrl, 6);
    } else if (draft.provider === 'replicate-flux') {
      if (!providerConfig.apiKey.trim()) {
        throw new Error('Missing Replicate API token. Configure it in Providers & Guardrails.');
      }
      const res = await fetch(providerConfig.endpointUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${providerConfig.apiKey.trim()}`,
          Prefer: 'wait',
        },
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
        throw new Error(`Replicate API error (${res.status}): ${text.slice(0, 160)}`);
      }
      const json = (await res.json()) as { output?: string | string[] };
      const outUrl = Array.isArray(json.output) ? json.output[0] : json.output;
      if (!outUrl) throw new Error('Replicate did not return an output URL.');
      imageUrl = outUrl;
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
            : `Live Cloud API (${draft.tier})`,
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
