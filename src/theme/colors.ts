// Humana TTS - Design System
// A warm, elegant color palette inspired by modern iOS design

export const colors = {
  // Primary palette - Warm coral/peach tones
  primary: {
    50: '#FFF5F2',
    100: '#FFE8E0',
    200: '#FFD0C2',
    300: '#FFB199',
    400: '#FF8A6B',
    500: '#FF6B4A', // Main primary
    600: '#E85A3C',
    700: '#C44830',
    800: '#9C3826',
    900: '#7A2D1E',
  },

  // Secondary - Deep purple/indigo
  secondary: {
    50: '#F0EEFF',
    100: '#E0DCFF',
    200: '#C4BBFF',
    300: '#A394FF',
    400: '#8670FF',
    500: '#6B4EFF', // Main secondary
    600: '#5A3DE8',
    700: '#4830C4',
    800: '#38269C',
    900: '#2D1E7A',
  },

  // Accent - Teal/cyan
  accent: {
    50: '#E8FFFE',
    100: '#D0FFFC',
    200: '#A3FFF7',
    300: '#6BFFF0',
    400: '#3DFFE8',
    500: '#00E5D0', // Main accent
    600: '#00C4B3',
    700: '#009C8F',
    800: '#007A70',
    900: '#005A53',
  },

  // Neutral - Warm grays
  neutral: {
    0: '#FFFFFF',
    50: '#FAFAFA',
    100: '#F5F5F5',
    200: '#EEEEEE',
    300: '#E0E0E0',
    400: '#BDBDBD',
    500: '#9E9E9E',
    600: '#757575',
    700: '#616161',
    800: '#424242',
    900: '#212121',
    950: '#121212',
  },

  // Background colors
  background: {
    primary: '#0F0F1A',
    secondary: '#1A1A2E',
    tertiary: '#242444',
    card: '#1E1E35',
    elevated: '#2A2A4A',
  },

  // Surface colors
  surface: {
    primary: '#FFFFFF',
    secondary: '#F8F8FC',
    tertiary: '#F0F0F8',
  },

  // Semantic colors
  success: {
    light: '#4ADE80',
    main: '#22C55E',
    dark: '#16A34A',
  },

  warning: {
    light: '#FCD34D',
    main: '#F59E0B',
    dark: '#D97706',
  },

  error: {
    light: '#FB7185',
    main: '#EF4444',
    dark: '#DC2626',
  },

  info: {
    light: '#60A5FA',
    main: '#3B82F6',
    dark: '#2563EB',
  },

  // Text colors
  text: {
    primary: '#FFFFFF',
    secondary: 'rgba(255, 255, 255, 0.7)',
    tertiary: 'rgba(255, 255, 255, 0.5)',
    disabled: 'rgba(255, 255, 255, 0.3)',
    inverse: '#1A1A2E',
    link: '#FF6B4A',
  },

  // Gradients (defined as arrays for LinearGradient)
  gradients: {
    primary: ['#FF6B4A', '#FF8A6B', '#FFAB8E'],
    secondary: ['#6B4EFF', '#8670FF', '#A394FF'],
    accent: ['#00E5D0', '#3DFFE8', '#6BFFF0'],
    dark: ['#1A1A2E', '#242444', '#2A2A4A'],
    glass: ['rgba(255, 255, 255, 0.1)', 'rgba(255, 255, 255, 0.05)'],
    sunset: ['#FF6B4A', '#6B4EFF'],
    aurora: ['#00E5D0', '#6B4EFF', '#FF6B4A'],
  },
} as const;

export type ColorPalette = typeof colors;
