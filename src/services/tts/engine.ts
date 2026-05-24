import * as FileSystem from 'expo-file-system';
import { InferenceSession, Tensor } from 'onnxruntime-react-native';
import { Audio } from 'expo-av';
import { Platform } from 'react-native';
import { MODELS } from './models';
import { VOICES } from './voices';
import { GenerationStatus, TextChunk } from '../../types';
import { phonemize as phonemizeText, normalizeText } from './phonemizer';

// Constants
const SAMPLE_RATE = 24000;
const STYLE_DIM = 256;
const MAX_PHONEME_LENGTH = 510;
const VOICE_DATA_URL = 'https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/voices';

// Audio quality improvements
const AUDIO_NORMALIZATION_FACTOR = 0.95; // Prevent clipping
const AUDIO_DC_OFFSET_REMOVAL = true; // Remove DC offset for cleaner audio

// Vocabulary mapping for tokenization
const VOCAB = (() => {
  const _pad = '$';
  const _punctuation = ';:,.!?¡¿—…"«»"" ';
  const _letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  const _letters_ipa =
    'ɑɐɒæɓʙβɔɕçɗɖðʤəɘɚɛɜɝɞɟʄɡɠɢʛɦɧħɥʜɨɪʝɭɬɫɮʟɱɯɰŋɳɲɴøɵɸθœɶʘɹɺɾɻʀʁɽʂʃʈʧʉʊʋⱱʌɣɤʍχʎʏʑʐʒʔʡʕʢǀǁǂǃˈˌːˑʼʴʰʱʲʷˠˤ˞↓↑→↗↘̩ᵻ';

  const symbols = [_pad, ..._punctuation.split(''), ..._letters.split(''), ..._letters_ipa.split('')];
  const dicts: Record<string, number> = {};

  for (let i = 0; i < symbols.length; i++) {
    dicts[symbols[i]] = i;
  }

  return dicts;
})();

