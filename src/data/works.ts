export type PortfolioCategory =
  | 'GRAPHIC DESIGN'
  | 'MOTION DESIGN'
  | 'AFTER EFFECTS / VFX'
  | 'VIDEO EDITING'
  | 'EXPERIMENTAL';

export interface PortfolioWork {
  id: string;
  title: string;
  category: PortfolioCategory;
  typeLabel: string;
  coverImage?: string;
  description: string;
  process: string[];
  tools: string[];
  year: string;
  mediaType: 'image' | 'video';
  mediaSrc: string;
  projectUrl?: string;
  isPlaceholderMeta: boolean;
}

/**
 * Centralized portfolio data structure (decoupled from 3D scene).
 * Real media files from Source/Potser and Source/Vedio are mapped below.
 * Metadata entries marked `isPlaceholderMeta: true` use provisional copy/years/tools
 * until final project details are provided.
 */
export const PORTFOLIO_WORKS: PortfolioWork[] = [
  // GRAPHIC DESIGN — Source/Potser/
  {
    id: 'poster-david',
    title: 'DAVID',
    category: 'GRAPHIC DESIGN',
    typeLabel: 'Key Visual / Poster',
    coverImage: '/source/Potser/david.png',
    description:
      '[PLACEHOLDER META] High-contrast vertical poster study exploring typographic tension and monochrome balance.',
    process: [
      '[Placeholder] Established 2:3 vertical grid and tonal separation.',
      '[Placeholder] Layered texture relief and display typography.',
    ],
    tools: ['Photoshop', 'Illustrator'],
    year: '2026',
    mediaType: 'image',
    mediaSrc: '/source/Potser/david.png',
    isPlaceholderMeta: true,
  },
  {
    id: 'poster-whatsurname',
    title: 'WHAT IS UR NAME',
    category: 'GRAPHIC DESIGN',
    typeLabel: 'Editorial Poster',
    coverImage: '/source/Potser/Whatsurname.png',
    description:
      '[PLACEHOLDER META] Vertical typographic poster examining anonymity and asymmetric editorial framing.',
    process: [
      '[Placeholder] Paired technical captions with expressive headline scale.',
      '[Placeholder] Adapted composition alongside companion motion experiment.',
    ],
    tools: ['Photoshop'],
    year: '2026',
    mediaType: 'image',
    mediaSrc: '/source/Potser/Whatsurname.png',
    isPlaceholderMeta: true,
  },
  {
    id: 'poster-kakuu',
    title: '架空',
    category: 'GRAPHIC DESIGN',
    typeLabel: 'Poster Design',
    coverImage: '/source/Potser/架空.png',
    description:
      '[PLACEHOLDER META] Exhibition poster study centered on architectural framing and spatial quietness.',
    process: [
      '[Placeholder] Blocked architectural light planes in 2:3 print proportion.',
      '[Placeholder] Added fine-line technical annotations and subtle grain.',
    ],
    tools: ['Photoshop'],
    year: '2026',
    mediaType: 'image',
    mediaSrc: '/source/Potser/架空.png',
    isPlaceholderMeta: true,
  },
  {
    id: 'poster-fuuzen',
    title: '人生は風前の灯火',
    category: 'GRAPHIC DESIGN',
    typeLabel: 'Typography Poster',
    coverImage: '/source/Potser/人生は風前の灯火.png',
    description:
      '[PLACEHOLDER META] Kanji typographic poster exploring fragility, stillness, and atmospheric contrast.',
    process: [
      '[Placeholder] Composed vertical typography along an asymmetric axis.',
      '[Placeholder] Tuned ink spread and subtle optical haze.',
    ],
    tools: ['Photoshop', 'Illustrator'],
    year: '2026',
    mediaType: 'image',
    mediaSrc: '/source/Potser/人生は風前の灯火.png',
    isPlaceholderMeta: true,
  },
  {
    id: 'poster-pizza',
    title: 'PIZZA',
    category: 'GRAPHIC DESIGN',
    typeLabel: 'Square Graphic / Cover',
    coverImage: '/source/Potser/PIZZA.png',
    description:
      '[PLACEHOLDER META] Square-format graphic composition balancing modular geometry and tactile surface grain.',
    process: [
      '[Placeholder] Built 1:1 modular grid and custom display lettering.',
    ],
    tools: ['Photoshop', 'Illustrator'],
    year: '2026',
    mediaType: 'image',
    mediaSrc: '/source/Potser/PIZZA.png',
    isPlaceholderMeta: true,
  },
  {
    id: 'poster-kakuu-alt',
    title: '架空海报 // ALT',
    category: 'GRAPHIC DESIGN',
    typeLabel: 'Exhibition Poster',
    coverImage: '/source/Potser/架空海报.png',
    description:
      '[PLACEHOLDER META] Alternate poster edition exploring shifted typographic density and structural contrast.',
    process: [
      '[Placeholder] Reworked negative space ratios from the primary 架空 study.',
    ],
    tools: ['Photoshop', 'Illustrator'],
    year: '2026',
    mediaType: 'image',
    mediaSrc: '/source/Potser/架空海报.png',
    isPlaceholderMeta: true,
  },
  {
    id: 'poster-qingyi',
    title: '青衣',
    category: 'GRAPHIC DESIGN',
    typeLabel: 'Widescreen Key Visual',
    coverImage: '/source/Potser/青衣.png',
    description:
      '[PLACEHOLDER META] 16:9 widescreen visual frame merging stage aesthetics and restrained lighting.',
    process: [
      '[Placeholder] Framed 1920×1080 still composition with atmospheric grading.',
    ],
    tools: ['Photoshop'],
    year: '2026',
    mediaType: 'image',
    mediaSrc: '/source/Potser/青衣.png',
    isPlaceholderMeta: true,
  },

  // MOTION DESIGN — Source/Vedio/
  {
    id: 'vid-motiontrain',
    title: 'MOTIONTRAIN',
    category: 'MOTION DESIGN',
    typeLabel: 'Motion Study',
    description:
      '[PLACEHOLDER META] Kinetic rhythm study focusing on precision easing curves and beat-locked typography.',
    process: [
      '[Placeholder] Mapped audio markers before blocking keyframe poses.',
      '[Placeholder] Sculpted speed-graph curves for clean deceleration.',
    ],
    tools: ['After Effects'],
    year: '2025',
    mediaType: 'video',
    mediaSrc: '/source/Vedio/motiontrain.mp4',
    isPlaceholderMeta: true,
  },
  {
    id: 'vid-colorful',
    title: 'COLORFUL',
    category: 'MOTION DESIGN',
    typeLabel: 'Motion Graphics',
    description:
      '[PLACEHOLDER META] Expressive motion sequence built around graphic match-cuts and rhythmic transitions.',
    process: [
      '[Placeholder] Storyboarded transition beats and custom shape morphs.',
    ],
    tools: ['After Effects'],
    year: '2026',
    mediaType: 'video',
    mediaSrc: '/source/Vedio/colorful.mp4',
    isPlaceholderMeta: true,
  },
  {
    id: 'vid-chatprctace',
    title: 'CHAT PRACTICE',
    category: 'MOTION DESIGN',
    typeLabel: 'UI / Type Motion',
    description:
      '[PLACEHOLDER META] Interface and kinetic dialogue timing exercise.',
    process: [
      '[Placeholder] Rigged message blocks with expression-driven spacing.',
    ],
    tools: ['After Effects'],
    year: '2026',
    mediaType: 'video',
    mediaSrc: '/source/Vedio/chatprctace.mp4',
    isPlaceholderMeta: true,
  },

  // AFTER EFFECTS / VFX — Source/Vedio/
  {
    id: 'vid-aspirin',
    title: 'ASPIRIN VER 1.0',
    category: 'AFTER EFFECTS / VFX',
    typeLabel: 'Motion & AE VFX',
    description:
      '[PLACEHOLDER META] Compositing and motion graphics piece featuring displacement passes and graphic HUD layers.',
    process: [
      '[Placeholder] Built modular vector overlays and 3D camera transitions.',
      '[Placeholder] Composited depth passes and optical glow treatments.',
    ],
    tools: ['After Effects', 'Premiere Pro', 'Illustrator'],
    year: '2026',
    mediaType: 'video',
    mediaSrc: '/source/Vedio/ASPIRIN_VER1.0.mp4',
    isPlaceholderMeta: true,
  },
  {
    id: 'vid-heavy-crown',
    title: 'HEAVY IS THE CROWN',
    category: 'AFTER EFFECTS / VFX',
    typeLabel: 'VFX & Editorial Sequence',
    description:
      '[PLACEHOLDER META] Long-form After Effects compositing and editorial montage driven by camera momentum.',
    process: [
      '[Placeholder] Assembled narrative pacing spine in Premiere Pro.',
      '[Placeholder] Executed rotoscoping, camera tracking, and volumetric compositing.',
    ],
    tools: ['After Effects', 'Premiere Pro'],
    year: '2025',
    mediaType: 'video',
    mediaSrc: '/source/Vedio/heavy is the crown.mp4',
    isPlaceholderMeta: true,
  },

  // VIDEO EDITING — Source/Vedio/
  {
    id: 'vid-arcane2',
    title: 'ARCANE II // STUDY',
    category: 'VIDEO EDITING',
    typeLabel: 'Editorial Cut',
    description:
      '[PLACEHOLDER META] Cinematic montage focusing on emotional continuity, speed-ramping, and sound-picture lock.',
    process: [
      '[Placeholder] Sculpted L/J-cut audio bridges and time remapping.',
    ],
    tools: ['Premiere Pro', 'After Effects'],
    year: '2025',
    mediaType: 'video',
    mediaSrc: '/source/Vedio/Arcane2.mp4',
    isPlaceholderMeta: true,
  },
  {
    id: 'vid-kizunaiver',
    title: 'KIZNAIVER',
    category: 'VIDEO EDITING',
    typeLabel: 'Rhythmic Edit',
    description:
      '[PLACEHOLDER META] Character-driven edit pairing contemplative stillness with sudden rhythmic transitions.',
    process: [
      '[Placeholder] Cut around gaze-line matches and atmospheric audio cues.',
    ],
    tools: ['Premiere Pro', 'After Effects'],
    year: '2025',
    mediaType: 'video',
    mediaSrc: '/source/Vedio/kizunaiver.MP4',
    isPlaceholderMeta: true,
  },
  {
    id: 'vid-vinland',
    title: '冰海战记 // SILENCE',
    category: 'VIDEO EDITING',
    typeLabel: 'Cinema Edit',
    description:
      '[PLACEHOLDER META] Restrained narrative cut emphasizing landscape stillness and cold tonal atmosphere.',
    process: [
      '[Placeholder] Paced extended shots to preserve environmental quiet.',
    ],
    tools: ['Premiere Pro'],
    year: '2025',
    mediaType: 'video',
    mediaSrc: '/source/Vedio/冰海战记.MP4',
    isPlaceholderMeta: true,
  },

  // EXPERIMENTAL — Source/Vedio/
  {
    id: 'vid-baggage',
    title: 'BAGGAGE 24.1.7',
    category: 'EXPERIMENTAL',
    typeLabel: 'Experimental Film',
    description:
      '[PLACEHOLDER META] Extended experimental visual piece weaving fragmented pacing and layered compositing.',
    process: [
      '[Placeholder] Combined structural montage with displacement and film grain passes.',
    ],
    tools: ['After Effects', 'Premiere Pro', 'Photoshop'],
    year: '2024',
    mediaType: 'video',
    mediaSrc: '/source/Vedio/baggage24.1.7.mp4',
    isPlaceholderMeta: true,
  },
  {
    id: 'vid-saya1',
    title: 'SAYA // 01',
    category: 'EXPERIMENTAL',
    typeLabel: 'Experimental Visual',
    description:
      '[PLACEHOLDER META] Surreal visual vignette investigating distorted perception and monochrome contrast.',
    process: [
      '[Placeholder] Tested frame-rate stepping and optical ghosting in After Effects.',
    ],
    tools: ['After Effects'],
    year: '2024',
    mediaType: 'video',
    mediaSrc: '/source/Vedio/SaYa1.mp4',
    isPlaceholderMeta: true,
  },
  {
    id: 'vid-urname',
    title: 'URNAME',
    category: 'EXPERIMENTAL',
    typeLabel: 'Graphic-to-Motion Study',
    description:
      '[PLACEHOLDER META] Experimental translation of static poster typography into spatial motion.',
    process: [
      '[Placeholder] Deconstructed layered poster artwork into 3D planes.',
    ],
    tools: ['After Effects', 'Photoshop'],
    year: '2025',
    mediaType: 'video',
    mediaSrc: '/source/Vedio/urname.MP4',
    isPlaceholderMeta: true,
  },
];

/**
 * Six featured posters mounted directly on the 3D Poster Wall in ROOM_001.
 */
export const WALL_POSTER_IDS: string[] = [
  'poster-david',
  'poster-whatsurname',
  'poster-kakuu',
  'poster-fuuzen',
  'poster-pizza',
  'poster-qingyi',
];
