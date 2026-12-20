import React from 'react'
import { StyleSheet, Text, TouchableOpacity } from 'react-native'
import useMultivendorTheme from '../useMultivendorTheme'

const SectionAction = ({ label, onPress, style, labelStyle }) => {
  const { legacyTheme } = useMultivendorTheme()
  const themedStyles = styles(legacyTheme)

  return (
    <TouchableOpacity
      accessibilityRole='button'
      disabled={!onPress}
      onPress={onPress}
      style={[themedStyles.seeAllButton, style]}
    >
      <Text style={[themedStyles.seeAllText, labelStyle]}>
        {label}
      </Text>
    </TouchableOpacity>
  )
}

const styles = (currentTheme) => StyleSheet.create({
  seeAllButton: {
    backgroundColor: currentTheme.singleVendorBrandSubtle,
    borderWidth: 1,
    borderColor: currentTheme.colorBorder,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 8
  },
  seeAllText: {
    fontSize: 14,
    color: currentTheme.singleVendorBrandForeground,
    fontWeight: '500'
  }
})

export default SectionAction
