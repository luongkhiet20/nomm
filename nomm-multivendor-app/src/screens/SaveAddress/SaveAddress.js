import React, { useContext, useLayoutEffect, useRef, useState } from 'react'
import {
  View,
  TouchableOpacity,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
  StatusBar,
  TextInput
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import styles from './styles'
import { scale } from '../../utils/scaling'
import ThemeContext from '../../ui/ThemeContext/ThemeContext'
import { theme } from '../../utils/themeColors'
import TextDefault from '../../components/Text/TextDefault/TextDefault'
import { LocationContext } from '../../context/Location'
import { MaterialIcons } from '@expo/vector-icons'
import { HeaderBackButton } from '@react-navigation/elements'
import navigationService from '../../routes/navigationService'
import { useTranslation } from 'react-i18next'
import CustomOtherIcon from '../../assets/SVG/imageComponents/CustomOtherIcon'
import CustomHomeIcon from '../../assets/SVG/imageComponents/CustomHomeIcon'
import CustomWorkIcon from '../../assets/SVG/imageComponents/CustomWorkIcon'
import {
  useFocusEffect,
  useNavigation
} from '@react-navigation/native'
import { createAddress, editAddress } from '../../apollo/mutations'
import gql from 'graphql-tag'
import { useMutation } from '@apollo/client'
import { FlashMessage } from '../../ui/FlashMessage/FlashMessage'
import Spinner from '../../components/Spinner/Spinner'
import CustomApartmentIcon from '../../assets/SVG/imageComponents/CustomApartmentIcon'
import UserContext from '../../context/User'

const CREATE_ADDRESS = gql`
  ${createAddress}
`
const EDIT_ADDRESS = gql`
  ${editAddress}
`

const VALID_LABELS = ['Apartment', 'House', 'Office', 'Other']

function SaveAddress(props) {
  const navigation = useNavigation()
  const { t, i18n } = useTranslation()
  const locationData = props?.route?.params?.locationData || {}
  const { setLocation } = useContext(LocationContext)
  const { refetchProfile } = useContext(UserContext)
  const themeContext = useContext(ThemeContext)
  const currentTheme = { isRTL: i18n.dir() === 'rtl', ...theme[themeContext.ThemeValue] }
  const initialLabel = VALID_LABELS.includes(locationData?.label) ? locationData.label : ''
  const [selectedLabel, setSelectedLabel] = useState(initialLabel)
  const [deliveryAddress, setDeliveryAddress] = useState(locationData?.deliveryAddress || '')
  const [details, setDetails] = useState(locationData?.details || '')
  const [formError, setFormError] = useState('')
  const isSubmittingRef = useRef(false)
  const inset = useSafeAreaInsets()

  const [mutate, { loading }] = useMutation(locationData?.id ? EDIT_ADDRESS : CREATE_ADDRESS, {
    onCompleted,
    onError
  })

  function onCompleted({ createAddress: createdUser, editAddress: editedUser }) {
    isSubmittingRef.current = false
    setFormError('')
    FlashMessage({
      message: t('addressUpdated')
    })

    const addresses = (createdUser || editedUser)?.addresses || []
    const savedAddress =
      (locationData?.id ? addresses.find((a) => a._id === locationData.id) : null) ||
      addresses.find((a) => a.selected) ||
      addresses[addresses.length - 1]

    const savedCoords = savedAddress?.location?.coordinates
    const nextLat = Number(savedCoords?.[1] ?? locationData.latitude ?? 0)
    const nextLng = Number(savedCoords?.[0] ?? locationData.longitude ?? 0)

    setLocation({
      _id: savedAddress?._id,
      label: savedAddress?.label || selectedLabel,
      deliveryAddress: savedAddress?.deliveryAddress || deliveryAddress.trim(),
      details: savedAddress?.details ?? details.trim(),
      latitude: Number.isFinite(nextLat) ? nextLat : 0,
      longitude: Number.isFinite(nextLng) ? nextLng : 0,
      city: locationData.city || ''
    })

    if (typeof refetchProfile === 'function') {
      Promise.resolve(refetchProfile()).catch(() => {})
    }

    if (locationData?.prevScreen) {
      navigation.navigate(locationData.prevScreen)
    } else {
      navigation.navigate('Main')
    }
  }

  function onError(error) {
    isSubmittingRef.current = false
    const code = error?.graphQLErrors?.[0]?.extensions?.code
    const isNetworkError = Boolean(error?.networkError)
    let message = error?.graphQLErrors?.[0]?.message || error?.message || t('errorOccured')

    if (code === 'TOKEN_EXPIRED' || code === 'UNAUTHENTICATED' || code === 'INVALID_TOKEN') {
      message = t('sessionExpired') || 'Session expired. Please sign in again.'
    } else if (isNetworkError) {
      message = t('noInternet') || 'Network error. Please check your connection and try again.'
    }

    setFormError(message)
    FlashMessage({
      message: `${t('errorOccured')} ${message}`
    })
  }

  useFocusEffect(() => {
    if (Platform.OS === 'android') {
      StatusBar.setBackgroundColor(currentTheme.menuBar)
    }
    StatusBar.setBarStyle(
      themeContext.ThemeValue === 'Dark' ? 'light-content' : 'dark-content'
    )
  })

  useLayoutEffect(() => {
    props?.navigation.setOptions({
      headerRight: null,
      title: t('saveAddress'),
      headerTitleStyle: {
        color: currentTheme.newFontcolor,
        fontWeight: 'bold'
      },
      headerTitleContainerStyle: {
        marginTop: '2%',
        paddingLeft: scale(25),
        paddingRight: scale(25),
        height: '75%',
        marginLeft: 0
      },
      headerStyle: {
        backgroundColor: currentTheme.newheaderBG,
        elevation: 0
      },
      headerTitleAlign: 'center',
      headerLeft: () => (
        <HeaderBackButton
          truncatedLabel=''
          backImage={() => (
            <View>
              <MaterialIcons name='arrow-back' size={30} color={currentTheme.newIconColor} />
            </View>
          )}
          onPress={() => {
            navigationService.goBack()
          }}
        />
      )
    })
  }, [props?.navigation, currentTheme, t])

  const onSelectLocation = () => {
    if (loading || isSubmittingRef.current) return

    const trimmedAddress = String(deliveryAddress || '').trim()
    if (!trimmedAddress) {
      setFormError(t('DeliveryAddressIsRequired'))
      return
    }

    if (!selectedLabel) {
      setFormError(t('alertLocation'))
      return
    }

    const lat = Number(locationData?.latitude)
    const lng = Number(locationData?.longitude)
    const hasValidCoords =
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      Math.abs(lat) <= 90 &&
      Math.abs(lng) <= 180

    setFormError('')
    isSubmittingRef.current = true

    const addressInput = {
      longitude: `${hasValidCoords ? lng : 0}`,
      latitude: `${hasValidCoords ? lat : 0}`,
      deliveryAddress: trimmedAddress,
      details: String(details || '').trim(),
      label: selectedLabel
    }
    if (locationData?.id) {
      addressInput._id = locationData.id
    }

    mutate({ variables: { addressInput } })
  }

  const handleLabelSelection = (label) => {
    setSelectedLabel(label)
    if (formError) setFormError('')
  }

  return (
    <>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'android' ? 80 : 0}
        style={styles(currentTheme).flex}
      >
        <View style={styles(currentTheme).flex}>
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ flexGrow: 1, paddingBottom: scale(20) }}
            keyboardShouldPersistTaps='handled'
            showsVerticalScrollIndicator={false}
          >
            <View style={styles(currentTheme).subContainer}>
              <View style={styles().upperContainer}>
                <View style={styles(currentTheme).addressContainer}>
                  <View style={styles(currentTheme).addressTag}>
                    <TextDefault
                      H4
                      bolder
                      textColor={currentTheme.newFontcolor}
                      isRTL
                    >
                      {t('address')}
                    </TextDefault>
                  </View>
                  <View style={styles().address}>
                    {locationData?.city
                      ? (
                        <View style={styles().addressTag}>
                          <TextDefault
                            H5
                            bold
                            textColor={currentTheme.newFontcolor}
                            isRTL
                          >
                            {locationData.city}
                          </TextDefault>
                        </View>
                        )
                      : null}
                    <View style={styles().addressDetails}>
                      <TextInput
                        value={deliveryAddress}
                        onChangeText={(text) => {
                          setDeliveryAddress(text)
                          if (formError) setFormError('')
                        }}
                        placeholder={t('deliveryAddress') || t('address')}
                        placeholderTextColor={currentTheme.gray600}
                        multiline
                        maxLength={500}
                        style={{
                          borderWidth: 1,
                          borderColor: currentTheme.customBorder || '#D1D5DB',
                          borderRadius: scale(8),
                          paddingHorizontal: scale(12),
                          paddingVertical: scale(10),
                          color: currentTheme.newFontcolor,
                          backgroundColor: currentTheme.cardBackground,
                          fontSize: scale(14)
                        }}
                      />
                    </View>
                  </View>
                  <View style={styles().address}>
                    <View style={styles().addressTag}>
                      <TextDefault
                        H5
                        bold
                        textColor={currentTheme.newFontcolor}
                        isRTL
                      >
                        {t('deliveryDetails')}
                      </TextDefault>
                    </View>
                    <View style={styles().addressDetails}>
                      <TextInput
                        value={details}
                        onChangeText={setDetails}
                        placeholder={t('aptFloor')}
                        placeholderTextColor={currentTheme.gray600}
                        maxLength={300}
                        style={{
                          borderWidth: 1,
                          borderColor: currentTheme.customBorder || '#D1D5DB',
                          borderRadius: scale(8),
                          paddingHorizontal: scale(12),
                          paddingVertical: scale(10),
                          color: currentTheme.newFontcolor,
                          backgroundColor: currentTheme.cardBackground,
                          fontSize: scale(14)
                        }}
                      />
                    </View>
                  </View>
                  <View style={styles().address}>
                    <View style={styles().addressTag}>
                      <TextDefault
                        H5
                        bold
                        textColor={currentTheme.newFontcolor}
                        isRTL
                      >
                        {t('locationType')}
                      </TextDefault>
                    </View>
                    <View style={styles().addressDetails}>
                      <TextDefault bold textColor={currentTheme.gray600} isRTL>
                        {t('locationTypeDetails')}
                      </TextDefault>
                    </View>
                  </View>
                  <View style={styles(currentTheme).locationContainer}>
                    <View style={styles(currentTheme).locationRow}>
                      <View style={styles().locationIcon}>
                        <TouchableOpacity
                          style={styles().locationIconStyles}
                          onPress={() => handleLabelSelection('Apartment')}
                        >
                          <CustomApartmentIcon
                            iconColor={
                              selectedLabel === 'Apartment'
                                ? currentTheme.newheaderColor
                                : currentTheme.darkBgFont
                            }
                          />
                        </TouchableOpacity>
                      </View>
                      <View style={styles().locationTypes}>
                        <TouchableOpacity
                          style={styles().locationStyles}
                          onPress={() => handleLabelSelection('Apartment')}
                        >
                          <TextDefault
                            H5
                            bolder
                            textColor={
                              selectedLabel === 'Apartment'
                                ? currentTheme.newheaderColor
                                : currentTheme.darkBgFont
                            }
                            isRTL
                          >
                            {t('Apartment')}
                          </TextDefault>
                        </TouchableOpacity>
                      </View>
                    </View>
                    <View style={styles(currentTheme).locationRow}>
                      <View style={styles().locationIcon}>
                        <TouchableOpacity
                          style={styles().locationIconStyles}
                          onPress={() => handleLabelSelection('House')}
                        >
                          <CustomHomeIcon
                            iconColor={
                              selectedLabel === 'House'
                                ? currentTheme.newheaderColor
                                : currentTheme.darkBgFont
                            }
                          />
                        </TouchableOpacity>
                      </View>
                      <View style={styles().locationTypes}>
                        <TouchableOpacity
                          style={styles().locationStyles}
                          onPress={() => handleLabelSelection('House')}
                        >
                          <TextDefault
                            H5
                            bolder
                            textColor={
                              selectedLabel === 'House'
                                ? currentTheme.newheaderColor
                                : currentTheme.darkBgFont
                            }
                            isRTL
                          >
                            {t('House')}
                          </TextDefault>
                        </TouchableOpacity>
                      </View>
                    </View>
                    <View style={styles(currentTheme).locationRow}>
                      <View style={styles().locationIcon}>
                        <TouchableOpacity
                          style={styles().locationIconStyles}
                          onPress={() => handleLabelSelection('Office')}
                        >
                          <CustomWorkIcon
                            iconColor={
                              selectedLabel === 'Office'
                                ? currentTheme.newheaderColor
                                : currentTheme.darkBgFont
                            }
                          />
                        </TouchableOpacity>
                      </View>
                      <View style={styles().locationTypes}>
                        <TouchableOpacity
                          style={styles().locationStyles}
                          onPress={() => handleLabelSelection('Office')}
                        >
                          <TextDefault
                            H5
                            bolder
                            textColor={
                              selectedLabel === 'Office'
                                ? currentTheme.newheaderColor
                                : currentTheme.darkBgFont
                            }
                            isRTL
                          >
                            {t('Office')}
                          </TextDefault>
                        </TouchableOpacity>
                      </View>
                    </View>
                    <View style={styles(currentTheme).lastLocationRow}>
                      <View style={styles().locationIcon}>
                        <TouchableOpacity
                          style={styles().locationIconStyles}
                          onPress={() => handleLabelSelection('Other')}
                        >
                          <CustomOtherIcon
                            iconColor={
                              selectedLabel === 'Other'
                                ? currentTheme.newheaderColor
                                : currentTheme.darkBgFont
                            }
                          />
                        </TouchableOpacity>
                      </View>
                      <View style={styles().locationTypes}>
                        <TouchableOpacity
                          style={styles().locationStyles}
                          onPress={() => handleLabelSelection('Other')}
                        >
                          <TextDefault
                            H5
                            bolder
                            textColor={
                              selectedLabel === 'Other'
                                ? currentTheme.newheaderColor
                                : currentTheme.darkBgFont
                            }
                            isRTL
                          >
                            {t('Other')}
                          </TextDefault>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                </View>
              </View>
            </View>
            <View>
              {formError
                ? (
                  <TextDefault
                    center
                    bold
                    textColor={currentTheme.textErrorColor || '#EF4444'}
                    style={{ marginHorizontal: scale(20), marginTop: scale(10) }}
                  >
                    {formError}
                  </TextDefault>
                  )
                : null}
              <TouchableOpacity
                disabled={loading}
                onPress={onSelectLocation}
                activeOpacity={0.5}
                style={[
                  styles(currentTheme).saveBtnContainer,
                  loading ? { opacity: 0.7 } : null
                ]}
              >
                {!loading && (
                  <TextDefault textColor={currentTheme.black} H5 bold>
                    {t('saveAddress')}
                  </TextDefault>
                )}
                {loading && <Spinner backColor={'transparent'} />}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
      <View
        style={{
          paddingBottom: inset.bottom,
          backgroundColor: currentTheme.themeBackground
        }}
      />
    </>
  )
}

export default SaveAddress
