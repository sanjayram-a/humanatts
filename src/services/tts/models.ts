import { TTSModel } from '../../types';

// Base URL for model downloads
const MODEL_BASE_URL = 'https://huggingface.co/onnx-community/Kokoro-82M-ONNX/resolve/main/onnx';

// Model definitions with specs
export const MODELS: Record<string, TTSModel> = {
  'model_q8f16.onnx': {
    id: 'model_q8f16.onnx',
    name: 'Kokoro Balanced',
    size: '86 MB',
    sizeBytes: 90177536,
    description: 'Best balance between quality and performance. Recommended for most devices.',
    url: `${MODEL_BASE_URL}/model_q8f16.onnx`,
    minMemory: '512 MB RAM',
    quality: 'high',
    speed: 'fast',
    recommended: true,
  },
  'model_quantized.onnx': {
    id: 'model_quantized.onnx',
    name: 'Kokoro Lite',
    size: '92 MB',
    sizeBytes: 96468992,
    description: 'Optimized for older devices with limited memory.',
    url: `${MODEL_BASE_URL}/model_quantized.onnx`,
    minMemory: '384 MB RAM',
    quality: 'medium',
    speed: 'fast',
  },
  'model_fp16.onnx': {
    id: 'model_fp16.onnx',
    name: 'Kokoro HD',
    size: '163 MB',
    sizeBytes: 170917888,
    description: 'Higher quality audio with FP16 precision.',
    url: `${MODEL_BASE_URL}/model_fp16.onnx`,
    minMemory: '1 GB RAM',
    quality: 'high',
    speed: 'medium',
  },
  'model.onnx': {
    id: 'model.onnx',
    name: 'Kokoro Ultra',
    size: '326 MB',
    sizeBytes: 341835776,
    description: 'Maximum quality. Full precision for the best audio output.',
    url: `${MODEL_BASE_URL}/model.onnx`,
    minMemory: '2 GB RAM',
    quality: 'highest',
    speed: 'slow',
  },
  'model_q4f16.onnx': {
    id: 'model_q4f16.onnx',
    name: 'Kokoro Compact',
    size: '154 MB',
    sizeBytes: 161480704,
    description: 'Good quality with reduced size using Q4 quantization.',
    url: `${MODEL_BASE_URL}/model_q4f16.onnx`,
    minMemory: '768 MB RAM',
    quality: 'medium',
    speed: 'medium',
  },
};

export const getModelById = (id: string): TTSModel | undefined => {
  return MODELS[id];
};

export const getRecommendedModel = (): TTSModel => {
  return MODELS['model_q8f16.onnx'];
};

export const getAllModels = (): TTSModel[] => {
  return Object.values(MODELS);
};
