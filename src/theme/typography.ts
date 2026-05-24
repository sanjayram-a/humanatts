import { Platform, TextStyle } from 'react-native';

// Typography scale following iOS Human Interface Guidelines
const fontFamily = Platform.select({
  ios: {
    regular: 'System',
    medium: 'System',
    semibold: 'System',
    bold: 'System',
  },
  android: {
    regular: 'Roboto',
    medium: 'Roboto',
    semibold: 'Roboto',
    bold: 'Roboto',
  },
  default: {
    regular: 'System',
    medium: 'System',
    semibold: 'System',
    bold: 'System',
  },
});

export const typography = {
  // Display styles - for hero sections
  display: {
    large: {
      fontFamily: fontFamily.bold,
      fontSize: 44,
      lineHeight: 52,
      fontWeight: '700',
      letterSpacing: -0.5,
    } as TextStyle,
    medium: {
      fontFamily: fontFamily.bold,
      fontSize: 36,
      lineHeight: 44,
      fontWeight: '700',
      letterSpacing: -0.3,
    } as TextStyle,
    small: {
      fontFamily: fontFamily.semibold,
      fontSize: 28,
      lineHeight: 36,
      fontWeight: '600',
      letterSpacing: -0.2,
    } as TextStyle,
  },

  // Headline styles
  headline: {
    large: {
      fontFamily: fontFamily.semibold,
      fontSize: 24,
      lineHeight: 32,
      fontWeight: '600',
      letterSpacing: 0,
    } as TextStyle,
    medium: {
      fontFamily: fontFamily.semibold,
      fontSize: 20,
      lineHeight: 28,
      fontWeight: '600',
      letterSpacing: 0,
    } as TextStyle,
    small: {
      fontFamily: fontFamily.semibold,
      fontSize: 18,
      lineHeight: 24,
      fontWeight: '600',
      letterSpacing: 0,
    } as TextStyle,
  },

  // Title styles
  title: {
    large: {
      fontFamily: fontFamily.medium,
      fontSize: 20,
      lineHeight: 28,
      fontWeight: '500',
      letterSpacing: 0,
    } as TextStyle,
    medium: {
      fontFamily: fontFamily.medium,
      fontSize: 17,
      lineHeight: 24,
      fontWeight: '500',
      letterSpacing: 0,
    } as TextStyle,
    small: {
      fontFamily: fontFamily.medium,
      fontSize: 15,
      lineHeight: 22,
      fontWeight: '500',
      letterSpacing: 0,
    } as TextStyle,
  },

  // Body styles
  body: {
    large: {
      fontFamily: fontFamily.regular,
      fontSize: 17,
      lineHeight: 26,
      fontWeight: '400',
      letterSpacing: 0,
    } as TextStyle,
    medium: {
      fontFamily: fontFamily.regular,
      fontSize: 15,
      lineHeight: 22,
      fontWeight: '400',
      letterSpacing: 0,
    } as TextStyle,
    small: {
      fontFamily: fontFamily.regular,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: '400',
      letterSpacing: 0,
    } as TextStyle,
  },

  // Label styles
  label: {
    large: {
      fontFamily: fontFamily.medium,
      fontSize: 15,
      lineHeight: 20,
      fontWeight: '500',
      letterSpacing: 0.1,
    } as TextStyle,
    medium: {
      fontFamily: fontFamily.medium,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: '500',
      letterSpacing: 0.1,
    } as TextStyle,
    small: {
      fontFamily: fontFamily.medium,
      fontSize: 11,
      lineHeight: 16,
      fontWeight: '500',
      letterSpacing: 0.2,
    } as TextStyle,
  },

  // Caption styles
  caption: {
    large: {
      fontFamily: fontFamily.regular,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: '400',
      letterSpacing: 0.1,
    } as TextStyle,
    medium: {
      fontFamily: fontFamily.regular,
      fontSize: 11,
      lineHeight: 16,
      fontWeight: '400',
      letterSpacing: 0.2,
    } as TextStyle,
    small: {
      fontFamily: fontFamily.regular,
      fontSize: 10,
      lineHeight: 14,
      fontWeight: '400',
      letterSpacing: 0.2,
    } as TextStyle,
  },
} as const;

export type Typography = typeof typography;
