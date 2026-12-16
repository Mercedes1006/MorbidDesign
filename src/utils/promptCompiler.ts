import type {
  ReferenceItem,
  StyleBlendEntry,
  StudioDraft,
  VocabCategory,
  VocabularyEntry,
  WeightedToken,
} from '../types/atelier';
import { STYLE_BLEND_LIBRARY } from '../data/seedData';

export function formatWeightedToken(token: WeightedToken): string {
  const clean = token.text.trim();
  if (!clean) return '';
  if (Math.abs(token.weight - 1.0) < 0.03) {
    return clean;
  }
  return `(${clean}:${token.weight.toFixed(2)})`;
}

export function compileStudioPrompt(
  freeformPrompt: string,
  tokens: WeightedToken[],
  styleBlend: StyleBlendEntry[],
  pinnedReferences: ReferenceItem[] = [],
): string {
  const parts: string[] = [];

  if (freeformPrompt.trim()) {
    parts.push(freeformPrompt.trim());
  }

  for (const token of tokens) {
    const formatted = formatWeightedToken(token);
    if (formatted) parts.push(formatted);
  }

  for (const style of styleBlend) {
    if (style.weight <= 0) continue;
    const scale = 0.65 + (style.weight / 100) * 0.75;
    if (Math.abs(scale - 1.0) < 0.05) {
      parts.push(style.directive);
    } else {
      parts.push(`(${style.directive}:${scale.toFixed(2)})`);
    }
  }

  for (const ref of pinnedReferences) {
    const directives: string[] = [];
    if (ref.styleWeight >= 35) {
      directives.push(`echoing ${ref.title} texture (${ref.styleWeight}%)`);
    }
    if (ref.colorWeight >= 35 && ref.palette.length > 0) {
      const pigments = ref.palette
        .slice(0, 3)
        .map((p) => p.name.toLowerCase())
        .join(', ');
      directives.push(`pigment harmony of ${pigments}`);
    }
    if (ref.compositionWeight >= 40) {
      directives.push(`compositional balance guided by ${ref.title}`);
    }
    if (directives.length > 0) {
      parts.push(directives.join(', '));
    }
  }

  return parts.join(', ');
}

export interface DiffSegment {
  type: 'equal' | 'added' | 'removed';
  text: string;
}

export function computeWordDiff(before: string, after: string): DiffSegment[] {
  const a = before.trim() ? before.trim().split(/\s+/) : [];
  const b = after.trim() ? after.trim().split(/\s+/) : [];
  const m = a.length;
  const n = b.length;

  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const raw: DiffSegment[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      raw.push({ type: 'equal', text: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      raw.push({ type: 'removed', text: a[i] });
      i++;
    } else {
      raw.push({ type: 'added', text: b[j] });
      j++;
    }
  }
  while (i < m) {
    raw.push({ type: 'removed', text: a[i++] });
  }
  while (j < n) {
    raw.push({ type: 'added', text: b[j++] });
  }

  const merged: DiffSegment[] = [];
  for (const seg of raw) {
    const prev = merged[merged.length - 1];
    if (prev && prev.type === seg.type) {
      prev.text += ` ${seg.text}`;
    } else {
      merged.push({ ...seg });
    }
  }
  return merged;
}

export function composeSerendipityDraft(
  vocabulary: VocabularyEntry[],
  currentDraft: StudioDraft,
): StudioDraft {
  const pickOne = (cat: VocabCategory): VocabularyEntry | null => {
    const pool = vocabulary.filter((v) => v.category === cat);
    if (pool.length === 0) return null;
    return pool[Math.floor(Math.random() * pool.length)];
  };

  const lockedTokens = currentDraft.tokens.filter((t) => t.locked);
  const categories: VocabCategory[] = ['subject', 'medium', 'lighting', 'atmosphere', 'palette', 'texture'];
  const picked: WeightedToken[] = [...lockedTokens];

  for (const cat of categories) {
    if (picked.some((t) => t.category === cat && t.locked)) continue;
    const entry = pickOne(cat);
    if (entry && !picked.some((t) => t.text.toLowerCase() === entry.term.toLowerCase())) {
      picked.push({
        id: `ser-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        text: entry.term,
        weight: entry.defaultWeight,
        category: cat,
        locked: false,
      });
    }
  }

  const shuffledStyles = [...STYLE_BLEND_LIBRARY].sort(() => Math.random() - 0.5).slice(0, 2);
  const styleBlend: StyleBlendEntry[] = [
    { ...shuffledStyles[0], weight: 65 + Math.floor(Math.random() * 25) },
    { ...shuffledStyles[1], weight: 30 + Math.floor(Math.random() * 35) },
  ];

  const subjectName = picked.find((t) => t.category === 'subject')?.text ?? 'Nocturnal Relic';
  const titleWords = subjectName
    .split(/\s+/)
    .slice(0, 4)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  return {
    ...currentDraft,
    title: `Study — ${titleWords}`,
    freeformPrompt: 'museum-grade dark archival composition, rich shadow depth, intricate tactile surface',
    tokens: picked,
    styleBlend,
    seed: currentDraft.seedLocked ? currentDraft.seed : Math.floor(100000 + Math.random() * 899999),
  };
}
