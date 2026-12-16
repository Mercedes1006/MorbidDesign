import type { StyleBlendEntry, VocabCategory, WeightedToken } from '../types/atelier';

export type OracleSuit = 'relics' | 'lantern' | 'burin' | 'pigment';

export interface OracleCard {
  id: string;
  numeral: string;
  name: string;
  suit: OracleSuit;
  suitLabel: string;
  sigil: 'moth' | 'chalice' | 'astrolabe' | 'skull' | 'flame' | 'eclipse' | 'arch' | 'blade' | 'flower' | 'eye' | 'hourglass' | 'key';
  uprightMeaning: string;
  reversedMeaning: string;
  uprightToken: { text: string; category: VocabCategory; weight: number };
  reversedToken: { text: string; category: VocabCategory; weight: number };
  styleHintId?: string;
  tag: string;
}

export interface DrawnOracleCard {
  slot: 'vessel' | 'illumination' | 'alchemy';
  slotTitle: string;
  card: OracleCard;
  reversed: boolean;
  locked: boolean;
}

export const MORBID_ORACLE_DECK: OracleCard[] = [
  // Suit I: Bones & Relics (Subject / Form)
  {
    id: 'ora-1',
    numeral: 'I',
    name: 'The Tarnished Cloche',
    suit: 'relics',
    suitLabel: 'Bones & Relics',
    sigil: 'moth',
    uprightMeaning: 'Preserved fragility sealed behind antique glass and oxidized brass.',
    reversedMeaning: 'Shattered specimen vitrine with moths escaping into candle smoke.',
    uprightToken: {
      text: "death's-head hawkmoth inside tarnished glass bell-jar reliquary",
      category: 'subject',
      weight: 1.25,
    },
    reversedToken: {
      text: 'cracked glass specimen dome with nocturnal moths emerging into ash',
      category: 'subject',
      weight: 1.3,
    },
    styleHintId: 'style-reliquary',
    tag: 'reliquary',
  },
  {
    id: 'ora-2',
    numeral: 'II',
    name: 'The Porcelain Cranium',
    suit: 'relics',
    suitLabel: 'Bones & Relics',
    sigil: 'skull',
    uprightMeaning: 'Quiet vanitas meditation carved in hairline-cracked bisque ivory.',
    reversedMeaning: 'Gilded anatomical skull fractured and overgrown with winter moss.',
    uprightToken: {
      text: 'cracked bisque porcelain skull resting on dark walnut lectern',
      category: 'subject',
      weight: 1.25,
    },
    reversedToken: {
      text: 'fractured bone cranium bound in tarnished silver wire and dried moss',
      category: 'subject',
      weight: 1.3,
    },
    styleHintId: 'style-vanitas',
    tag: 'memento-mori',
  },
  {
    id: 'ora-3',
    numeral: 'III',
    name: 'The Inverted Astrolabe',
    suit: 'relics',
    suitLabel: 'Bones & Relics',
    sigil: 'astrolabe',
    uprightMeaning: 'Celestial precision measuring mortality in engraved brass rings.',
    reversedMeaning: 'Warped lunar armillary sphere dripping black sand and mercury.',
    uprightToken: {
      text: 'engraved brass astrolabe beside a black-sand hourglass',
      category: 'subject',
      weight: 1.2,
    },
    reversedToken: {
      text: 'corroded celestial armillary sphere tangled in black silk ribbons',
      category: 'subject',
      weight: 1.25,
    },
    styleHintId: 'style-vanitas',
    tag: 'astrolabe',
  },
  {
    id: 'ora-4',
    numeral: 'IV',
    name: 'Cor Belladonna',
    suit: 'relics',
    suitLabel: 'Bones & Relics',
    sigil: 'flower',
    uprightMeaning: 'Anatomical vitality braided with blooming deadly nightshade.',
    reversedMeaning: 'Petrified botanical roots constricting a wax-sealed reliquary heart.',
    uprightToken: {
      text: 'anatomical heart entwined with blooming deadly nightshade and gilded roots',
      category: 'subject',
      weight: 1.3,
    },
    reversedToken: {
      text: 'withered black hellebore vines piercing an anatomical wax specimen',
      category: 'subject',
      weight: 1.35,
    },
    styleHintId: 'style-anatomical',
    tag: 'anatomical',
  },
  {
    id: 'ora-5',
    numeral: 'V',
    name: 'The Cloister Lectern',
    suit: 'relics',
    suitLabel: 'Bones & Relics',
    sigil: 'arch',
    uprightMeaning: 'Ruined gothic vaulting guarding an open moth-eaten folio.',
    reversedMeaning: 'Flooded cathedral crypt with sunken stone arches and drifting tapers.',
    uprightToken: {
      text: 'ruined vaulted abbey cloister with ornate carved stone lectern',
      category: 'subject',
      weight: 1.25,
    },
    reversedToken: {
      text: 'submerged gothic ossuary nave with half-drowned limestone arches',
      category: 'subject',
      weight: 1.3,
    },
    styleHintId: 'style-romantic',
    tag: 'architecture',
  },
  {
    id: 'ora-6',
    numeral: 'VI',
    name: 'The Apothecary Key',
    suit: 'relics',
    suitLabel: 'Bones & Relics',
    sigil: 'key',
    uprightMeaning: 'Forged iron skeleton key beside stoppered laudanum vials.',
    reversedMeaning: 'Rusted crypt lock entangled with pressed thorny damask stems.',
    uprightToken: {
      text: 'hand-forged iron skeleton key beside apothecary glass tincture phials',
      category: 'subject',
      weight: 1.2,
    },
    reversedToken: {
      text: 'corroded iron reliquary clasp wound with thorny dried damask roses',
      category: 'subject',
      weight: 1.25,
    },
    styleHintId: 'style-reliquary',
    tag: 'apothecary',
  },

  // Suit II: Shadow & Lantern (Lighting & Atmosphere)
  {
    id: 'ora-7',
    numeral: 'VII',
    name: "Caravaggio's Flame",
    suit: 'lantern',
    suitLabel: 'Shadow & Lantern',
    sigil: 'flame',
    uprightMeaning: 'A single raking tallow flame carving luminous form from pitch shadow.',
    reversedMeaning: 'Snuffed candle ember trailing heavy ribbons of gray smoke into abyssal dark.',
    uprightToken: {
      text: 'piercing Caravaggio candlelit tenebrism carving subjects from pitch shadow',
      category: 'lighting',
      weight: 1.35,
    },
    reversedToken: {
      text: 'dying taper ember glow with curling post-extinguished tallow smoke',
      category: 'lighting',
      weight: 1.3,
    },
    styleHintId: 'style-tenebrism',
    tag: 'tenebrism',
  },
  {
    id: 'ora-8',
    numeral: 'VIII',
    name: 'The Silver Vigil',
    suit: 'lantern',
    suitLabel: 'Shadow & Lantern',
    sigil: 'eclipse',
    uprightMeaning: 'Cold diagonal lunar shafts silvering wet limestone and velvet.',
    reversedMeaning: 'Total lunar eclipse casting stark blood-dimmed twilight across ruin.',
    uprightToken: {
      text: 'cold diagonal shaft of silver moonlight cutting through nocturnal mist',
      category: 'lighting',
      weight: 1.25,
    },
    reversedToken: {
      text: 'blood-eclipsed nocturnal rim light with impenetrable obsidian shadows',
      category: 'lighting',
      weight: 1.3,
    },
    styleHintId: 'style-romantic',
    tag: 'moonlight',
  },
  {
    id: 'ora-9',
    numeral: 'IX',
    name: 'The Incense Veil',
    suit: 'lantern',
    suitLabel: 'Shadow & Lantern',
    sigil: 'chalice',
    uprightMeaning: 'Drifting frankincense and myrrh haze softening distant stone vaults.',
    reversedMeaning: 'Stagnant funeral ash suspended in motionless subterranean air.',
    uprightToken: {
      text: 'drifting frankincense and myrrh smoke catching raking amber light',
      category: 'atmosphere',
      weight: 1.2,
    },
    reversedToken: {
      text: 'suspended hearth ash and subterranean damp mist in breathless stillness',
      category: 'atmosphere',
      weight: 1.25,
    },
    tag: 'atmosphere',
  },
  {
    id: 'ora-10',
    numeral: 'X',
    name: 'The North-Window Dust',
    suit: 'lantern',
    suitLabel: 'Shadow & Lantern',
    sigil: 'eye',
    uprightMeaning: 'Austere museum daylight grazing fine surface reliefs and dust motes.',
    reversedMeaning: 'Storm-choked skylight filtering cold leaden overcast across aged stone.',
    uprightToken: {
      text: 'austere north-facing atelier window light illuminating floating dust motes',
      category: 'lighting',
      weight: 1.15,
    },
    reversedToken: {
      text: 'leaden storm-choked skylight casting austere gray-blue chiaroscuro',
      category: 'lighting',
      weight: 1.2,
    },
    tag: 'chiaroscuro',
  },
  {
    id: 'ora-11',
    numeral: 'XI',
    name: 'Subsurface Tallow',
    suit: 'lantern',
    suitLabel: 'Shadow & Lantern',
    sigil: 'hourglass',
    uprightMeaning: 'Warm amber translucency glowing through wax, vellum, and dried petals.',
    reversedMeaning: 'Spectral phosphor sheen glowing faintly from damp fungal crevices.',
    uprightToken: {
      text: 'subsurface warm tallow glow through beeswax and dried petals',
      category: 'lighting',
      weight: 1.2,
    },
    reversedToken: {
      text: 'eerie pale spectral luminescence rising from shadowed recesses',
      category: 'lighting',
      weight: 1.25,
    },
    tag: 'luminescence',
  },
  {
    id: 'ora-12',
    numeral: 'XII',
    name: 'Wunderkammer Hush',
    suit: 'lantern',
    suitLabel: 'Shadow & Lantern',
    sigil: 'arch',
    uprightMeaning: 'Suspended museum quietude steeped in resin, cedar, and forgotten time.',
    reversedMeaning: 'Claustrophobic ossuary silence pressing inward from every corner.',
    uprightToken: {
      text: 'hushed cabinet-of-curiosities stillness heavy with antique dust',
      category: 'atmosphere',
      weight: 1.15,
    },
    reversedToken: {
      text: 'oppressive subterranean reliquary stillness with deep vignette shadow',
      category: 'atmosphere',
      weight: 1.25,
    },
    tag: 'wunderkammer',
  },

  // Suit III: Burin & Emulsion (Medium & Surface)
  {
    id: 'ora-13',
    numeral: 'XIII',
    name: 'The Copperplate Burin',
    suit: 'burin',
    suitLabel: 'Burin & Emulsion',
    sigil: 'blade',
    uprightMeaning: 'Crisp 17th-century intaglio hatching wiped with warm plate tone.',
    reversedMeaning: 'Acid-bitten drypoint etching scarred with jagged burr and ink bleed.',
    uprightToken: {
      text: '17th-century copperplate intaglio engraving with fine burin cross-hatching',
      category: 'medium',
      weight: 1.3,
    },
    reversedToken: {
      text: 'acid-bitten drypoint etching with jagged ink burr and distressed plate scars',
      category: 'medium',
      weight: 1.35,
    },
    styleHintId: 'style-copperplate',
    tag: 'copperplate',
  },
  {
    id: 'ora-14',
    numeral: 'XIV',
    name: 'Wet-Plate Silver',
    suit: 'burin',
    suitLabel: 'Burin & Emulsion',
    sigil: 'eye',
    uprightMeaning: '1860s collodion ambrotype on blackened glass with Petzval lens swirl.',
    reversedMeaning: 'Solarized mercury daguerreotype tarnished with chemical silver fog.',
    uprightToken: {
      text: '1860s wet-plate collodion ambrotype with silver nitrate pour edges',
      category: 'medium',
      weight: 1.3,
    },
    reversedToken: {
      text: 'tarnished mercury daguerreotype with ghostly long-exposure blur and oxidation',
      category: 'medium',
      weight: 1.3,
    },
    styleHintId: 'style-collodion',
    tag: 'collodion',
  },
  {
    id: 'ora-15',
    numeral: 'XV',
    name: 'Glazed Craquelure',
    suit: 'burin',
    suitLabel: 'Burin & Emulsion',
    sigil: 'chalice',
    uprightMeaning: 'Old Master translucent oil glazes over umber ground with fine aging.',
    reversedMeaning: 'Blistered blackened varnish cracking across centuries-old linen.',
    uprightToken: {
      text: 'Old Master glazed oil on linen with fine aged craquelure varnish',
      category: 'medium',
      weight: 1.25,
    },
    reversedToken: {
      text: 'heavy impasto oil under darkened cracked museum varnish',
      category: 'texture',
      weight: 1.25,
    },
    styleHintId: 'style-vanitas',
    tag: 'oil-glaze',
  },
  {
    id: 'ora-16',
    numeral: 'XVI',
    name: 'Velvet Mezzotint',
    suit: 'burin',
    suitLabel: 'Burin & Emulsion',
    sigil: 'eclipse',
    uprightMeaning: 'Highlights burnished delicately out of impenetrable soot-black grain.',
    reversedMeaning: 'Raw unburnished charcoal nocturne swallowed almost whole by black.',
    uprightToken: {
      text: 'burnished mezzotint print emerging from velvety soot-black rocker grain',
      category: 'medium',
      weight: 1.3,
    },
    reversedToken: {
      text: 'velvety lampblack charcoal study with razor-thin scraped bone highlights',
      category: 'medium',
      weight: 1.25,
    },
    styleHintId: 'style-mezzotint',
    tag: 'mezzotint',
  },
  {
    id: 'ora-17',
    numeral: 'XVII',
    name: 'Pressed Herbarium',
    suit: 'burin',
    suitLabel: 'Burin & Emulsion',
    sigil: 'flower',
    uprightMeaning: 'Hand-tinted scientific folio watercolor laid onto foxed cotton rag.',
    reversedMeaning: 'Water-stained grimoire leaf seared at the deckled margins.',
    uprightToken: {
      text: 'hand-tinted natural history herbarium plate on foxed deckled rag parchment',
      category: 'medium',
      weight: 1.25,
    },
    reversedToken: {
      text: 'water-stained antique folio parchment with singed edges and ink foxing',
      category: 'texture',
      weight: 1.25,
    },
    styleHintId: 'style-herbarium',
    tag: 'herbarium',
  },
  {
    id: 'ora-18',
    numeral: 'XVIII',
    name: 'Vesalian Woodcut',
    suit: 'burin',
    suitLabel: 'Burin & Emulsion',
    sigil: 'blade',
    uprightMeaning: 'Bold Renaissance anatomical woodblock carving with crimson wash.',
    reversedMeaning: 'Splintered medieval danse macabre woodblock stamped in heavy soot ink.',
    uprightToken: {
      text: 'Vesalian anatomical treatise woodcut with delicate crimson mineral wash',
      category: 'medium',
      weight: 1.3,
    },
    reversedToken: {
      text: 'rough medieval woodblock print with distressed ink grain and stark contrast',
      category: 'medium',
      weight: 1.3,
    },
    styleHintId: 'style-anatomical',
    tag: 'woodcut',
  },

  // Suit IV: Pigment & Poison (Color & Palette)
  {
    id: 'ora-19',
    numeral: 'XIX',
    name: 'Dried Oxblood',
    suit: 'pigment',
    suitLabel: 'Pigment & Poison',
    sigil: 'flame',
    uprightMeaning: 'Iron-oxide crimson anchored by obsidian velvet and bone ivory.',
    reversedMeaning: 'Coagulated arterial carmine bleeding through stark silver-gelatin gray.',
    uprightToken: {
      text: 'dried oxblood crimson, obsidian velvet, and bone ivory pigment palette',
      category: 'palette',
      weight: 1.25,
    },
    reversedToken: {
      text: 'stark silver-gelatin monochrome pierced by a single dried arterial crimson accent',
      category: 'palette',
      weight: 1.3,
    },
    tag: 'oxblood',
  },
  {
    id: 'ora-20',
    numeral: 'XX',
    name: 'Oxidized Verdigris',
    suit: 'pigment',
    suitLabel: 'Pigment & Poison',
    sigil: 'moth',
    uprightMeaning: 'Weathered copper-patina jade balanced against warm lampblack soot.',
    reversedMeaning: 'Poisonous arsenical Scheele green glowing faintly within pitch slate.',
    uprightToken: {
      text: 'oxidized verdigris patina, aged pewter, and deep lampblack palette',
      category: 'palette',
      weight: 1.2,
    },
    reversedToken: {
      text: 'sickly antique arsenic-verdigris tint emerging from coal-black shadow',
      category: 'palette',
      weight: 1.25,
    },
    tag: 'verdigris',
  },
  {
    id: 'ora-21',
    numeral: 'XXI',
    name: 'Silver & Soot',
    suit: 'pigment',
    suitLabel: 'Pigment & Poison',
    sigil: 'eclipse',
    uprightMeaning: 'Pure high-contrast silver-gelatin darkroom tonal scale.',
    reversedMeaning: 'Chalk-white bone highlights stark against absolute void black.',
    uprightToken: {
      text: 'high-contrast silver-gelatin noir palette of carbon black, pewter, and bone white',
      category: 'palette',
      weight: 1.25,
    },
    reversedToken: {
      text: 'stark chiaroscuro void black and bleached ivory with zero midtone clutter',
      category: 'palette',
      weight: 1.3,
    },
    tag: 'monochrome',
  },
  {
    id: 'ora-22',
    numeral: 'XXII',
    name: 'Black Hellebore',
    suit: 'pigment',
    suitLabel: 'Pigment & Poison',
    sigil: 'flower',
    uprightMeaning: 'Bruised wine-plum botanicals veiled in deep charcoal ash.',
    reversedMeaning: 'Withered nightshade umber and bruised damson shadows.',
    uprightToken: {
      text: 'black hellebore damson, charcoal ash, and muted bone parchment palette',
      category: 'palette',
      weight: 1.2,
    },
    reversedToken: {
      text: 'bruised dark wine shadow, wet slate, and tarnished silver patina',
      category: 'palette',
      weight: 1.2,
    },
    tag: 'hellebore',
  },
  {
    id: 'ora-23',
    numeral: 'XXIII',
    name: 'Cold Pewter & Amber',
    suit: 'pigment',
    suitLabel: 'Pigment & Poison',
    sigil: 'hourglass',
    uprightMeaning: 'Frozen nocturnal slate anchored by a solitary warm candlewick.',
    reversedMeaning: 'Stormy iron-blue damp stone with faint rust-oxide stains.',
    uprightToken: {
      text: 'obsidian soot, cold pewter, and solitary amber candlewick palette',
      category: 'palette',
      weight: 1.2,
    },
    reversedToken: {
      text: 'cold storm-iron slate, wet charcoal, and oxidized rust stains',
      category: 'palette',
      weight: 1.2,
    },
    tag: 'nocturne',
  },
  {
    id: 'ora-24',
    numeral: 'XXIV',
    name: 'Walnut Bistre',
    suit: 'pigment',
    suitLabel: 'Pigment & Poison',
    sigil: 'key',
    uprightMeaning: 'Classic Old Master drawing ink washes of walnut, sepia, and soot.',
    reversedMeaning: 'Charred parchment umber darkened by smoke damage.',
    uprightToken: {
      text: 'walnut bistre wash, soot ink, and chalk ivory drawing palette',
      category: 'palette',
      weight: 1.15,
    },
    reversedToken: {
      text: 'smoke-charred sepia parchment and pitch-black carbon ink',
      category: 'palette',
      weight: 1.2,
    },
    tag: 'bistre',
  },
];

