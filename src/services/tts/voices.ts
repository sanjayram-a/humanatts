import { Voice } from '../../types';

/**
 * Complete Kokoro TTS voice list with quality grades
 * Quality grades: A (best) to F (worst)
 */
export const VOICES: Record<string, Voice> = {
  // American English - Female
  af_heart: {
    id: 'af_heart',
    name: 'Heart',
    language: 'American English',
    languageCode: 'en-us',
    gender: 'female',
    traits: 'Warm, Natural',
    quality: 'A',
  },
  af_alloy: {
    id: 'af_alloy',
    name: 'Alloy',
    language: 'American English',
    languageCode: 'en-us',
    gender: 'female',
    traits: 'Neutral, Versatile',
    quality: 'B',
  },
  af_aoede: {
    id: 'af_aoede',
    name: 'Aoede',
    language: 'American English',
    languageCode: 'en-us',
    gender: 'female',
    traits: 'Melodic, Artistic',
    quality: 'B+',
  },
  af_bella: {
    id: 'af_bella',
    name: 'Bella',
    language: 'American English',
    languageCode: 'en-us',
    gender: 'female',
    traits: 'Expressive, Clear',
    quality: 'A-',
  },
  af_jessica: {
    id: 'af_jessica',
    name: 'Jessica',
    language: 'American English',
    languageCode: 'en-us',
    gender: 'female',
    traits: 'Confident, Professional',
    quality: 'B',
  },
  af_kore: {
    id: 'af_kore',
    name: 'Kore',
    language: 'American English',
    languageCode: 'en-us',
    gender: 'female',
    traits: 'Youthful, Fresh',
    quality: 'B-',
  },
  af_nicole: {
    id: 'af_nicole',
    name: 'Nicole',
    language: 'American English',
    languageCode: 'en-us',
    gender: 'female',
    traits: 'Professional, Calm',
    quality: 'B-',
  },
  af_nova: {
    id: 'af_nova',
    name: 'Nova',
    language: 'American English',
    languageCode: 'en-us',
    gender: 'female',
    traits: 'Modern, Dynamic',
    quality: 'B',
  },
  af_river: {
    id: 'af_river',
    name: 'River',
    language: 'American English',
    languageCode: 'en-us',
    gender: 'female',
    traits: 'Smooth, Flowing',
    quality: 'B+',
  },
  af_sarah: {
    id: 'af_sarah',
    name: 'Sarah',
    language: 'American English',
    languageCode: 'en-us',
    gender: 'female',
    traits: 'Friendly, Bright',
    quality: 'C+',
  },
  af_sky: {
    id: 'af_sky',
    name: 'Sky',
    language: 'American English',
    languageCode: 'en-us',
    gender: 'female',
    traits: 'Youthful, Energetic',
    quality: 'C-',
  },

  // American English - Male
  am_adam: {
    id: 'am_adam',
    name: 'Adam',
    language: 'American English',
    languageCode: 'en-us',
    gender: 'male',
    traits: 'Deep, Authoritative',
    quality: 'C',
  },
  am_echo: {
    id: 'am_echo',
    name: 'Echo',
    language: 'American English',
    languageCode: 'en-us',
    gender: 'male',
    traits: 'Resonant, Clear',
    quality: 'B-',
  },
  am_eric: {
    id: 'am_eric',
    name: 'Eric',
    language: 'American English',
    languageCode: 'en-us',
    gender: 'male',
    traits: 'Friendly, Approachable',
    quality: 'B',
  },
  am_fenrir: {
    id: 'am_fenrir',
    name: 'Fenrir',
    language: 'American English',
    languageCode: 'en-us',
    gender: 'male',
    traits: 'Strong, Powerful',
    quality: 'B-',
  },
  am_fable: {
    id: 'am_fable',
    name: 'Fable',
    language: 'American English',
    languageCode: 'en-us',
    gender: 'male',
    traits: 'Storytelling, Warm',
    quality: 'B+',
  },
  am_liam: {
    id: 'am_liam',
    name: 'Liam',
    language: 'American English',
    languageCode: 'en-us',
    gender: 'male',
    traits: 'Youthful, Clear',
    quality: 'B',
  },
  am_michael: {
    id: 'am_michael',
    name: 'Michael',
    language: 'American English',
    languageCode: 'en-us',
    gender: 'male',
    traits: 'Warm, Trustworthy',
    quality: 'C+',
  },
  am_onyx: {
    id: 'am_onyx',
    name: 'Onyx',
    language: 'American English',
    languageCode: 'en-us',
    gender: 'male',
    traits: 'Deep, Rich',
    quality: 'B',
  },
  am_puck: {
    id: 'am_puck',
    name: 'Puck',
    language: 'American English',
    languageCode: 'en-us',
    gender: 'male',
    traits: 'Playful, Mischievous',
    quality: 'B-',
  },

  // British English - Female
  bf_emma: {
    id: 'bf_emma',
    name: 'Emma',
    language: 'British English',
    languageCode: 'en-gb',
    gender: 'female',
    traits: 'Sophisticated, Clear',
    quality: 'B-',
  },
  bf_isabella: {
    id: 'bf_isabella',
    name: 'Isabella',
    language: 'British English',
    languageCode: 'en-gb',
    gender: 'female',
    traits: 'Elegant, Refined',
    quality: 'C',
  },
  bf_alice: {
    id: 'bf_alice',
    name: 'Alice',
    language: 'British English',
    languageCode: 'en-gb',
    gender: 'female',
    traits: 'Classic, Proper',
    quality: 'B',
  },
  bf_lily: {
    id: 'bf_lily',
    name: 'Lily',
    language: 'British English',
    languageCode: 'en-gb',
    gender: 'female',
    traits: 'Sweet, Gentle',
    quality: 'B-',
  },

  // British English - Male
  bm_george: {
    id: 'bm_george',
    name: 'George',
    language: 'British English',
    languageCode: 'en-gb',
    gender: 'male',
    traits: 'Classic, Distinguished',
    quality: 'C',
  },
  bm_lewis: {
    id: 'bm_lewis',
    name: 'Lewis',
    language: 'British English',
    languageCode: 'en-gb',
    gender: 'male',
    traits: 'Modern, Friendly',
    quality: 'D+',
  },
  bm_daniel: {
    id: 'bm_daniel',
    name: 'Daniel',
    language: 'British English',
    languageCode: 'en-gb',
    gender: 'male',
    traits: 'Warm, Professional',
    quality: 'B-',
  },
  bm_fable: {
    id: 'bm_fable',
    name: 'Fable (British)',
    language: 'British English',
    languageCode: 'en-gb',
    gender: 'male',
    traits: 'Storytelling, Engaging',
    quality: 'B',
  },
};

