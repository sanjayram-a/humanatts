import * as FileSystem from 'expo-file-system';
import { InferenceSession, Tensor } from 'onnxruntime-react-native';
import { Audio } from 'expo-av';
import { Platform } from 'react-native';
import { MODELS } from './models';
import { VOICES } from './voices';
import { GenerationStatus, TextChunk } from '../../types';

// Constants
const SAMPLE_RATE = 24000;
const STYLE_DIM = 256;
const MAX_PHONEME_LENGTH = 510;
const VOICE_DATA_URL = 'https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/voices';

// Vocabulary mapping
const VOCAB = (() => {
  const _pad = '$';
  const _punctuation = ';:,.!?¡¿—…"«»"" ';
  const _letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  const _letters_ipa =
    'ɑɐɒæɓʙβɔɕçɗɖðʤəɘɚɛɜɝɞɟʄɡɠɢʛɦɧħɥʜɨɪʝɭɬɫɮʟɱɯɰŋɳɲɴøɵɸθœɶʘɹɺɾɻʀʁɽʂʃʈʧʉʊʋⱱʌɣɤʍχʎʏʑʐʒʔʡʕʢǀǁǂǃˈˌːˑʼʴʰʱʲʷˠˤ˞↓↑→↗↘\'̩\'ᵻ';

  const symbols = [_pad, ..._punctuation.split(''), ..._letters.split(''), ..._letters_ipa.split('')];
  const dicts: Record<string, number> = {};

  for (let i = 0; i < symbols.length; i++) {
    dicts[symbols[i]] = i;
  }

  return dicts;
})();

// Common word phoneme mappings
const COMMON_WORD_PHONEMES: Record<string, string> = {
  hello: 'hɛˈloʊ',
  world: 'wˈɝld',
  this: 'ðˈɪs',
  is: 'ˈɪz',
  a: 'ə',
  test: 'tˈɛst',
  of: 'ʌv',
  the: 'ðə',
  kokoro: 'kˈoʊkəɹoʊ',
  text: 'tˈɛkst',
  to: 'tˈuː',
  speech: 'spˈiːtʃ',
  system: 'sˈɪstəm',
  running: 'ɹˈʌnɪŋ',
  on: 'ˈɑːn',
  expo: 'ˈɛkspoʊ',
  with: 'wˈɪð',
  onnx: 'ˈɑːnɛks',
  runtime: 'ɹˈʌntaɪm',
  and: 'ænd',
  for: 'fɔːɹ',
  you: 'juː',
  are: 'ɑːɹ',
  have: 'hæv',
  it: 'ɪt',
  not: 'nɑːt',
  be: 'biː',
  was: 'wʌz',
  will: 'wɪl',
};

const ENGLISH_PHONEME_MAP: Record<string, string> = {
  a: 'ə',
  e: 'ɛ',
  i: 'ɪ',
  o: 'oʊ',
  u: 'ʌ',
  th: 'θ',
  sh: 'ʃ',
  ch: 'tʃ',
  ng: 'ŋ',
  j: 'dʒ',
  r: 'ɹ',
  er: 'ɝ',
  ar: 'ɑɹ',
  or: 'ɔɹ',
  ir: 'ɪɹ',
  ur: 'ʊɹ',
};

class KokoroTTSEngine {
  private session: InferenceSession | null = null;
  private isModelLoaded = false;
  private voiceCache = new Map<string, Float32Array>();
  private currentModelId: string | null = null;
  private isOnnxAvailable = true;

  // Status callback
  private statusCallback: ((status: GenerationStatus) => void) | null = null;

  /**
   * Set status callback for generation progress updates
   */
  setStatusCallback(callback: ((status: GenerationStatus) => void) | null): void {
    this.statusCallback = callback;
  }

  private updateStatus(status: Partial<GenerationStatus>): void {
    if (this.statusCallback) {
      this.statusCallback({
        phase: 'idle',
        progress: 0,
        message: '',
        ...status,
      } as GenerationStatus);
    }
  }

  /**
   * Check if ONNX runtime is available
   */
  checkOnnxAvailability(): boolean {
    try {
      if (typeof InferenceSession === 'undefined' || typeof InferenceSession.create !== 'function') {
        console.error('ONNX Runtime is not properly initialized');
        this.isOnnxAvailable = false;
        return false;
      }
      this.isOnnxAvailable = true;
      return true;
    } catch (error) {
      console.error('Error checking ONNX availability:', error);
      this.isOnnxAvailable = false;
      return false;
    }
  }

