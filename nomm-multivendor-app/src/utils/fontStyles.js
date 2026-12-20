import i18next from '../../i18next'

export const DEFAULT_FONT_STYLES = {
  MuseoSans300: 'MuseoSans300',
  MuseoSans500: 'MuseoSans500',
  MuseoSans700: 'MuseoSans700'
}

export const VIETNAMESE_FONT_STYLES = {
  MuseoSans300: 'InterRegular',
  MuseoSans500: 'InterMedium',
  MuseoSans700: 'InterBold'
}

export const isVietnameseLanguage = (language = i18next.language) =>
  typeof language === 'string' && language.toLowerCase().startsWith('vi')

export const getFontStyles = (language = i18next.language) =>
  isVietnameseLanguage(language) ? VIETNAMESE_FONT_STYLES : DEFAULT_FONT_STYLES

export const fontStyles = {
  InterRegular: 'InterRegular',
  InterMedium: 'InterMedium',
  InterBold: 'InterBold',
  get MuseoSans300() {
    return getFontStyles().MuseoSans300
  },
  get MuseoSans500() {
    return getFontStyles().MuseoSans500
  },
  get MuseoSans700() {
    return getFontStyles().MuseoSans700
  }
}