const ENGLISH_PHONEME_MAP: Record<string, string> = {
  // Vowels
  a: 'æ',
  e: 'ɛ',
  i: 'ɪ',
  o: 'ɑ',
  u: 'ʌ',
  
  // Vowel combinations
  ee: 'iː',
  ea: 'iː',
  oo: 'uː',
  ou: 'aʊ',
  ow: 'aʊ',
  oi: 'ɔɪ',
  oy: 'ɔɪ',
  ai: 'eɪ',
  ay: 'eɪ',
  au: 'ɔː',
  aw: 'ɔː',
  
  // Consonant combinations
  th: 'θ',
  sh: 'ʃ',
  ch: 'tʃ',
  ng: 'ŋ',
  ph: 'f',
  gh: 'f',
  wh: 'w',
  
  // R-colored vowels
  er: 'ɜːɹ',
  ar: 'ɑːɹ',
  or: 'ɔːɹ',
  ir: 'ɪɹ',
  ur: 'ɜːɹ',
  
  // Single consonants
  b: 'b',
  c: 'k',
  d: 'd',
  f: 'f',
  g: 'ɡ',
  h: 'h',
  j: 'dʒ',
  k: 'k',
  l: 'l',
  m: 'm',
  n: 'n',
  p: 'p',
  q: 'k',
  r: 'ɹ',
  s: 's',
  t: 't',
  v: 'v',
  w: 'w',
  x: 'ks',
  y: 'j',
  z: 'z',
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
   * Phonemize text using improved phonemizer
   */
  private phonemize(text: string): string {
    return phonemizeText(text);
  }

  /**
   * Tokenize phonemized text
   */
  private tokenize(phonemes: string): number[] {
    if (!/[ɑɐɒæəɘɚɛɜɝɞɨɪʊʌɔˈˌː]/.test(phonemes)) {
      phonemes = this.phonemize(phonemes);
    }

    const tokens: number[] = [];

    for (const char of phonemes) {
      if (VOCAB[char] !== undefined) {
        tokens.push(VOCAB[char]);
      }
    }

    // Enforce maximum token length (510 tokens + 2 pad tokens = 512 total)
    // This is a hard limit for the Kokoro model
    if (tokens.length > 510) {
      console.warn(`Token length ${tokens.length} exceeds maximum 510, truncating`);
      tokens.splice(510);
    }

    // Add pad tokens at start and end
    tokens.unshift(0); // Start pad
    tokens.push(0);    // End pad

    return tokens;
  }

  /**
   * Intelligently chunk long text for processing
   */
  chunkText(text: string, maxChunkLength: number = 300): TextChunk[] {
    const chunks: TextChunk[] = [];
    
    // For very short text, return as single chunk
    if (text.length <= maxChunkLength) {
      return [{
        id: 0,
        text: text.trim(),
        startIndex: 0,
        endIndex: text.length,
        status: 'pending',
      }];
    }
    
    // Split by sentences first
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
    
    let currentChunk = '';
    let currentStartIndex = 0;
    let chunkId = 0;

    for (const sentence of sentences) {
      const trimmedSentence = sentence.trim();
      
      // If adding this sentence would exceed limit, save current chunk
      if (currentChunk.length > 0 && currentChunk.length + trimmedSentence.length > maxChunkLength) {
        chunks.push({
          id: chunkId++,
          text: currentChunk.trim(),
          startIndex: currentStartIndex,
          endIndex: currentStartIndex + currentChunk.length,
          status: 'pending',
        });
        currentStartIndex += currentChunk.length;
        currentChunk = '';
      }
      
      // If a single sentence is too long, split by commas/phrases
      if (trimmedSentence.length > maxChunkLength) {
        const phrases = trimmedSentence.split(/,\s+/);
        for (const phrase of phrases) {
          if (currentChunk.length + phrase.length > maxChunkLength && currentChunk) {
            chunks.push({
              id: chunkId++,
              text: currentChunk.trim(),
              startIndex: currentStartIndex,
              endIndex: currentStartIndex + currentChunk.length,
              status: 'pending',
            });
            currentStartIndex += currentChunk.length;
            currentChunk = '';
          }
          currentChunk += (currentChunk ? ', ' : '') + phrase;
        }
      } else {
        currentChunk += (currentChunk ? ' ' : '') + trimmedSentence;
      }
    }

    // Add remaining chunk
    if (currentChunk.trim()) {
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
      
      // Voice file contains style vectors for different token lengths
      // Each vector is 256 floats (STYLE_DIM)
      // Index by number of tokens (excluding pad tokens at start/end)
      const numTokensForStyle = Math.min(Math.max(tokens.length - 2, 0), 509);
      const offset = numTokensForStyle * STYLE_DIM;
      const styleData = voiceData.slice(offset, offset + STYLE_DIM);
      
      if (styleData.length !== STYLE_DIM) {
        throw new Error(`Invalid style data length: ${styleData.length}, expected ${STYLE_DIM}`);
      }

      this.updateStatus({
        phase: 'inferencing',
        progress: 0.4,
        message: 'Running inference...',
      });

      // Prepare inputs with correct types and shapes
      const inputs: Record<string, Tensor> = {};

      // Input IDs must be int64 with shape [1, sequence_length]
      try {
        // Try BigInt64Array first (proper int64)
        const int64Tokens = new BigInt64Array(tokens.map(t => BigInt(t)));
        inputs['input_ids'] = new Tensor('int64', int64Tokens, [1, tokens.length]);
      } catch {
        // Fallback to Int32Array
        try {
          inputs['input_ids'] = new Tensor('int64', new Int32Array(tokens), [1, tokens.length]);
        } catch {
          // Last resort - use tokens as-is
          inputs['input_ids'] = new Tensor('int64', tokens as any, [1, tokens.length]);
        }
      }

      // Style must be float32 with shape [1, 256]
      inputs['style'] = new Tensor('float32', new Float32Array(styleData), [1, STYLE_DIM]);
      
      // Speed must be float32 with shape [1]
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
    
    // Step 1: Remove DC offset for cleaner audio
    let dcOffset = 0;
    if (AUDIO_DC_OFFSET_REMOVAL) {
      for (let i = 0; i < numSamples; i++) {
        dcOffset += floatArray[i];
      }
      dcOffset /= numSamples;
    }
    
    // Step 2: Find peak for normalization
    let peak = 0;
    for (let i = 0; i < numSamples; i++) {
      const sample = floatArray[i] - dcOffset;
      const absSample = Math.abs(sample);
      if (absSample > peak) {
        peak = absSample;
      }
    }
    
    // Step 3: Calculate normalization factor
    const normFactor = peak > 0 ? (AUDIO_NORMALIZATION_FACTOR / peak) : 1.0;
    
    // Step 4: Convert to 16-bit PCM with normalization
    const int16Array = new Int16Array(numSamples);
    for (let i = 0; i < numSamples; i++) {
      const normalizedSample = (floatArray[i] - dcOffset) * normFactor;
      // Clamp to prevent any overflow
      const clampedSample = Math.max(-1.0, Math.min(1.0, normalizedSample));
      int16Array[i] = Math.floor(clampedSample * 32767);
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
    view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
    view.setUint16(20, 1, true); // AudioFormat (1 for PCM)
    view.setUint16(22, 1, true); // NumChannels (1 for mono)
    view.setUint32(24, sampleRate, true); // SampleRate
    view.setUint32(28, sampleRate * 2, true); // ByteRate
    view.setUint16(32, 2, true); // BlockAlign
    view.setUint16(34, 16, true); // BitsPerSample
    writeString(36, 'data');
    view.setUint32(40, dataLength, true);

    // Write audio data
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