export function drawOracleSpread(existing?: DrawnOracleCard[]): DrawnOracleCard[] {
  const pickFrom = (suits: OracleSuit[], excludeIds: Set<string>): OracleCard => {
    const pool = MORBID_ORACLE_DECK.filter(
      (c) => suits.includes(c.suit) && !excludeIds.has(c.id),
    );
    const chosen = pool[Math.floor(Math.random() * pool.length)] ?? MORBID_ORACLE_DECK[0];
    excludeIds.add(chosen.id);
    return chosen;
  };

  const used = new Set<string>(
    (existing ?? []).filter((d) => d.locked).map((d) => d.card.id),
  );

  const slots: Array<{
    slot: DrawnOracleCard['slot'];
    slotTitle: string;
    suits: OracleSuit[];
  }> = [
    { slot: 'vessel', slotTitle: 'I · The Vessel (Subject)', suits: ['relics'] },
    { slot: 'illumination', slotTitle: 'II · The Illumination (Light & Mood)', suits: ['lantern'] },
    { slot: 'alchemy', slotTitle: 'III · The Alchemy (Medium & Pigment)', suits: ['burin', 'pigment'] },
  ];

  return slots.map((s) => {
    const kept = existing?.find((d) => d.slot === s.slot && d.locked);
    if (kept) return kept;
    return {
      slot: s.slot,
      slotTitle: s.slotTitle,
      card: pickFrom(s.suits, used),
      reversed: Math.random() < 0.35,
      locked: false,
    };
  });
}

