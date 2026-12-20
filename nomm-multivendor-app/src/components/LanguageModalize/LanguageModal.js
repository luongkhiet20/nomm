import React, { useState, useEffect } from 'react'
import { View, Modal, TouchableOpacity, Pressable, ScrollView, Dimensions } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useTranslation } from 'react-i18next'
import { Feather } from '@expo/vector-icons'

import styles from './styles'
import TextDefault from '../Text/TextDefault/TextDefault'
import { alignment } from '../../utils/alignment'
import RadioButton from '../../ui/FdRadioBtn/RadioBtn'
import Spinner from '../Spinner/Spinner'
import {
  APP_LANGUAGES,
  DEFAULT_LANGUAGE,
  LANGUAGE_STORAGE_KEY,
  getLanguageOption,
  setAppLanguage
} from '../../../i18next'

export const languageTypes = APP_LANGUAGES

const LanguageModal = ({
  modalVisible,
  setModalVisible,
  currentTheme,
  showCrossButton,
  dontClose,
  setselectedLanguage
}) => {
  const { t, i18n } = useTranslation()
  const [activeRadio, activeRadioSetter] = useState(0)
  const [loadinglang, setLoadingLang] = useState(false)

  useEffect(() => {
    if (modalVisible) {
      determineInitialLanguage()
    }
  }, [modalVisible])

  async function determineInitialLanguage() {
    try {
      const storedLanguageCode = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY)
      const selectedLanguage = getLanguageOption(
        storedLanguageCode || i18n.language || DEFAULT_LANGUAGE
      )

      activeRadioSetter(selectedLanguage.index)
    } catch (error) {
      console.error('Error determining initial language:', error)
    }
  }

  async function onSelectedLanguage() {
    try {
      setLoadingLang(true)
      const selectedLanguage = languageTypes[activeRadio] || languageTypes[0]
      await setAppLanguage(selectedLanguage.code)
      setselectedLanguage?.(selectedLanguage.value)
    } catch (error) {
      console.error('Error during language selection:', error)
    } finally {
      setLoadingLang(false)
      setModalVisible(false)
    }
  }

  const handleClose = () => {
    if (!dontClose) {
      setModalVisible(false)
    }
  }

  return (
    <Modal animationType='slide' transparent={true} visible={modalVisible} onRequestClose={handleClose}>
      <View style={styles().layout}>
        <Pressable style={styles().backdrop} onPress={handleClose} />
        <View style={styles(currentTheme).modalContainer}>
          <View style={styles(currentTheme).flexRow}>
            <TextDefault textColor={currentTheme.fontMainColor} bolder H3 style={alignment.MBsmall}>
              {t('selectLanguage')}
            </TextDefault>
            {showCrossButton && <Feather name='x-circle' size={24} color={currentTheme.newFontcolor} onPress={handleClose} />}
          </View>

          <View style={styles(currentTheme).flexRow}>
            <TextDefault textColor={currentTheme.fontMainColor} style={alignment.MBsmall}>
              {t('description0')}
            </TextDefault>
          </View>

          <ScrollView
            style={{
              flex: 1,
              maxHeight: Dimensions.get('window').height * 0.5 // Limit height to 50% of screen
            }}
            contentContainerStyle={{
              flexGrow: 1,
              paddingVertical: 10
            }}
            showsVerticalScrollIndicator={false} // hide scroll indicator
            keyboardShouldPersistTaps='handled' // Allows tapping items while keyboard is open
          >
            {languageTypes.map((item, index) => (
              <TouchableOpacity activeOpacity={0.7} key={index} onPress={() => activeRadioSetter(item.index)} style={[styles(currentTheme).radioContainer]}>
                <RadioButton animation={'bounceIn'} size={13} outerColor={currentTheme.iconColorDark} innerColor={currentTheme.main} isSelected={activeRadio === item.index} onPress={() => activeRadioSetter(item.index)} />
                <TextDefault numberOfLines={1} textColor={currentTheme.fontMainColor} bold>
                  {item.value}
                </TextDefault>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <TouchableOpacity activeOpacity={0.7} style={styles(currentTheme).emptyButton} onPress={onSelectedLanguage}>
            <TextDefault textColor={currentTheme.fontMainColor} center H5>
              {loadinglang ? <Spinner size={'small'} backColor={'transparent'} spinnerColor={currentTheme.iconColorDark} /> : t('continueBtn')}
            </TextDefault>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  )
}

export default LanguageModal
