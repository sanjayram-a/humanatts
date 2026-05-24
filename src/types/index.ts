// Navigation types
export type RootStackParamList = {
  Onboarding: undefined;
  Welcome: undefined;
  SignIn: undefined;
  SignUp: undefined;
  ForgotPassword: undefined;
  Permissions: undefined;
  ModelDownload: undefined;
  ModelLoading: { modelId?: string } | undefined;
  Main: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  History: undefined;
  Settings: undefined;
};

// User types
export interface User {
  id: string;
  email: string;
  displayName?: string;
  avatarUrl?: string;
  createdAt: string;
}

// Model types
export interface TTSModel {
  id: string;
  name: string;
  size: string;
  sizeBytes: number;
  description: string;
  url: string;
  minMemory: string;
  quality: 'low' | 'medium' | 'high' | 'highest';
  speed: 'slow' | 'medium' | 'fast';
  recommended?: boolean;
}

// Voice types
export interface Voice {
  id: string;
  name: string;
  language: string;
  languageCode: string;
  gender: 'male' | 'female';
  traits?: string;
  quality: string;
  sampleUrl?: string;
}

// Audio history types
export interface AudioHistoryItem {
  id: string;
  title: string;
  text: string;
  voiceId: string;
  voiceName: string;
  modelId: string;
  duration: number;
  fileUri: string;
  fileSize: number;
  createdAt: string;
  speed: number;
}

// Settings types
export interface AppSettings {
  defaultModelId: string;
  defaultVoiceId: string;
  defaultSpeed: number;
  autoPlayGenerated: boolean;
  hapticFeedback: boolean;
  darkMode: boolean;
  notificationsEnabled: boolean;
}

// Generation status types
export interface GenerationStatus {
  phase: 'idle' | 'tokenizing' | 'inferencing' | 'converting' | 'complete' | 'error';
  progress: number;
  message: string;
  tokensPerSecond?: number;
  timeToFirstToken?: number;
}

// Document types
export interface DocumentInfo {
  name: string;
  type: 'pdf' | 'txt' | 'epub';
  size: number;
  uri: string;
  pageCount?: number;
  wordCount?: number;
}

// Chunk types for long text processing
export interface TextChunk {
  id: number;
  text: string;
  startIndex: number;
  endIndex: number;
  audioUri?: string;
  status: 'pending' | 'processing' | 'complete' | 'error';
}
