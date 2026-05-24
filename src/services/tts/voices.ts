import { Voice } from '../../types';

export const VOICES: Record<string, Voice> = {
  af_heart: {
    id: 'af_heart',
    name: 'Heart',
    language: 'American English',
    languageCode: 'en-us',
    gender: 'female',
    traits: 'Warm, Natural',
    quality: 'A',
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
  af_nicole: {
    id: 'af_nicole',
    name: 'Nicole',
    language: 'American English',
    languageCode: 'en-us',
    gender: 'female',
    traits: 'Professional, Calm',
    quality: 'B-',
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
  am_adam: {
    id: 'am_adam',
    name: 'Adam',
    language: 'American English',
    languageCode: 'en-us',
    gender: 'male',
    traits: 'Deep, Authoritative',
    quality: 'F+',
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
