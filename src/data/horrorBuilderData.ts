import type { AspectRatio, StudioDraft, WeightedToken } from '../types/atelier';

export type DreadLevel = 1 | 2 | 3 | 4;

export interface HorrorOption {
  id: string;
  label: string;
  promptText: string;
  tag: string;
}

export interface HorrorArchetype {
  id: string;
  name: string;
  vibe: string;
  entityId: string;
  settingId: string;
  twistId: string;
  cameraId: string;
  dreadLevel: DreadLevel;
  aspectRatio: AspectRatio;
}

export const DREAD_LEVELS: Record<
  DreadLevel,
  {
    name: string;
    short: string;
    directive: string;
    negativeExtra: string;
  }
> = {
  1: {
    name: 'Eerie',
    short: 'Quiet unease & subtle wrongness',
    directive: 'quiet eerie unease, uncanny stillness, subtle wrongness lurking in shadow',
    negativeExtra: 'bright cheerful colors, smiling faces, sunny daylight',
  },
  2: {
    name: 'Unsettling',
    short: 'Oppressive shadow & creeping dread',
    directive: 'oppressive psychological horror, creeping claustrophobic dread, sickly shadow depth',
    negativeExtra: 'cheerful lighting, bright pastels, clean sterile look, cartoon style',
  },
  3: {
    name: 'Nightmare',
    short: 'Visceral terror & suffocating darkness',
    directive:
      'pure suffocating nightmare dread, terrifying psychological horror, heavy black vignette, visceral decay and isolation',
    negativeExtra: 'cheerful, cozy, bright daylight, glossy 3D CGI, anime, cartoon, watermark',
  },
  4: {
    name: 'Abyssal Dread',
    short: 'Grotesque surreal horror & zero escape',
    directive:
      'abyssal cosmic and visceral nightmare horror, grotesque surreal decay, impenetrable pitch-black void, arterial crimson dread, zero comfort or escape',
    negativeExtra:
      'cheerful, clean, bright daylight, glossy 3D render, superhero, anime, cartoon, text, watermark',
  },
};

export const HORROR_ENTITIES: HorrorOption[] = [
  {
    id: 'ent-doorway',
    label: 'Tall Shadow in Doorway',
    promptText: 'a tall impossibly thin shadowed silhouette standing motionless in a distant doorway',
    tag: 'silhouette',
  },
  {
    id: 'ent-wax-doll',
    label: 'Cracked Mourning Wax Doll',
    promptText: 'a cracked antique Victorian mourning wax doll bust with one blind milky glass eye',
    tag: 'uncanny-doll',
  },
  {
    id: 'ent-ossuary-spire',
    label: 'Monolithic Ribcage Spire',
    promptText: 'a towering monolithic ossuary spire built from fused fossilized ribcages and bone arches',
    tag: 'beksinski',
  },
  {
    id: 'ent-antler-altar',
    label: 'Antler & Rag-Doll Shrine',
    promptText: 'an ancient ritual altar woven from blackened stag antlers, rotting linen dolls, and black candles',
    tag: 'folk-horror',
  },
  {
    id: 'ent-bedside',
    label: 'Sleep Paralysis Visitor',
    promptText: 'a gaunt hunched shadow figure with elongated fingers leaning silently at the foot of an iron bed',
    tag: 'sleep-paralysis',
  },
  {
    id: 'ent-faceless-nurse',
    label: 'Faceless Bandaged Orderly',
    promptText: 'a motionless bandaged hospital figure with darkened gauze where eyes should be beside a rusted gurney',
    tag: 'clinical-horror',
  },
  {
    id: 'ent-fungal-saint',
    label: 'Fungal-Consumed Relic',
    promptText: 'a kneeling cathedral effigy slowly overtaken by pale bioluminescent shelf fungi and black rot',
    tag: 'fungal-rot',
  },
  {
    id: 'ent-abyss-leviathan',
    label: 'Thing Beneath Black Water',
    promptText: 'an incomprehensibly massive pale segmented silhouette gliding just beneath pitch-black ocean water',
    tag: 'thalassophobia',
  },
  {
    id: 'ent-plague-watcher',
    label: 'Hollow-Eyed Plague Figure',
    promptText: 'a tattered rain-soaked figure in a cracked leather beak mask holding a guttering iron lantern',
    tag: 'plague',
  },
  {
    id: 'ent-mirror-double',
    label: 'Wrong Reflection in Mirror',
    promptText: 'a tarnished antique floor mirror reflecting a hollow-eyed figure standing in an otherwise empty room',
    tag: 'mirror-dread',
  },
  {
    id: 'ent-ceiling-crawler',
    label: 'Pale Figure Clinging to Ceiling',
    promptText: 'a gaunt bone-pale silhouette pressed motionless flat against the dark cracked ceiling overhead',
    tag: 'ceiling-horror',
  },
  {
    id: 'ent-doorframe-peek',
    label: 'Long Fingers Around Doorframe',
    promptText: 'unnaturally long grey fingers and half a pale staring face peeking silently around a pitch-black doorframe',
    tag: 'peeking',
  },
  {
    id: 'ent-eyeless-bride',
    label: 'Eyeless Mourning Bride',
    promptText: 'a tattered waterlogged Victorian mourning bride in black lace veil with hollow soot-dark eye sockets',
    tag: 'mourning-bride',
  },
  {
    id: 'ent-mannequin-ward',
    label: 'Hollow Hospital Mannequin',
    promptText: 'a cracked plaster anatomical mannequin dressed in a stained hospital gown standing crookedly in shadow',
    tag: 'mannequin',
  },
];

