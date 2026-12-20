import { View, StyleSheet } from 'react-native'
import React from 'react'
import { useTranslation } from 'react-i18next'
import SectionHeader from './SectionHeader'
import { alignment } from '../../utils/alignment'
import SectionErrorCard from './SectionErrorCard'

const SectionListError = ({
  title = 'Limited time deals',
  errorMessage,
  onRetry = null
}) => {
  const { t } = useTranslation()
  return (
    <View style={styles.container}>
      <SectionHeader title={title} showSeeAll={false} />
      <SectionErrorCard message={errorMessage || t('defaultLoadDataError')} onRetry={onRetry} />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    ...alignment.MTlarge,
    ...alignment.MBsmall
  }
})

export default SectionListError
