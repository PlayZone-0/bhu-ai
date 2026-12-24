export type SubjectKey =
  | 'mix'
  | 'english'
  | 'hindi'
  | 'maths'
  | 'science'
  | 'sst';

export type QuestionSubject =
  | 'English'
  | 'Hindi'
  | 'Mathematics'
  | 'Science'
  | 'Social Science';

export type TimerOption = 45 | 60 | 0; // 0 = No Timer
export type QuestionCountOption = 10 | 15 | 20;

export interface CalibrationMeta {
  difficultyLabel: string;
  difficultyScore: number; // 0..1 normalized
  syllabusAlignedProbability?: number;
  topicGroup?: string;
}

export interface QuizQuestion {
  id: string;
  subject: QuestionSubject;
  topic: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  hint: string;
  explanation: string;
  calibration?: CalibrationMeta;
}

export interface QuizConfig {
  subject: SubjectKey;
  count: QuestionCountOption;
  timerSeconds: TimerOption;
}

export interface AnswerRecord {
  questionId: string;
  question: QuizQuestion;
  selectedIndex: number | null; // null = timed out
  isCorrect: boolean;
  timeTakenSec: number;
  usedHint: boolean;
  usedFiftyFifty: boolean;
  timedOut: boolean;
}

export interface WebCitation {
  url: string;
  title?: string;
}

export interface DoubtMessage {
  role: 'user' | 'assistant';
  text: string;
  citations?: WebCitation[];
  timestamp: number;
}

export interface AskedQuestionEntry {
  hash: string;
  stem: string;
  subject: string;
  askedAt: number;
}

export interface AppStats {
  bestScore: number;
  bestAccuracy: number;
  maxStreak: number;
  totalQuestionsAsked: number;
  totalRoundsPlayed: number;
}

export type ActiveScreen = 'home' | 'loading' | 'quiz' | 'result';

export interface SyllabusTopicItem {
  id: string;
  subject: SubjectKey;
  subjectLabel: string;
  title: string;
  titleHi?: string;
  summary: string;
  keywords: string[];
}

export interface SyllabusMatchResult extends SyllabusTopicItem {
  similarity: number;
}

export const SUBJECT_OPTIONS: Array<{
  key: SubjectKey;
  label: string;
  subtitle: string;
  languageNote: string;
}> = [
  {
    key: 'mix',
    label: 'Mix - All 5',
    subtitle: 'English, Hindi, Maths, Science & S.St.',
    languageNote: 'SET Balanced Pattern',
  },
  {
    key: 'english',
    label: 'English Only',
    subtitle: 'Grammar, voice, tenses, idioms & usage',
    languageNote: 'Pure English',
  },
  {
    key: 'hindi',
    label: 'हिंदी Only',
    subtitle: 'संधि, समास, कारक, वाच्य, मुहावरे एवं वर्तनी',
    languageNote: 'शुद्ध देवनागरी',
  },
  {
    key: 'maths',
    label: 'Maths / गणित',
    subtitle: 'Algebra, mensuration, profit-loss & SI/CI',
    languageNote: 'Bilingual',
  },
  {
    key: 'science',
    label: 'Science / विज्ञान',
    subtitle: 'Physics, Chemistry & Biology (Class 6–8)',
    languageNote: 'Bilingual',
  },
  {
    key: 'sst',
    label: 'S.St. / सामाजिक विज्ञान',
    subtitle: 'Indian History, Geography & Civics',
    languageNote: 'Bilingual',
  },
];

