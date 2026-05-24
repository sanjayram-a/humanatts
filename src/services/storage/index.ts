import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import { AudioHistoryItem, AppSettings } from '../../types';

const STORAGE_KEYS = {
  AUDIO_HISTORY: '@humana_audio_history',
  APP_SETTINGS: '@humana_app_settings',
  ONBOARDING_COMPLETE: '@humana_onboarding_complete',
  DOWNLOADED_MODELS: '@humana_downloaded_models',
  DOWNLOADED_VOICES: '@humana_downloaded_voices',
  USER_DATA: '@humana_user_data',
};

// Default settings
const DEFAULT_SETTINGS: AppSettings = {
  defaultModelId: 'model_q8f16.onnx',
  defaultVoiceId: 'af_heart',
  defaultSpeed: 1.0,
  autoPlayGenerated: true,
  hapticFeedback: true,
  darkMode: true,
  notificationsEnabled: false,
};

// Audio History
export const getAudioHistory = async (): Promise<AudioHistoryItem[]> => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.AUDIO_HISTORY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Error getting audio history:', error);
    return [];
  }
};

export const saveAudioToHistory = async (item: AudioHistoryItem): Promise<void> => {
  try {
    const history = await getAudioHistory();
    history.unshift(item);
    await AsyncStorage.setItem(STORAGE_KEYS.AUDIO_HISTORY, JSON.stringify(history));
  } catch (error) {
    console.error('Error saving audio to history:', error);
  }
};

export const removeAudioFromHistory = async (id: string): Promise<void> => {
  try {
    const history = await getAudioHistory();
    const item = history.find((h) => h.id === id);
    
    // Delete the audio file
    if (item?.fileUri) {
      try {
        await FileSystem.deleteAsync(item.fileUri);
      } catch (e) {
        console.warn('Could not delete audio file:', e);
      }
    }
    
    const updatedHistory = history.filter((h) => h.id !== id);
    await AsyncStorage.setItem(STORAGE_KEYS.AUDIO_HISTORY, JSON.stringify(updatedHistory));
  } catch (error) {
    console.error('Error removing audio from history:', error);
  }
};

export const clearAudioHistory = async (): Promise<void> => {
  try {
    const history = await getAudioHistory();
    
    // Delete all audio files
    for (const item of history) {
      if (item.fileUri) {
        try {
          await FileSystem.deleteAsync(item.fileUri);
        } catch (e) {
          console.warn('Could not delete audio file:', e);
        }
      }
    }
    
    await AsyncStorage.setItem(STORAGE_KEYS.AUDIO_HISTORY, JSON.stringify([]));
  } catch (error) {
    console.error('Error clearing audio history:', error);
  }
};

// App Settings
export const getAppSettings = async (): Promise<AppSettings> => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.APP_SETTINGS);
    return data ? { ...DEFAULT_SETTINGS, ...JSON.parse(data) } : DEFAULT_SETTINGS;
  } catch (error) {
    console.error('Error getting settings:', error);
    return DEFAULT_SETTINGS;
  }
};

export const saveAppSettings = async (settings: Partial<AppSettings>): Promise<void> => {
  try {
    const currentSettings = await getAppSettings();
    const newSettings = { ...currentSettings, ...settings };
    await AsyncStorage.setItem(STORAGE_KEYS.APP_SETTINGS, JSON.stringify(newSettings));
  } catch (error) {
    console.error('Error saving settings:', error);
  }
};

// Onboarding
export const isOnboardingComplete = async (): Promise<boolean> => {
  try {
    const value = await AsyncStorage.getItem(STORAGE_KEYS.ONBOARDING_COMPLETE);
    return value === 'true';
  } catch (error) {
    return false;
  }
};

export const setOnboardingComplete = async (): Promise<void> => {
  await AsyncStorage.setItem(STORAGE_KEYS.ONBOARDING_COMPLETE, 'true');
};

// Downloaded Models
export const getDownloadedModels = async (): Promise<string[]> => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.DOWNLOADED_MODELS);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    return [];
  }
};

export const addDownloadedModel = async (modelId: string): Promise<void> => {
  const models = await getDownloadedModels();
  if (!models.includes(modelId)) {
    models.push(modelId);
    await AsyncStorage.setItem(STORAGE_KEYS.DOWNLOADED_MODELS, JSON.stringify(models));
  }
};

export const removeDownloadedModel = async (modelId: string): Promise<void> => {
  const models = await getDownloadedModels();
  const updated = models.filter((m) => m !== modelId);
  await AsyncStorage.setItem(STORAGE_KEYS.DOWNLOADED_MODELS, JSON.stringify(updated));
};

// Downloaded Voices
export const getDownloadedVoices = async (): Promise<string[]> => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.DOWNLOADED_VOICES);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    return [];
  }
};

export const addDownloadedVoice = async (voiceId: string): Promise<void> => {
  const voices = await getDownloadedVoices();
  if (!voices.includes(voiceId)) {
    voices.push(voiceId);
    await AsyncStorage.setItem(STORAGE_KEYS.DOWNLOADED_VOICES, JSON.stringify(voices));
  }
};

// Save audio file permanently
export const saveAudioFilePermanently = async (
  tempUri: string,
  title: string
): Promise<string> => {
  const audioDir = `${FileSystem.documentDirectory}audio/`;
  const dirInfo = await FileSystem.getInfoAsync(audioDir);
  
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(audioDir, { intermediates: true });
  }
  
  const fileName = `${title.replace(/[^a-z0-9]/gi, '_')}_${Date.now()}.wav`;
  const permanentUri = `${audioDir}${fileName}`;
  
  await FileSystem.copyAsync({
    from: tempUri,
    to: permanentUri,
  });
  
  return permanentUri;
};

// Get audio file size
export const getAudioFileSize = async (uri: string): Promise<number> => {
  try {
    const fileInfo = await FileSystem.getInfoAsync(uri);
    return (fileInfo as any).size || 0;
  } catch (error) {
    return 0;
  }
};
