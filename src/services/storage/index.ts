import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { AudioHistoryItem, AppSettings } from '../../types';

const STORAGE_KEYS = {
  AUDIO_HISTORY: '@humana_audio_history',
  APP_SETTINGS: '@humana_app_settings',
  ONBOARDING_COMPLETE: '@humana_onboarding_complete',
  DOWNLOADED_MODELS: '@humana_downloaded_models',
  DOWNLOADED_VOICES: '@humana_downloaded_voices',
  USER_DATA: '@humana_user_data',
  LOADED_MODEL_ID: '@humana_loaded_model_id',
};

// Default settings
const DEFAULT_SETTINGS: AppSettings = {
  defaultModelId: 'model.onnx', // Changed to highest quality model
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

// Loaded Model ID - persist which model was last loaded
export const getLoadedModelId = async (): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem(STORAGE_KEYS.LOADED_MODEL_ID);
  } catch (error) {
    return null;
  }
};

export const setLoadedModelId = async (modelId: string): Promise<void> => {
  await AsyncStorage.setItem(STORAGE_KEYS.LOADED_MODEL_ID, modelId);
};

export const clearLoadedModelId = async (): Promise<void> => {
  await AsyncStorage.removeItem(STORAGE_KEYS.LOADED_MODEL_ID);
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

/**
 * Share/export an audio file to system storage or other apps
 */
export const shareAudioFile = async (uri: string, title: string): Promise<boolean> => {
  try {
    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) {
      console.warn('Sharing is not available on this device');
      return false;
    }
    
    await Sharing.shareAsync(uri, {
      mimeType: 'audio/wav',
      dialogTitle: `Share "${title}"`,
      UTI: 'public.audio',
    });
    
    return true;
  } catch (error) {
    console.error('Error sharing audio:', error);
    return false;
  }
};

/**
 * Export audio file to the Downloads directory (Android) or share sheet (iOS)
 */
export const exportAudioToDownloads = async (
  uri: string, 
  title: string
): Promise<{ success: boolean; path?: string; error?: string }> => {
  try {
    if (Platform.OS === 'android') {
      // On Android, use SAF (Storage Access Framework) via sharing
      // The user can choose to save to Downloads or any other location
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: 'audio/wav',
          dialogTitle: `Save "${title}" to...`,
        });
        return { success: true };
      }
    }
    
    // On iOS or if sharing fails, use the share sheet
    return { success: await shareAudioFile(uri, title) };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Export failed';
    return { success: false, error: message };
  }
};

/**
 * Get total storage used by audio files
 */
export const getAudioStorageUsed = async (): Promise<number> => {
  try {
    const history = await getAudioHistory();
    let totalSize = 0;
    
    for (const item of history) {
      if (item.fileUri) {
        const size = await getAudioFileSize(item.fileUri);
        totalSize += size;
      }
    }
    
    return totalSize;
  } catch (error) {
    return 0;
  }
};

/**
 * Format bytes to human-readable string
 */
export const formatBytes = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
};
