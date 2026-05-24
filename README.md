<<<<<<< HEAD
# humanatts
=======
# Humana TTS

A beautiful React Native + Expo app for converting text to natural speech using on-device AI.

## Features

- **On-device TTS**: Uses Kokoro TTS model with ONNX Runtime for 100% offline text-to-speech
- **Multiple voices**: Choose from various natural-sounding voices
- **PDF & TXT support**: Import documents and convert them to speech
- **Audio history**: Save and manage your generated audio files
- **Beautiful UI**: iOS-inspired design with smooth animations
- **Adjustable speed**: Control speech rate from 0.5x to 2.0x

## Getting Started

### Prerequisites

- Node.js (v18 or later)
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- iOS Simulator (macOS) or Android Emulator

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npx expo start
```

3. Run on your preferred platform:
   - Press `i` for iOS Simulator
   - Press `a` for Android Emulator
   - Scan QR code with Expo Go app on your device

### Building for Production

For iOS:
```bash
npx eas build --platform ios --profile production
```

For Android:
```bash
npx eas build --platform android --profile production
```

## Project Structure

```
src/
├── components/         # Reusable UI components
│   ├── common/        # Buttons, inputs, cards, etc.
│   └── audio/         # Audio player component
├── screens/           # App screens
│   ├── onboarding/    # Welcome, SignIn, SignUp, ForgotPassword
│   ├── model/         # Permissions, ModelDownload, ModelLoading
│   └── main/          # Home, History, Settings
├── navigation/        # React Navigation setup
├── services/          # Business logic
│   ├── tts/          # TTS engine, models, voices
│   ├── auth/         # Authentication (scaffolded)
│   ├── storage/      # AsyncStorage utilities
│   └── documents/    # PDF/TXT handling
├── theme/            # Design system (colors, typography, spacing)
├── hooks/            # Custom React hooks
├── types/            # TypeScript type definitions
└── utils/            # Utility functions
```

## Models

The app supports multiple Kokoro TTS model variants:

| Model | Size | Quality | Speed |
|-------|------|---------|-------|
| Kokoro Balanced (Q8F16) | 86 MB | High | Fast |
| Kokoro Lite (Quantized) | 92 MB | Medium | Fast |
| Kokoro HD (FP16) | 163 MB | High | Medium |
| Kokoro Ultra (Full) | 326 MB | Highest | Slow |

## Authentication

Authentication is currently scaffolded but skipped for development. The app includes:
- Email/password sign up and sign in
- Google OAuth integration
- Password reset flow

To enable authentication, set up Supabase and update the configuration in `src/services/auth/index.ts`.

## License

MIT License - See LICENSE file for details.

## Acknowledgments

- [Kokoro TTS](https://github.com/hexgrad/kokoro) - Open-source TTS model
- [ONNX Runtime](https://onnxruntime.ai/) - Cross-platform ML inference
- [Expo](https://expo.dev/) - React Native development platform
>>>>>>> ae42817 (initial)
