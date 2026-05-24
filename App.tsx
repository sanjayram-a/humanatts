import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as SplashScreen from 'expo-splash-screen';
import { Audio } from 'expo-av';

import { AppNavigator } from './src/navigation/AppNavigator';
import { colors } from './src/theme';
import { initializeAuth } from './src/services/auth';
import { ttsEngine } from './src/services/tts';
import { getLoadedModelId, setLoadedModelId } from './src/services/storage';

// Keep the splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync();

export default function App() {
  const [appIsReady, setAppIsReady] = useState(false);

  useEffect(() => {
    async function prepare() {
      try {
        // Initialize auth
        await initializeAuth();

        // Set up audio mode
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          playsInSilentModeIOS: true,
          staysActiveInBackground: false,
          shouldDuckAndroid: true,
        });

        // Auto-load last used model if available
        try {
          const lastModelId = await getLoadedModelId();
          if (lastModelId) {
            const isDownloaded = await ttsEngine.isModelDownloaded(lastModelId);
            if (isDownloaded) {
              console.log('Auto-loading model:', lastModelId);
              const loaded = await ttsEngine.loadModel(lastModelId);
              if (loaded) {
                console.log('Model auto-loaded successfully');
              }
            }
          }
        } catch (modelError) {
          console.warn('Could not auto-load model:', modelError);
        }

        // Artificial delay for splash screen (optional)
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (e) {
        console.warn('App initialization error:', e);
      } finally {
        setAppIsReady(true);
      }
    }

    prepare();
  }, []);

  useEffect(() => {
    if (appIsReady) {
      SplashScreen.hideAsync();
    }
  }, [appIsReady]);

  if (!appIsReady) {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.container}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <AppNavigator />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
});