  /**
   * Check if a model is downloaded
   */
  async isModelDownloaded(modelId: string): Promise<boolean> {
    try {
      const modelPath = FileSystem.cacheDirectory + modelId;
      const fileInfo = await FileSystem.getInfoAsync(modelPath);
      return fileInfo.exists;
    } catch (error) {
      console.error('Error checking model:', error);
      return false;
    }
  }

  /**
   * Download a model with progress callback
   */
  async downloadModel(
    modelId: string,
    onProgress: (progress: number) => void
  ): Promise<boolean> {
    try {
      const model = MODELS[modelId];
      if (!model) {
        throw new Error(`Model ${modelId} not found`);
      }

      const modelPath = FileSystem.cacheDirectory + modelId;

      const downloadResumable = FileSystem.createDownloadResumable(
        model.url,
        modelPath,
        {},
        (downloadProgress) => {
          const progress = downloadProgress.totalBytesWritten / downloadProgress.totalBytesExpectedToWrite;
          onProgress(progress);
        }
      );

      const result = await downloadResumable.downloadAsync();
      return !!result?.uri;
    } catch (error) {
      console.error('Error downloading model:', error);
      return false;
    }
  }

  /**
   * Delete a downloaded model
   */
  async deleteModel(modelId: string): Promise<boolean> {
    try {
      const modelPath = FileSystem.cacheDirectory + modelId;
      await FileSystem.deleteAsync(modelPath);
      return true;
    } catch (error) {
      console.error('Error deleting model:', error);
      return false;
    }
  }

  /**
   * Load a model for inference
   */
  async loadModel(modelId: string): Promise<boolean> {
    try {
      if (!this.checkOnnxAvailability()) {
        console.error('ONNX Runtime not available');
        return false;
      }

      const modelPath = FileSystem.cacheDirectory + modelId;
      const fileInfo = await FileSystem.getInfoAsync(modelPath);
      if (!fileInfo.exists) {
        console.error('Model file not found');
        return false;
      }

      this.updateStatus({
        phase: 'inferencing',
        progress: 0.1,
        message: 'Loading model into memory...',
      });

      const options = {
        executionProviders: ['cpuexecutionprovider'],
        graphOptimizationLevel: 'all',
        enableCpuMemArena: true,
        enableMemPattern: true,
        executionMode: 'sequential',
      };

      try {
        this.session = await InferenceSession.create(modelPath, options as any);
      } catch {
        this.session = await InferenceSession.create(modelPath as any);
      }

      if (!this.session) {
        console.error('Failed to create session');
        return false;
      }

      this.isModelLoaded = true;
      this.currentModelId = modelId;

      this.updateStatus({
        phase: 'complete',
        progress: 1,
        message: 'Model loaded successfully',
      });

      return true;
    } catch (error) {
      console.error('Error loading model:', error);
      return false;
    }
  }

  /**
   * Check if a voice is downloaded
   */
  async isVoiceDownloaded(voiceId: string): Promise<boolean> {
    try {
      const voicePath = `${FileSystem.documentDirectory}voices/${voiceId}.bin`;
      const fileInfo = await FileSystem.getInfoAsync(voicePath);
      return fileInfo.exists;
    } catch (error) {
      return false;
    }
  }

