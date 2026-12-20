import React, { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@apollo/client'
import gql from 'graphql-tag'

import { getConfiguration } from '../apollo/queries'
import { useAppMode } from '../mode/AppModeContext'
import { APP_MODES } from '../mode/constants'

const CONFIGURATION_FALLBACK_TIMEOUT_MS = 4000

const GETCONFIGURATION = gql`
  ${getConfiguration}
`

const GET_SINGLE_VENDOR_CONFIGURATION = gql`
  query SingleVendorConfiguration {
    configuration: publicConfiguration {
      _id
      currency
      currencySymbol
      deliveryRate
      twilioEnabled
      appAmplitudeApiKey
      customerAppSentryUrl
      termsAndConditions
      privacyPolicy
      skipMobileVerification
      skipEmailVerification
      costType
      publishableKey
    }
  }
`

// Module-level constant so the fallback keeps a stable reference across renders
// instead of being recreated on every render (PERF-002).
const FALLBACK_CONFIGURATION = {
  currency: '',
  currencySymbol: '',
  deliveryRate: 10,
  costType: 'perKM',
  enableCustomerDemoMode: false,
  customerDemoZoneId: null,
  isConfigurationLoaded: true
}

const ConfigurationContext = React.createContext({})

export const ConfigurationProvider = props => {
  const { mode } = useAppMode()
  const [timedOut, setTimedOut] = useState(false)
  const query = mode === APP_MODES.SINGLE
    ? GET_SINGLE_VENDOR_CONFIGURATION
    : GETCONFIGURATION
  const { loading, data, error } = useQuery(query)

  // Never let an unreachable backend block the startup splash/spinner forever.
  // If configuration hasn't resolved within CONFIGURATION_FALLBACK_TIMEOUT_MS,
  // unblock the UI with FALLBACK_CONFIGURATION while the query can still finish.
  useEffect(() => {
    if (!loading || data?.configuration || error) {
      setTimedOut(false)
      return undefined
    }
    const timer = setTimeout(() => {
      setTimedOut(true)
    }, CONFIGURATION_FALLBACK_TIMEOUT_MS)
    return () => clearTimeout(timer)
  }, [loading, data?.configuration, error, mode])

  const configuration = useMemo(
    () =>
      loading && !timedOut
        ? {
            ...FALLBACK_CONFIGURATION,
            isConfigurationLoaded: false
          }
        : error || !data?.configuration
          ? { ...FALLBACK_CONFIGURATION, appMode: mode }
          : {
              ...data.configuration,
              isConfigurationLoaded: true,
              appMode: mode
            },
    [loading, timedOut, error, data?.configuration, mode]
  )

  return (
    <ConfigurationContext.Provider value={configuration}>
      {props?.children}
    </ConfigurationContext.Provider>
  )
}
export const ConfigurationConsumer = ConfigurationContext.Consumer
export default ConfigurationContext
