import React, { useContext, useState } from 'react'
import { SafeAreaView, ScrollView, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'

import ThemeContext from '../../../ui/ThemeContext/ThemeContext'
import { theme } from '../../../utils/themeColors'
import {
  LanguageHeader,
  LanguageItem
} from '../../components/LanguageSelection'
import {
  APP_LANGUAGES,
  DEFAULT_LANGUAGE,
  getLanguageOption,
  setAppLanguage
} from '../../../../i18next'

import styles from './styles'

const LANGUAGES = APP_LANGUAGES.map((lang) => ({
  code: lang.code,
  name: lang.value,
  subtitle: lang.subtitle
}))

const LanguageSelection = () => {
  const navigation = useNavigation()
  const { i18n } = useTranslation()
  const themeContext = useContext(ThemeContext)
  const currentTheme = {
    isRTL: i18n.dir() === 'rtl',
    ...theme[themeContext.ThemeValue]
  }

  const [selectedLanguage, setSelectedLanguage] = useState(
    getLanguageOption(i18n.language || DEFAULT_LANGUAGE).code
  )

  const handleLanguageSelect = async(languageCode) => {
    const normalized = getLanguageOption(languageCode).code
    setSelectedLanguage(normalized)
    await setAppLanguage(normalized)
  }

  const getCurrentLanguageName = () => {
    const lang = LANGUAGES.find((l) => l.code === selectedLanguage)
    return lang?.name || getLanguageOption(DEFAULT_LANGUAGE).value
  }

  return (
    <SafeAreaView style={styles(currentTheme).container}>
      <LanguageHeader
        currentTheme={currentTheme}
        onBack={() => navigation.goBack()}
        currentLanguage={getCurrentLanguageName()}
      />

      <ScrollView
        style={styles(currentTheme).scrollView}
        contentContainerStyle={styles(currentTheme).scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles(currentTheme).listContainer}>
          {LANGUAGES.map((language) => (
            <LanguageItem
              key={language.code}
              name={language.name}
              subtitle={language.subtitle}
              isSelected={selectedLanguage === language.code}
              onPress={() => handleLanguageSelect(language.code, language.name)}
              currentTheme={currentTheme}
            />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

export default LanguageSelection
