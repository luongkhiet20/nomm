import React, { useContext } from 'react'
import { Linking, SafeAreaView, ScrollView, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'

import ThemeContext from '../../../ui/ThemeContext/ThemeContext'
import { theme } from '../../../utils/themeColors'
import {
  SecuritySettingsHeader,
  SettingsMenuItem
} from '../../components/SecuritySettings'
import {
  APP_LANGUAGES,
  DEFAULT_LANGUAGE,
  getLanguageOption
} from '../../../../i18next'

import styles from './styles'

const LANGUAGES = APP_LANGUAGES.map((lang) => ({
  code: lang.code,
  name: lang.value,
  subtitle: lang.subtitle
}))

const SecuritySettings = () => {
  const navigation = useNavigation()
  const { t, i18n } = useTranslation()
  const themeContext = useContext(ThemeContext)
  const currentTheme = {
    isRTL: i18n.dir() === 'rtl',
    ...theme[themeContext.ThemeValue]
  }

  const getCurrentLanguageName = () => {
    const lang = LANGUAGES.find((l) => l.code === i18n.language)
    return lang?.name || getLanguageOption(DEFAULT_LANGUAGE).value
  }

  const menuItems = [
    {
      id: 'password',
      title: t('Password'),
      // subtitle: t('lastUpdated2MonthsAgo'),
      onPress: () => navigation.navigate('ChangePassword')
    },
    {
      id: 'language',
      title: t('Language'),
      subtitle: getCurrentLanguageName(),
      onPress: () => navigation.navigate('LanguageSelection')
    },
    {
      id: 'terms',
      title: t('temrConditions'),
      onPress: () => Linking.openURL('https://multivendor.enatega.com/terms')
    },
    {
      id: 'privacy',
      title: t('privacyPolicy'),
      onPress: () => Linking.openURL('https://multivendor.enatega.com/privacy')
    }
  ]

  return (
    <SafeAreaView style={styles(currentTheme).container}>
      <SecuritySettingsHeader
        currentTheme={currentTheme}
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        style={styles(currentTheme).scrollView}
        contentContainerStyle={styles(currentTheme).scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles(currentTheme).menuContainer}>
          {menuItems.map((item, index) => (
            <View key={item.id}>
              <SettingsMenuItem
                title={item.title}
                subtitle={item.subtitle}
                onPress={item.onPress}
                currentTheme={currentTheme}
              />
              {index < menuItems.length - 1 && (
                <View style={styles(currentTheme).separator} />
              )}
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

export default SecuritySettings