export const HORROR_SETTINGS: HorrorOption[] = [
  {
    id: 'set-sanatorium',
    label: 'Abandoned Sanatorium Hall',
    promptText: 'an endlessly long pitch-dark abandoned sanatorium hallway with peeling damp plaster and standing water',
    tag: 'sanatorium',
  },
  {
    id: 'set-birch-woods',
    label: '3 AM Foggy Dead Woods',
    promptText: 'a fog-choked dead birch forest at 3 AM swallowed by impenetrable pitch-black trees',
    tag: 'dead-woods',
  },
  {
    id: 'set-ash-desert',
    label: 'Blood-Eclipse Ash Desert',
    promptText: 'a barren black ash wasteland beneath a bruised crimson-gray solar eclipse sky',
    tag: 'eclipse',
  },
  {
    id: 'set-attic',
    label: 'Cobwebbed Soot Attic',
    promptText: 'a suffocating soot-stained Victorian attic draped in thick dusty cobwebs and exposed rotting rafters',
    tag: 'attic',
  },
  {
    id: 'set-liminal-stairs',
    label: 'Flooded Basement Stairs',
    promptText: 'a narrow concrete cellar staircase descending into knee-deep black stagnant water',
    tag: 'liminal',
  },
  {
    id: 'set-surgical-theater',
    label: 'Rusted Surgical Theater',
    promptText: 'a decayed Victorian operating theater with stained porcelain tiles, rusted clamps, and broken overhead glass',
    tag: 'surgical',
  },
  {
    id: 'set-highway',
    label: 'Empty 2:47 AM Highway',
    promptText: 'a desolate wet rural highway disappearing into suffocating fog beyond weak car headlights',
    tag: 'found-footage',
  },
  {
    id: 'set-catacomb',
    label: 'Dripping Bone Catacombs',
    promptText: 'a claustrophobic subterranean ossuary tunnel lined floor-to-ceiling with damp skulls and femurs',
    tag: 'catacombs',
  },
  {
    id: 'set-morgue',
    label: 'Cold-Storage Morgue Vault',
    promptText: 'a rusted subterranean morgue vault with one steel specimen drawer pulled halfway open into darkness',
    tag: 'morgue',
  },
  {
    id: 'set-subway',
    label: 'Dead Underground Platform',
    promptText: 'a deserted flooded underground subway platform lit only by a single dying red emergency exit sign',
    tag: 'subway-dread',
  },
];

