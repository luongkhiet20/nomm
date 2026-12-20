import { useContext, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import ThemeContext from '../../../ui/ThemeContext/ThemeContext'
import { theme } from '../../../utils/themeColors'
import { resolveMultivendorTokens } from '../../../ui/designSystem/tokens'

// Checkout colour roles derived from the unified Nomm design tokens so
// single-vendor checkout stays aligned with the shared Light/Dark system.
const buildCheckoutPalette = (themeName, legacy) => {
  const { isDark, colors } = resolveMultivendorTokens(themeName, legacy)
  const brand = legacy.singleVendorBrand || colors.accent

  if (isDark) {
    return {
      canvas: colors.canvas,
      surface: colors.surface,
      surfaceMuted: colors.surfaceSubtle,
      track: colors.surfaceElevated,
      textPrimary: colors.textPrimary,
      textSecondary: colors.textSecondary,
      textMuted: colors.textMuted,
      border: colors.borderSubtle,
      borderStrong: colors.borderStandard,
      iconBackground: colors.surfaceElevated,
      switchOff: '#3F3F46',
      disabledBackground: '#3F3F46',
      disabledText: '#71717A',
      danger: colors.danger,
      dangerSubtle: 'rgba(220, 38, 38, 0.14)',
      dangerBorder: 'rgba(220, 38, 38, 0.28)',
      success: colors.success,
      warning: colors.warning,
      warningSubtle: 'rgba(251, 191, 36, 0.12)',
      overlay: colors.overlay,
      shadowOpacity: 0,
      brand,
      onBrand: legacy.singleVendorOnBrand || colors.textOnAccent,
      brandText: legacy.singleVendorBrandForeground || colors.accentForeground,
      brandSubtle: colors.accentSubtle,
      brandBorder: 'rgba(255, 107, 0, 0.55)'
    }
  }

  return {
    canvas: colors.canvas,
    surface: colors.surface,
    surfaceMuted: colors.surfaceSubtle,
    track: colors.skeleton,
    textPrimary: colors.textPrimary,
    textSecondary: colors.textSecondary,
    textMuted: colors.textMuted,
    border: colors.borderStandard,
    borderStrong: '#E4CCB6',
    iconBackground: colors.surfaceSubtle,
    switchOff: '#D1D5DB',
    disabledBackground: '#D1D5DB',
    disabledText: '#6B7280',
    danger: colors.danger,
    dangerSubtle: 'rgba(220, 38, 38, 0.08)',
    dangerBorder: 'rgba(220, 38, 38, 0.20)',
    success: colors.success,
    warning: colors.warning,
    warningSubtle: 'rgba(245, 158, 11, 0.12)',
    overlay: colors.overlay,
    shadowOpacity: 0.06,
    brand,
    onBrand: legacy.singleVendorOnBrand || colors.textOnAccent,
    brandText: legacy.singleVendorBrandForeground || colors.accentForeground,
    brandSubtle: colors.accentSubtle,
    brandBorder: brand
  }
}

const useCheckoutPalette = () => {
  const { i18n } = useTranslation()
  const themeContext = useContext(ThemeContext)
  const themeName = themeContext.ThemeValue
  const isDark = themeName === 'Dark'
  const isRTL = i18n.dir() === 'rtl'

  const palette = useMemo(() => {
    const legacy = theme[themeName] || {}
    return buildCheckoutPalette(themeName, legacy)
  }, [themeName])

  return { palette, isDark, isRTL }
}

export default useCheckoutPalette
