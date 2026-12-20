import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import TextDefault from '../../../components/Text/TextDefault/TextDefault'
import { scale } from '../../../utils/scaling'
import useMultivendorTheme from '../useMultivendorTheme'

const SectionHeader = ({ title, action, description, icon, style, titleStyle }) => {
  const { legacyTheme, tokens } = useMultivendorTheme()
  const themedStyles = styles(legacyTheme, tokens)

  return (
    <View style={[themedStyles.container, style]}>
      <View style={themedStyles.row}>
        {icon}
        <Text style={[themedStyles.title, titleStyle]}>
          {title}
        </Text>
        {action}
      </View>
      {!!description && (
        <TextDefault textColor={tokens.colors.textMuted} style={themedStyles.description}>
          {description}
        </TextDefault>
      )}
    </View>
  )
}

const styles = (currentTheme, tokens) => StyleSheet.create({
  container: {
    paddingHorizontal: scale(12),
    marginBottom: 15
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.spacing.md
  },
  title: {
    flex: 1,
    fontSize: 18,
    fontWeight: 'bold',
    color: currentTheme.fontMainColor
  },
  description: {
    marginTop: tokens.spacing.xs,
    ...tokens.typeScale.body
  }
})

export default SectionHeader
