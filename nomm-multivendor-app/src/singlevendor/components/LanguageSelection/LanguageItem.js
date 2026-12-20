import React from 'react'
import { TouchableOpacity, View, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import TextDefault from '../../../components/Text/TextDefault/TextDefault'
import { scale, verticalScale } from '../../../utils/scaling'

const LanguageItem = ({ name, subtitle, isSelected, onPress, currentTheme }) => {
  return (
    <TouchableOpacity
      style={styles(currentTheme).container}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles(currentTheme).textContainer}>
        <TextDefault
          textColor={isSelected ? currentTheme.main : currentTheme.fontMainColor}
          style={styles(currentTheme).name}
          bolder
        >
          {name}
        </TextDefault>
        <TextDefault
          textColor={currentTheme.fontSecondColor}
          style={styles(currentTheme).subtitle}
          bold
        >
          {subtitle}
        </TextDefault>
      </View>
      {isSelected && (
        <Ionicons
          name='checkmark-circle'
          size={scale(22)}
          color={currentTheme.main}
        />
      )}
    </TouchableOpacity>
  )
}

const styles = (props = null) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: verticalScale(10),
      borderBottomWidth: 0
    },
    textContainer: {
      flex: 1
    },
    name: {
      fontSize: scale(16),
      marginBottom: verticalScale(2)
    },
    subtitle: {
      fontSize: scale(13)
    }
  })

export default LanguageItem
