const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Add support for .bin files (for voice data)
config.resolver.assetExts.push('bin');
config.resolver.assetExts.push('onnx');

module.exports = config;