export const HORROR_TWISTS: HorrorOption[] = [
  {
    id: 'tw-staring',
    label: 'Dead-Still Facing Camera',
    promptText: 'standing completely motionless facing directly toward the camera from the edge of the light',
    tag: 'watched',
  },
  {
    id: 'tw-wrong-shadow',
    label: 'Distorted Giant Shadow',
    promptText: 'a single harsh flame casting a monstrously distorted shadow on the cracked wall that does not match',
    tag: 'wrong-shadow',
  },
  {
    id: 'tw-dying-bulb',
    label: 'Flickering Dying Bulb',
    promptText: 'illuminated only by a single dying flickering sodium bulb at the far end about to burn out',
    tag: 'dying-light',
  },
  {
    id: 'tw-flashlight',
    label: 'Harsh 3 AM Flashlight Beam',
    promptText: 'caught abruptly inside a harsh cold handheld flashlight beam cutting through choking mist',
    tag: 'flashlight',
  },
  {
    id: 'tw-crimson-seep',
    label: 'Dark Crimson Seeping Cracks',
    promptText: 'faint dried arterial crimson moisture seeping along hairline fractures and damp stone seams',
    tag: 'crimson-bleed',
  },
  {
    id: 'tw-wrong-anatomy',
    label: 'Wrong Proportions / Too Tall',
    promptText: 'unnaturally elongated limbs and slightly wrong human proportions half-swallowed by shadow',
    tag: 'uncanny',
  },
  {
    id: 'tw-scratch-marks',
    label: 'Clawed Walls & Black Mold',
    promptText: 'surrounded by frantic deep fingernail scratch marks and spreading black damp rot along the walls',
    tag: 'decay',
  },
  {
    id: 'tw-shrouds',
    label: 'Tattered Burial Shrouds',
    promptText: 'draped in wind-torn decaying burial shrouds and drifting soot ash',
    tag: 'shrouds',
  },
  {
    id: 'tw-head-tilt',
    label: 'Head Tilted 90° Wrong',
    promptText: 'head tilted unnaturally at an impossible ninety-degree angle listening in dead silence',
    tag: 'neck-tilt',
  },
  {
    id: 'tw-frosted-hands',
    label: 'Pale Hands Against Glass',
    promptText: 'dozens of faint pale handprints and pressed palms barely visible behind condensation-fogged glass',
    tag: 'frosted-glass',
  },
  {
    id: 'tw-red-exit',
    label: 'Blood-Red Emergency Glow',
    promptText: 'bathed exclusively in oppressive dark arterial red emergency exit lighting with impenetrable black shadows',
    tag: 'red-light',
  },
  {
    id: 'tw-static-face',
    label: 'Analog Static Tearing Face',
    promptText: 'distorted magnetic tape static tearing horizontally right across the figure’s face',
    tag: 'face-static',
  },
];

export const HORROR_CAMERAS: HorrorOption[] = [
  {
    id: 'cam-35mm-flash',
    label: '1994 Grainy 35mm Flash',
    promptText: 'disturbing 1994 candid 35mm horror photograph, harsh direct camera flash, heavy film grain, sickly green-gray shadows',
    tag: '35mm-horror',
  },
  {
    id: 'cam-vhs',
    label: 'Cursed Analog VHS Cam',
    promptText: 'cursed analog horror VHS camcorder frame, degraded magnetic tape noise, eerie low-light sensor smear, cold night vision tint',
    tag: 'analog-horror',
  },
  {
    id: 'cam-beksinski',
    label: 'Beksiński Cracked Oil',
    promptText: 'haunting dystopian surreal horror oil painting in the manner of Zdzislaw Beksinski, cracked darkened oil brushwork, monumental dread',
    tag: 'beksinski-oil',
  },
  {
    id: 'cam-collodion',
    label: '1890s Wet-Plate Collodion',
    promptText: 'distressed 1890s wet-plate collodion ambrotype, tarnished silver nitrate scratches, ghostly long-exposure stillness, heavy vignette',
    tag: 'wet-plate',
  },
  {
    id: 'cam-cinema',
    label: 'A24 Folk-Horror Cinema',
    promptText: 'bleak atmospheric folk horror 35mm cinema still, anamorphic lens gloom, cold slate shadows and faint ember red highlights',
    tag: 'folk-cinema',
  },
  {
    id: 'cam-polaroid',
    label: 'Pitch-Dark Forensic Polaroid',
    promptText: 'unsettling cold-case forensic Polaroid flash photograph, overexposed pale foreground falling instantly into pitch black',
    tag: 'polaroid',
  },
  {
    id: 'cam-mezzotint',
    label: 'Pitch-Black Mezzotint Print',
    promptText: 'suffocating charcoal and burnished mezzotint horror print, razor-thin bone highlights scraped out of absolute void black',
    tag: 'mezzotint',
  },
];