export function compileSpreadToTokens(
  spread: DrawnOracleCard[],
  styleLibrary: Omit<StyleBlendEntry, 'weight'>[],
): {
  title: string;
  tokens: WeightedToken[];
  styleBlend: StyleBlendEntry[];
  tags: string[];
} {
  const tokens: WeightedToken[] = spread.map((d, idx) => {
    const src = d.reversed ? d.card.reversedToken : d.card.uprightToken;
    return {
      id: `oracle-${Date.now()}-${idx}`,
      text: src.text,
      weight: src.weight,
      category: src.category,
      locked: d.locked,
    };
  });

  const styleIds = Array.from(
    new Set(spread.map((d) => d.card.styleHintId).filter((x): x is string => Boolean(x))),
  ).slice(0, 2);

  const styleBlend: StyleBlendEntry[] = styleIds
    .map((id, i) => {
      const lib = styleLibrary.find((s) => s.id === id);
      if (!lib) return null;
      return { ...lib, weight: i === 0 ? 75 : 45 };
    })
    .filter((x): x is StyleBlendEntry => Boolean(x));

  const vessel = spread.find((s) => s.slot === 'vessel');
  const title = vessel
    ? `Oracle — ${vessel.card.name}${vessel.reversed ? ' (Reversed)' : ''}`
    : 'Oracle Conjuration';

  const tags = Array.from(new Set(['oracle', ...spread.map((s) => s.card.tag)]));

  return { title, tokens, styleBlend, tags };
}