  /**
   * Download a voice file
   */
  async downloadVoice(voiceId: string): Promise<boolean> {
    try {
      const voiceDirPath = `${FileSystem.documentDirectory}voices`;
      const dirInfo = await FileSystem.getInfoAsync(voiceDirPath);

      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(voiceDirPath, { intermediates: true });
      }

      const voiceFilePath = `${voiceDirPath}/${voiceId}.bin`;
      const voiceUrl = `${VOICE_DATA_URL}/${voiceId}.bin`;

      const downloadResult = await FileSystem.downloadAsync(voiceUrl, voiceFilePath);
      return downloadResult.status === 200;
    } catch (error) {
      console.error('Error downloading voice:', error);
      return false;
    }
  }

  /**
   * Get voice data
   */
  private async getVoiceData(voiceId: string): Promise<Float32Array> {
    if (this.voiceCache.has(voiceId)) {
      return this.voiceCache.get(voiceId)!;
    }

    const voicePath = `${FileSystem.documentDirectory}voices/${voiceId}.bin`;
    const fileInfo = await FileSystem.getInfoAsync(voicePath);

    if (!fileInfo.exists) {
      throw new Error(`Voice ${voiceId} not downloaded`);
    }

    const base64Data = await FileSystem.readAsStringAsync(voicePath, {
      encoding: FileSystem.EncodingType.Base64,
    });

    const binaryString = atob(base64Data);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    const voiceData = new Float32Array(bytes.buffer);
    this.voiceCache.set(voiceId, voiceData);

    return voiceData;
  }

  /**
   * Normalize text for phonemization
   */
  private normalizeText(text: string): string {
    text = text.trim();
    text = text.replace(/\s+/g, ' ');
    text = text.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"');
    text = text.replace(/…/g, '...');
    return text;
  }

  /**
   * Phonemize text
   */
  private phonemize(text: string): string {
    text = this.normalizeText(text);
    const words = text.split(/\s+/);

    const phonemizedWords = words.map((word) => {
      const lowerWord = word.toLowerCase().replace(/[.,!?;:'"]/g, '');
      if (COMMON_WORD_PHONEMES[lowerWord]) {
        return COMMON_WORD_PHONEMES[lowerWord];
      }

      let phonemes = '';
      let i = 0;

      while (i < word.length) {
        if (i < word.length - 1) {
          const digraph = word.substring(i, i + 2).toLowerCase();
          if (ENGLISH_PHONEME_MAP[digraph]) {
            phonemes += ENGLISH_PHONEME_MAP[digraph];
            i += 2;
            continue;
          }
        }

        const char = word[i].toLowerCase();
        if (ENGLISH_PHONEME_MAP[char]) {
          phonemes += ENGLISH_PHONEME_MAP[char];
        } else if (/[a-z]/.test(char)) {
          phonemes += char;
        } else if (/[.,!?;:'"]/g.test(char)) {
          phonemes += char;
        }

        i++;
      }

      if (phonemes.length > 2 && !/[.,!?;:'"]/g.test(phonemes)) {
        const firstVowelMatch = phonemes.match(/[ɑɐɒæəɘɚɛɜɝɞɨɪʊʌɔoeiuaɑː]/);
        if (firstVowelMatch && firstVowelMatch.index !== undefined) {
          const vowelIndex = firstVowelMatch.index;
          phonemes = phonemes.substring(0, vowelIndex) + 'ˈ' + phonemes.substring(vowelIndex);
        }
      }

      return phonemes;
    });

    return phonemizedWords.join(' ');
  }

  /**
   * Tokenize phonemized text
   */
  private tokenize(phonemes: string): number[] {
    if (!/[ɑɐɒæəɘɚɛɜɝɞɨɪʊʌɔˈˌː]/.test(phonemes)) {
      phonemes = this.phonemize(phonemes);
    }

    const tokens: number[] = [0]; // Start token

    for (const char of phonemes) {
      if (VOCAB[char] !== undefined) {
        tokens.push(VOCAB[char]);
      }
    }

    tokens.push(0); // End token
    return tokens;
  }

  /**
   * Intelligently chunk long text for processing
   */
  chunkText(text: string, maxChunkLength: number = 400): TextChunk[] {
    const chunks: TextChunk[] = [];
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
    
    let currentChunk = '';
    let currentStartIndex = 0;
    let chunkId = 0;

    for (const sentence of sentences) {
      if (currentChunk.length + sentence.length <= maxChunkLength) {
        currentChunk += sentence;
      } else {
        if (currentChunk) {
          chunks.push({
            id: chunkId++,
            text: currentChunk.trim(),
            startIndex: currentStartIndex,
            endIndex: currentStartIndex + currentChunk.length,
            status: 'pending',
          });
        }
        currentStartIndex += currentChunk.length;
        currentChunk = sentence;
      }
    }

    if (currentChunk) {
      chunks.push({
        id: chunkId,
        text: currentChunk.trim(),
        startIndex: currentStartIndex,
        endIndex: currentStartIndex + currentChunk.length,
        status: 'pending',
      });
    }

    return chunks;
  }

  /**
   * Generate audio from text
   */
  async generateAudio(
    text: string,
    voiceId: string = 'af_heart',
    speed: number = 1.0
  ): Promise<{ sound: Audio.Sound; uri: string } | null> {
    if (!this.isOnnxAvailable) {
      throw new Error('ONNX Runtime is not available');
    }

    if (!this.isModelLoaded || !this.session) {
      throw new Error('Model not loaded');
    }

    try {
      this.updateStatus({
        phase: 'tokenizing',
        progress: 0.1,
        message: 'Processing text...',
      });

      // Tokenize
      const tokens = this.tokenize(text);
      const numTokens = Math.min(Math.max(tokens.length - 2, 0), 509);

      this.updateStatus({
        phase: 'inferencing',
        progress: 0.3,
        message: 'Getting voice style...',
      });

      // Get voice data
      const voiceData = await this.getVoiceData(voiceId);
      const offset = numTokens * STYLE_DIM;
      const styleData = voiceData.slice(offset, offset + STYLE_DIM);

      this.updateStatus({
        phase: 'inferencing',
        progress: 0.4,
        message: 'Running inference...',
      });

      // Prepare inputs
      const inputs: Record<string, Tensor> = {};

      try {
        inputs['input_ids'] = new Tensor('int64', new Int32Array(tokens), [1, tokens.length]);
      } catch {
        inputs['input_ids'] = new Tensor('int64', tokens as any, [1, tokens.length]);
      }

      inputs['style'] = new Tensor('float32', new Float32Array(styleData), [1, STYLE_DIM]);
      inputs['speed'] = new Tensor('float32', new Float32Array([speed]), [1]);

      const startTime = Date.now();
      const outputs = await this.session.run(inputs);
      const inferenceTime = Date.now() - startTime;

      if (!outputs?.waveform?.data) {
        throw new Error('Invalid output from model');
      }

      this.updateStatus({
        phase: 'converting',
        progress: 0.8,
        message: 'Converting to audio...',
        tokensPerSecond: numTokens / (inferenceTime / 1000),
        timeToFirstToken: inferenceTime,
      });

      // Convert to audio
      const waveform = outputs.waveform.data as Float32Array;
      const audioUri = await this.floatArrayToAudioFile(waveform);

      // Create sound
      const { sound } = await Audio.Sound.createAsync(
        { uri: audioUri },
        { shouldPlay: false }
      );

      this.updateStatus({
        phase: 'complete',
        progress: 1,
        message: 'Audio generated successfully',
      });

      return { sound, uri: audioUri };
    } catch (error) {
      this.updateStatus({
        phase: 'error',
        progress: 0,
        message: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
      throw error;
    }
  }

  /**
   * Convert float array to WAV file
   */
  private async floatArrayToAudioFile(floatArray: Float32Array): Promise<string> {
    const wavBuffer = this.floatArrayToWav(floatArray, SAMPLE_RATE);
    const base64Data = this.arrayBufferToBase64(wavBuffer);
    const tempFilePath = `${FileSystem.cacheDirectory}audio_${Date.now()}.wav`;

    await FileSystem.writeAsStringAsync(tempFilePath, base64Data, {
      encoding: FileSystem.EncodingType.Base64,
    });

    return tempFilePath;
  }

  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  private floatArrayToWav(floatArray: Float32Array, sampleRate: number): ArrayBuffer {
    const numSamples = floatArray.length;
    const int16Array = new Int16Array(numSamples);

    for (let i = 0; i < numSamples; i++) {
      int16Array[i] = Math.max(-32768, Math.min(32767, Math.floor(floatArray[i] * 32767)));
    }

    const headerLength = 44;
    const dataLength = int16Array.length * 2;
    const buffer = new ArrayBuffer(headerLength + dataLength);
    const view = new DataView(buffer);

    // WAV header
    const writeString = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    };

    writeString(0, 'RIFF');
    view.setUint32(4, 36 + dataLength, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(36, 'data');
    view.setUint32(40, dataLength, true);

    for (let i = 0; i < numSamples; i++) {
      view.setInt16(headerLength + i * 2, int16Array[i], true);
    }

    return buffer;
  }

  /**
   * Get current model ID
   */
  getCurrentModelId(): string | null {
    return this.currentModelId;
  }

  /**
   * Check if model is loaded
   */
  isLoaded(): boolean {
    return this.isModelLoaded;
  }

  /**
   * Unload current model
   */
  async unloadModel(): Promise<void> {
    this.session = null;
    this.isModelLoaded = false;
    this.currentModelId = null;
    this.voiceCache.clear();
  }
}

// Export singleton instance
export const ttsEngine = new KokoroTTSEngine();
