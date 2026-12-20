import { useContext, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import ThemeContext from '../../../ui/ThemeContext/ThemeContext'
import { theme } from '../../../utils/themeColors'

// Checkout-only colour roles. The legacy theme has a few dark-mode values that
// read badly here (gray100 is black, gray200 stays light), so every checkout
// surface pulls its colours from these explicit light/dark roles instead.
const lightPalette = {
  canvas: '#FFF8F1',
  surface: '#FFFFFF',
  surfaceMuted: '#FFF3E0',
  track: '#F5E6D8',
  textPrimary: '#1A1A1A',
  textSecondary: '#6B7280',
  textMuted: '#6B7280',
  border: '#F0E0D2',
  borderStrong: '#E4CCB6',
  iconBackground: '#FFF3E0',
  switchOff: '#D1D5DB',
  disabledBackground: '#D1D5DB',
  disabledText: '#6B7280',
  danger: '#DC2626',
  dangerSubtle: 'rgba(220, 38, 38, 0.08)',
  dangerBorder: 'rgba(220, 38, 38, 0.20)',
  success: '#16A34A',
  warning: '#D84315',
  warningSubtle: '#FFF3E0',
  overlay: 'rgba(9, 9, 11, 0.48)',
  shadowOpacity: 0.06
}

const darkPalette = {
  canvas: '#000000',
  surface: '#141416',
  surfaceMuted: '#1F1F23',
  track: '#1C1C1F',
  textPrimary: '#FAFAFA',
  textSecondary: '#D4D4D8',
  textMuted: '#A1A1AA',
  border: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.16)',
  iconBackground: '#232327',
  switchOff: '#3F3F46',
  disabledBackground: '#27272A',
  disabledText: '#71717A',
  danger: '#DC2626',
  dangerSubtle: 'rgba(220, 38, 38, 0.14)',
  dangerBorder: 'rgba(220, 38, 38, 0.28)',
  success: '#16A34A',
  warning: '#FBBF24',
  warningSubtle: 'rgba(251, 191, 36, 0.12)',
  overlay: 'rgba(0, 0, 0, 0.72)',
  shadowOpacity: 0
}

const useCheckoutPalette = () => {
  const { i18n } = useTranslation()
  const themeContext = useContext(ThemeContext)
  const themeName = themeContext.ThemeValue
  const isDark = themeName === 'Dark'
  const isRTL = i18n.dir() === 'rtl'

  const palette = useMemo(() => {
    const legacy = theme[themeName] || {}
    const base = isDark ? darkPalette : lightPalette
    const brand = legacy.singleVendorBrand || '#FF6B00'
    return {
      ...base,
      brand,
      onBrand: legacy.singleVendorOnBrand || '#FFFFFF',
      brandText: legacy.singleVendorBrandForeground || (isDark ? '#FF9E5E' : '#D84315'),
      brandSubtle: isDark ? 'rgba(255, 107, 0, 0.14)' : '#FFF3E0',
      brandBorder: isDark ? 'rgba(255, 107, 0, 0.55)' : brand
    }
  }, [themeName, isDark])

  return { palette, isDark, isRTL }
}

export default useCheckoutPalette
