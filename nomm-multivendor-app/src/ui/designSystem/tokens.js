import { scale, verticalScale } from '../../utils/scaling'

export const spacing = Object.freeze({
  xxs: scale(2),
  xs: scale(4),
  sm: scale(8),
  md: scale(12),
  lg: scale(16),
  xl: scale(20),
  xxl: scale(24),
  section: verticalScale(28)
})

// Vertical rhythm for multivendor Discovery. Every section applies these itself,
// so two adjacent sections sit sectionTop + sectionBottom (16pt) apart.
export const discoverySpacing = Object.freeze({
  bannerTop: scale(16),
  bannerBottom: scale(4),
  sectionTop: scale(12),
  sectionBottom: scale(4)
})

export const radii = Object.freeze({
  none: 0,
  sm: scale(6),
  md: scale(10),
  tile: scale(12),
  lg: scale(14),
  xl: scale(18),
  round: scale(999)
})

export const sizes = Object.freeze({
  touchTarget: scale(44),
  headerContent: verticalScale(56),
  iconButton: scale(36),
  input: verticalScale(48),
  primaryButton: verticalScale(48),
  compactTile: scale(80)
})

export const typeScale = Object.freeze({
  display: { fontSize: scale(28), lineHeight: scale(34), fontWeight: '700' },
  title: { fontSize: scale(22), lineHeight: scale(28), fontWeight: '700' },
  heading: { fontSize: scale(18), lineHeight: scale(24), fontWeight: '700' },
  body: { fontSize: scale(14), lineHeight: scale(20), fontWeight: '400' },
  bodyStrong: { fontSize: scale(14), lineHeight: scale(20), fontWeight: '600' },
  caption: { fontSize: scale(12), lineHeight: scale(16), fontWeight: '400' }
})

const lightColors = Object.freeze({
  canvas: '#FFF8F1',
  surface: '#FFFFFF',
  surfaceSubtle: '#FFF3E0',
  surfaceElevated: '#FFFFFF',
  textPrimary: '#1A1A1A',
  textSecondary: '#6B7280',
  textMuted: '#6B7280',
  textOnAccent: '#FFFFFF',
  textOnDanger: '#FFFFFF',
  borderSubtle: '#F0E0D2',
  borderStandard: '#F0E0D2',
  overlay: 'rgba(0, 0, 0, 0.46)',
  skeleton: '#F5E6D8',
  skeletonHighlight: '#FFF8F1',
  success: '#16A34A',
  warning: '#F59E0B',
  danger: '#DC2626',
  info: '#D84315'
})

const darkColors = Object.freeze({
  canvas: '#000000',
  surface: '#18181B',
  surfaceSubtle: '#202024',
  surfaceElevated: '#27272A',
  textPrimary: '#FAFAFA',
  textSecondary: '#D4D4D8',
  textMuted: '#A1A1AA',
  textOnAccent: '#FFFFFF',
  textOnDanger: '#FFFFFF',
  borderSubtle: 'rgba(161, 161, 170, 0.22)',
  borderStandard: 'rgba(161, 161, 170, 0.34)',
  overlay: 'rgba(0, 0, 0, 0.72)',
  skeleton: '#202024',
  skeletonHighlight: '#2B2B30',
  success: '#16A34A',
  warning: '#FBBF24',
  danger: '#DC2626',
  info: '#FF9E5E'
})

export const resolveMultivendorTokens = (themeName, legacyTheme = {}) => {
  const isDark = themeName === 'Dark'
  const colors = isDark ? darkColors : lightColors

  return {
    isDark,
    colors: {
      ...colors,
      accent: legacyTheme.main || '#FF6B00',
      accentForeground: isDark ? '#FF9E5E' : '#D84315',
      accentSubtle: isDark ? 'rgba(255, 107, 0, 0.16)' : '#FFF3E0',
      focus: legacyTheme.main || '#FF6B00'
    },
    spacing,
    radii,
    sizes,
    typeScale
  }
}