export const getVoiceById = (id: string): Voice | undefined => {
  return VOICES[id];
};

export const getVoicesByLanguage = (languageCode: string): Voice[] => {
  return Object.values(VOICES).filter((v) => v.languageCode === languageCode);
};

export const getVoicesByGender = (gender: 'male' | 'female'): Voice[] => {
  return Object.values(VOICES).filter((v) => v.gender === gender);
};

export const getAllVoices = (): Voice[] => {
  return Object.values(VOICES);
};

export const getDefaultVoice = (): Voice => {
  return VOICES['af_heart'];
};

/**
 * Get voices sorted by quality
 */
export const getVoicesByQuality = (): Voice[] => {
  const qualityOrder: Record<string, number> = {
    'A': 1, 'A-': 2, 'B+': 3, 'B': 4, 'B-': 5,
    'C+': 6, 'C': 7, 'C-': 8, 'D+': 9, 'D': 10, 'F': 11
  };
  
  return Object.values(VOICES).sort((a, b) => {
    const aOrder = qualityOrder[a.quality] || 10;
    const bOrder = qualityOrder[b.quality] || 10;
    return aOrder - bOrder;
  });
};

/**
 * Get recommended voices (quality B or higher)
 */
export const getRecommendedVoices = (): Voice[] => {
  const goodQualities = ['A', 'A-', 'B+', 'B', 'B-'];
  return Object.values(VOICES).filter(v => goodQualities.includes(v.quality));
};
