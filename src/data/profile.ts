export type BookChapterId = 'about' | 'philosophy' | 'experience' | 'process';
export type DrawerDocumentId = 'cv' | 'skills' | 'experience_log';

export interface BookChapter {
  id: BookChapterId;
  spineLabel: string;
  title: string;
  eyebrow: string;
  body: string[];
  highlights: string[];
  isPlaceholder: boolean;
}

export interface DrawerDocument {
  id: DrawerDocumentId;
  filename: string;
  label: string;
  subtitle: string;
  isPlaceholder: boolean;
  downloadUrl?: string;
}

export interface ExperienceItem {
  period: string;
  role: string;
  organization: string;
  summary: string;
}

export interface ProfileData {
  handle: string;
  fullName: string;
  location: string;
  tagline: string;
  bio: string;
  philosophy: string;
  creativeProcess: string[];
  skills: {
    group: string;
    items: string[];
  }[];
  experience: ExperienceItem[];
  contact: {
    label: string;
    value: string;
  }[];
}

/**
 * Clearly labeled placeholder personal data per Phase 2 specifications.
 * Replace marked placeholder strings once real creator details are provided.
 */
export const PROFILE_DATA: ProfileData = {
  handle: 'YASASHI',
  fullName: 'YASASHI [PLACEHOLDER NAME / STUDIO]',
  location: '[Placeholder City / Remote]',
  tagline: '[Placeholder] Graphic Design · Motion Design · After Effects VFX · Video Editing',
  bio: '[PLACEHOLDER BIO] Independent visual designer, motion artist, and video editor. This studio dossier is structured as a living archive ready to be populated with your real biography, background, and creative focus.',
  philosophy:
    '[PLACEHOLDER PHILOSOPHY] Restraint creates tension. When an environment stays quiet and monochrome, a single shift in motion, scale, or light carries emotional weight.',
  creativeProcess: [
    '01 // OBSERVATION — Collect visual fragments, typographic rhythms, and atmospheric audio cues.',
    '02 // STRUCTURE — Establish graphic grid or editorial pacing spine before adding visual effects.',
    '03 // COMPOSITING — Layer motion, displacement, lighting, and grain with disciplined restraint.',
    '04 // REFINEMENT — Strip away decorative noise until only intentional contrast remains.',
  ],
  skills: [
    {
      group: 'Disciplines [Placeholder]',
      items: [
        'Graphic & Poster Design',
        'Motion Graphics',
        'After Effects VFX & Compositing',
        'Film & Rhythm Editing',
      ],
    },
    {
      group: 'Software & Tools [Placeholder — Confirm Exact Stack]',
      items: [
        'Adobe After Effects',
        'Adobe Premiere Pro',
        'Adobe Photoshop',
        'Adobe Illustrator',
        'DaVinci Resolve',
      ],
    },
  ],
  experience: [
    {
      period: '[YYYY — PRESENT]',
      role: '[Placeholder Role — Motion & Graphic Designer]',
      organization: '[Placeholder Studio / Freelance]',
      summary:
        '[Placeholder] Directing posters, motion graphics, After Effects VFX sequences, and video edits.',
    },
    {
      period: '[YYYY — YYYY]',
      role: '[Placeholder Earlier Role]',
      organization: '[Placeholder Organization]',
      summary:
        '[Placeholder] Produced visual identity assets, kinetic typography, and editorial cuts.',
    },
  ],
  contact: [
    { label: 'Email', value: '[Placeholder — your-email@domain.com]' },
    { label: 'Bilibili / Video', value: '[Placeholder — Channel URL]' },
    { label: 'Social', value: '[Placeholder — Handle]' },
  ],
};

export const BOOK_CHAPTERS: Record<BookChapterId, BookChapter> = {
  about: {
    id: 'about',
    spineLabel: 'ABOUT ME',
    title: 'ABOUT ME',
    eyebrow: 'BOOK 01 // SUBJECT ARCHIVE [PLACEHOLDER]',
    body: [PROFILE_DATA.tagline, PROFILE_DATA.bio],
    highlights: PROFILE_DATA.contact.map((c) => `${c.label}: ${c.value}`),
    isPlaceholder: true,
  },
  philosophy: {
    id: 'philosophy',
    spineLabel: 'PHILOSOPHY',
    title: 'DESIGN PHILOSOPHY',
    eyebrow: 'BOOK 02 // MANIFESTO [PLACEHOLDER]',
    body: [PROFILE_DATA.philosophy],
    highlights: [
      'Portfolio is the core; spatial interaction guides discovery.',
      'Restrained grayscale visual systems punctuated by deliberate focal cues.',
    ],
    isPlaceholder: true,
  },
  experience: {
    id: 'experience',
    spineLabel: 'EXPERIENCE',
    title: 'EXPERIENCE',
    eyebrow: 'BOOK 03 // CHRONOLOGY [PLACEHOLDER]',
    body: PROFILE_DATA.experience.map(
      (e) => `${e.period} — ${e.role} (${e.organization}): ${e.summary}`
    ),
    highlights: PROFILE_DATA.skills.flatMap((s) => s.items),
    isPlaceholder: true,
  },
  process: {
    id: 'process',
    spineLabel: 'PROCESS',
    title: 'CREATIVE PROCESS',
    eyebrow: 'BOOK 04 // METHODOLOGY [PLACEHOLDER]',
    body: PROFILE_DATA.creativeProcess,
    highlights: [
      'Graphic stillness informs motion timing.',
      'Surreal transitions serve narrative connection rather than decoration.',
    ],
    isPlaceholder: true,
  },
};

export const BOOK_CHAPTER_LIST: BookChapter[] = [
  BOOK_CHAPTERS.about,
  BOOK_CHAPTERS.philosophy,
  BOOK_CHAPTERS.experience,
  BOOK_CHAPTERS.process,
];

export const DRAWER_DOCUMENTS: Record<DrawerDocumentId, DrawerDocument> = {
  cv: {
    id: 'cv',
    filename: 'CV.pdf',
    label: 'CV.pdf',
    subtitle: 'Curriculum Vitae [Placeholder — Future Downloadable PDF]',
    isPlaceholder: true,
  },
  skills: {
    id: 'skills',
    filename: 'SKILLS.txt',
    label: 'SKILLS.txt',
    subtitle: 'Technical & Creative Capabilities [Placeholder]',
    isPlaceholder: true,
  },
  experience_log: {
    id: 'experience_log',
    filename: 'EXPERIENCE.log',
    label: 'EXPERIENCE.log',
    subtitle: 'Chronological Work & Project Log [Placeholder]',
    isPlaceholder: true,
  },
};

export const DRAWER_DOCUMENT_LIST: DrawerDocument[] = [
  DRAWER_DOCUMENTS.cv,
  DRAWER_DOCUMENTS.skills,
  DRAWER_DOCUMENTS.experience_log,
];