export const HORROR_ARCHETYPES: HorrorArchetype[] = [
  {
    id: 'arch-sanatorium',
    name: 'Sanatorium Dread',
    vibe: 'Abandoned ward, flickering bulb & doorway silhouette',
    entityId: 'ent-doorway',
    settingId: 'set-sanatorium',
    twistId: 'tw-dying-bulb',
    cameraId: 'cam-35mm-flash',
    dreadLevel: 3,
    aspectRatio: '3:4',
  },
  {
    id: 'arch-beksinski',
    name: 'Beksiński Nightmare',
    vibe: 'Towering bone architecture under a blood eclipse',
    entityId: 'ent-ossuary-spire',
    settingId: 'set-ash-desert',
    twistId: 'tw-shrouds',
    cameraId: 'cam-beksinski',
    dreadLevel: 4,
    aspectRatio: '3:4',
  },
  {
    id: 'arch-folk',
    name: '3 AM Folk Ritual',
    vibe: 'Flashlight beam hitting an antler & doll shrine in dead woods',
    entityId: 'ent-antler-altar',
    settingId: 'set-birch-woods',
    twistId: 'tw-flashlight',
    cameraId: 'cam-cinema',
    dreadLevel: 3,
    aspectRatio: '4:3',
  },
  {
    id: 'arch-uncanny',
    name: 'Uncanny Attic Doll',
    vibe: 'Cracked mourning waxwork, weeping cracks & wrong shadow',
    entityId: 'ent-wax-doll',
    settingId: 'set-attic',
    twistId: 'tw-wrong-shadow',
    cameraId: 'cam-collodion',
    dreadLevel: 3,
    aspectRatio: '1:1',
  },
  {
    id: 'arch-analog',
    name: 'Cursed VHS Footage',
    vibe: 'Degraded night-cam tape on a deserted 2:47 AM road',
    entityId: 'ent-bedside',
    settingId: 'set-highway',
    twistId: 'tw-wrong-anatomy',
    cameraId: 'cam-vhs',
    dreadLevel: 4,
    aspectRatio: '4:3',
  },
  {
    id: 'arch-clinical',
    name: 'Surgical Ward IV',
    vibe: 'Faceless bandaged orderly in a decayed operating theater',
    entityId: 'ent-faceless-nurse',
    settingId: 'set-surgical-theater',
    twistId: 'tw-crimson-seep',
    cameraId: 'cam-polaroid',
    dreadLevel: 4,
    aspectRatio: '3:4',
  },
  {
    id: 'arch-liminal',
    name: 'Flooded Cellar Mirror',
    vibe: 'Wrong reflection waiting at the bottom of submerged stairs',
    entityId: 'ent-mirror-double',
    settingId: 'set-liminal-stairs',
    twistId: 'tw-staring',
    cameraId: 'cam-35mm-flash',
    dreadLevel: 3,
    aspectRatio: '3:4',
  },
  {
    id: 'arch-abyss',
    name: 'Abyssal Catacomb',
    vibe: 'Fungal-consumed relic hidden in dripping skull tunnels',
    entityId: 'ent-fungal-saint',
    settingId: 'set-catacomb',
    twistId: 'tw-scratch-marks',
    cameraId: 'cam-mezzotint',
    dreadLevel: 4,
    aspectRatio: '3:4',
  },
];

export function buildHorrorStudioDraft(params: {
  entityText: string;
  settingText: string;
  twistText: string;
  cameraText: string;
  dreadLevel: DreadLevel;
  title: string;
  tags: string[];
  aspectRatio?: AspectRatio;
  baseDraft: StudioDraft;
}): StudioDraft {
  const {
    entityText,
    settingText,
    twistText,
    cameraText,
    dreadLevel,
    title,
    tags,
    aspectRatio,
    baseDraft,
  } = params;

  const dread = DREAD_LEVELS[dreadLevel];
  const dreadWeight = Number((1.15 + dreadLevel * 0.06).toFixed(2));
  const now = Date.now();

  const rawTokens: WeightedToken[] = [
    { id: `nb-ent-${now}`, text: entityText.trim(), weight: 1.3, category: 'subject', locked: true },
    { id: `nb-set-${now + 1}`, text: settingText.trim(), weight: 1.2, category: 'composition' },
    { id: `nb-tw-${now + 2}`, text: twistText.trim(), weight: 1.25, category: 'lighting' },
    { id: `nb-cam-${now + 3}`, text: cameraText.trim(), weight: 1.25, category: 'medium' },
    { id: `nb-dr-${now + 4}`, text: dread.directive, weight: dreadWeight, category: 'atmosphere' },
  ];
  const tokens: WeightedToken[] = rawTokens.filter((t) => Boolean(t.text));

  return {
    ...baseDraft,
    title: title || 'Nightmare Study',
    freeformPrompt: 'deeply unsettling horror artwork, oppressive atmosphere, no text, no watermark',
    tokens,
    styleBlend: [],
    negativePrompt: dread.negativeExtra,
    aspectRatio: aspectRatio ?? baseDraft.aspectRatio,
    tags: Array.from(new Set(['horror', 'dread', ...tags])),
    seed: baseDraft.seedLocked
      ? baseDraft.seed
      : Math.floor(100000 + Math.random() * 899999),
  };
}