export const SYLLABUS_TOPICS: SyllabusTopicItem[] = [
  {
    id: 'eng-tenses',
    subject: 'english',
    subjectLabel: 'English',
    title: 'Tenses & Sequence of Tenses',
    summary: 'Present, past, and future forms, conditional clauses, and time expressions.',
    keywords: ['tense', 'present', 'past', 'future', 'continuous', 'perfect', 'grammar'],
  },
  {
    id: 'eng-voice',
    subject: 'english',
    subjectLabel: 'English',
    title: 'Active & Passive Voice',
    summary: 'Conversion rules across tenses, interrogative and imperative sentences.',
    keywords: ['active', 'passive', 'voice', 'object', 'subject', 'verb'],
  },
  {
    id: 'eng-narration',
    subject: 'english',
    subjectLabel: 'English',
    title: 'Direct & Indirect Speech',
    summary: 'Reporting statements, questions, commands, and pronoun/tense backshifts.',
    keywords: ['direct', 'indirect', 'speech', 'narration', 'reported', 'said'],
  },
  {
    id: 'eng-prep-art',
    subject: 'english',
    subjectLabel: 'English',
    title: 'Prepositions, Articles & Determiners',
    summary: 'Usage of in/on/at/by/with/since/for, a/an/the, and zero article cases.',
    keywords: ['preposition', 'article', 'determiner', 'since', 'for', 'a', 'an', 'the'],
  },
  {
    id: 'eng-sva-error',
    subject: 'english',
    subjectLabel: 'English',
    title: 'Subject-Verb Agreement & Error Spotting',
    summary: 'Singular/plural agreement, collective nouns, either-or/neither-nor, and sentence correction.',
    keywords: ['agreement', 'error', 'spotting', 'subject', 'verb', 'idioms', 'one-word', 'spelling'],
  },
  {
    id: 'hin-sandhi-samas',
    subject: 'hindi',
    subjectLabel: 'हिंदी',
    title: 'संधि एवं समास (Sandhi & Samas)',
    titleHi: 'स्वर, व्यंजन, विसर्ग संधि एवं तत्पुरुष, कर्मधारय, द्विगु, द्वंद्व, बहुव्रीहि समास',
    summary: 'शब्द निर्माण के प्रमुख नियम, संधि-विच्छेद तथा समास-विग्रह के उदाहरण।',
    keywords: ['संधि', 'समास', 'sandhi', 'samas', 'तत्पुरुष', 'द्विगु', 'द्वंद्व', 'बहुव्रीहि'],
  },
  {
    id: 'hin-karak-vachya',
    subject: 'hindi',
    subjectLabel: 'हिंदी',
    title: 'कारक, वाच्य एवं काल',
    titleHi: 'कर्ता से अधिकरण तक कारक, कर्तृ/कर्म/भाव वाच्य तथा तीन काल',
    summary: 'विभक्ति चिह्न, वाच्य परिवर्तन और काल पहचानने के नियम।',
    keywords: ['कारक', 'वाच्य', 'काल', 'karak', 'vachya', 'kaal', 'विभक्ति'],
  },
  {
    id: 'hin-upsarg-muhavare',
    subject: 'hindi',
    subjectLabel: 'हिंदी',
    title: 'उपसर्ग-प्रत्यय, मुहावरे एवं शुद्ध वर्तनी',
    titleHi: 'लोकोक्तियाँ, तत्सम-तद्भव तथा शब्द भेद',
    summary: 'मूल शब्द से उपसर्ग/प्रत्यय पहचान, मुहावरों के अर्थ और वर्तनी शुद्धि।',
    keywords: ['उपसर्ग', 'प्रत्यय', 'मुहावरे', 'लोकोक्तियाँ', 'वर्तनी', 'तत्सम', 'तद्भव', 'संज्ञा', 'सर्वनाम', 'विशेषण'],
  },
  {
    id: 'math-algebra',
    subject: 'maths',
    subjectLabel: 'Mathematics',
    title: 'Linear Equations, Identities & Factorisation',
    summary: 'One-variable equations, (a±b)², a²−b², splitting the middle term, and exponents.',
    keywords: ['algebra', 'equation', 'linear', 'identity', 'factorisation', 'exponents', 'powers', 'बीजगणित'],
  },
  {
    id: 'math-mensuration',
    subject: 'maths',
    subjectLabel: 'Mathematics',
    title: 'Mensuration & Geometry',
    summary: 'Area and perimeter of polygons/trapezium, surface area & volume of cube, cuboid, cylinder, angles.',
    keywords: ['mensuration', 'area', 'volume', 'cylinder', 'cube', 'trapezium', 'geometry', 'क्षेत्रमिति'],
  },
  {
    id: 'math-arithmetic',
    subject: 'maths',
    subjectLabel: 'Mathematics',
    title: 'Percentage, Profit & Loss, Ratio & SI/CI',
    summary: 'Discount, marked price, direct/inverse proportion, simple & compound interest problems.',
    keywords: ['percentage', 'profit', 'loss', 'discount', 'ratio', 'proportion', 'interest', 'SI', 'CI', 'प्रतिशत', 'लाभ'],
  },
  {
    id: 'math-numbers',
    subject: 'maths',
    subjectLabel: 'Mathematics',
    title: 'Squares, Cubes, Roots & Probability',
    summary: 'Pythagorean triplets, prime factorisation, rational numbers, data handling and basic probability.',
    keywords: ['square', 'cube', 'root', 'probability', 'rational', 'fractions', 'वर्ग', 'घन', 'प्रायिकता'],
  },
  {
    id: 'sci-physics',
    subject: 'science',
    subjectLabel: 'Science (Physics)',
    title: 'Force, Pressure, Friction, Light, Sound & Electricity',
    summary: 'Laws of reflection, human eye, pitch/loudness, chemical effects of current, thrust and pressure.',
    keywords: ['force', 'pressure', 'friction', 'light', 'reflection', 'sound', 'electricity', 'physics', 'बल', 'प्रकाश', 'ध्वनि'],
  },
  {
    id: 'sci-chemistry',
    subject: 'science',
    subjectLabel: 'Science (Chemistry)',
    title: 'Metals & Non-Metals, Combustion, Synthetic Fibres & Fuels',
    summary: 'Reactivity series, flame zones, ignition temperature, coal, petroleum, acids-bases-salts.',
    keywords: ['metals', 'non-metals', 'combustion', 'flame', 'coal', 'petroleum', 'acids', 'bases', 'chemistry', 'धातु'],
  },
  {
    id: 'sci-biology',
    subject: 'science',
    subjectLabel: 'Science (Biology)',
    title: 'Cell, Microorganisms, Reproduction, Crops & Hormones',
    summary: 'Plant/animal cell organelles, vaccines, adolescence hormones, kharif/rabi crops, conservation.',
    keywords: ['cell', 'microorganisms', 'reproduction', 'crop', 'hormones', 'conservation', 'biology', 'कोशिका', 'सूक्ष्मजीव'],
  },
  {
    id: 'sst-history',
    subject: 'sst',
    subjectLabel: 'Social Science (History)',
    title: '1857 Revolt, Social Reformers & Freedom Movement',
    summary: 'British land revenue policies, Brahmo/Arya Samaj, Gandhi era, Quit India and Indian independence.',
    keywords: ['history', '1857', 'revolt', 'freedom', 'movement', 'british', 'reformer', 'gandhi', 'इतिहास'],
  },
  {
    id: 'sst-geography',
    subject: 'sst',
    subjectLabel: 'Social Science (Geography)',
    title: 'Resources, Soil, Agriculture, Rivers & Industries',
    summary: 'Renewable/non-renewable resources, Indian soil types, major crops, iron-steel/cotton industries.',
    keywords: ['geography', 'soil', 'crops', 'agriculture', 'resources', 'rivers', 'industries', 'भूगोल', 'मिट्टी'],
  },
  {
    id: 'sst-civics',
    subject: 'sst',
    subjectLabel: 'Social Science (Civics)',
    title: 'Indian Constitution, Fundamental Rights, Parliament & Judiciary',
    summary: 'Secularism, Lok Sabha & Rajya Sabha, Supreme Court, law making, and social justice.',
    keywords: ['civics', 'constitution', 'rights', 'parliament', 'judiciary', 'court', 'lok sabha', 'संविधान', 'संसद'],
  },
];
