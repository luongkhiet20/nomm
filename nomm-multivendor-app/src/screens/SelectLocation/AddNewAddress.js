import React, {
  useState,
  useContext,
  useCallback,
  useLayoutEffect,
  useRef,
  useEffect
} from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  KeyboardAvoidingView,
  ScrollView,
  Platform
} from 'react-native'
import { LocationContext } from '../../context/Location'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { theme } from '../../utils/themeColors'
import TextDefault from '../../components/Text/TextDefault/TextDefault'
import styles from './styles'
import ThemeContext from '../../ui/ThemeContext/ThemeContext'
import { customMapStyle } from '../../utils/customMapStyles'
import darkMapStyle from '../../utils/DarkMapStyles'
import { useTranslation } from 'react-i18next'
import SearchModal from '../../components/Address/SearchModal'
import { Feather, Ionicons } from '@expo/vector-icons'
import ModalDropdown from '../../components/Picker/ModalDropdown'
import { useNavigation } from '@react-navigation/native'
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps'
import screenOptions from './screenOptions'
import { useLocation } from '../../ui/hooks'
import UserContext from '../../context/User'
import useGeocoding from '../../ui/hooks/useGeocoding'
import { FlashMessage } from '../../ui/FlashMessage/FlashMessage'
import blackmarker from '../../assets/images/user.png'

// Default location if current location can't be retrieved (Ho Chi Minh City)
const DEFAULT_LATITUDE = 10.7769
const DEFAULT_LONGITUDE = 106.7009
const LATITUDE_DELTA = 0.02
const LONGITUDE_DELTA = 0.02

const isValidCoordinate = (lat, lng) =>
  Number.isFinite(Number(lat)) &&
  Number.isFinite(Number(lng)) &&
  Math.abs(Number(lat)) <= 90 &&
  Math.abs(Number(lng)) <= 180 &&
  !(Number(lat) === 0 && Number(lng) === 0)

export default function AddNewAddress(props) {
  const { isLoggedIn } = useContext(UserContext)
  const { getAddress } = useGeocoding()
  const [searchModalVisible, setSearchModalVisible] = useState(false)
  const [cityModalVisible, setCityModalVisible] = useState(false)
  const [, setMapReady] = useState(false)
  const [addressError, setAddressError] = useState('')
  const [locationNotice, setLocationNotice] = useState('')

  const params = props?.route?.params || {}
  const {
    longitude,
    latitude,
    id,
    prevScreen,
    deliveryAddress: initialDeliveryAddress,
    label: initialLabel,
    details: initialDetails
  } = params

  const hasValidRouteCoords = isValidCoordinate(latitude, longitude)

  const [initialLocation, setInitialLocation] = useState({
    latitude: hasValidRouteCoords ? Number(latitude) : DEFAULT_LATITUDE,
    longitude: hasValidRouteCoords ? Number(longitude) : DEFAULT_LONGITUDE
  })

  const [selectedValue, setSelectedValue] = useState({
    city: '',
    address: initialDeliveryAddress || '',
    latitude: initialLocation.latitude,
    longitude: initialLocation.longitude
  })
  const { setLocation } = useContext(LocationContext)
  const mapRef = useRef()
  const isManualEditRef = useRef(Boolean(initialDeliveryAddress))
  const { t, i18n } = useTranslation()

  const themeContext = useContext(ThemeContext)
  const currentTheme = {
    isRTL: i18n.dir() === 'rtl',
    ...theme[themeContext.ThemeValue]
  }

  const inset = useSafeAreaInsets()
  const navigation = useNavigation()
  const { getCurrentLocation } = useLocation()

  const reverseGeocodeCoords = useCallback(
    async(lat, lng, { overwriteAddress = true } = {}) => {
      try {
        const response = await getAddress(lat, lng)
        setSelectedValue((prev) => ({
          city: response.city || prev.city,
          address: overwriteAddress
            ? response.formattedAddress || prev.address
            : prev.address || response.formattedAddress || '',
          latitude: lat,
          longitude: lng
        }))
        if (response.formattedAddress) {
          setAddressError('')
        }
      } catch (error) {
        console.log('Reverse geocode unavailable, manual input still allowed:', error?.message)
        setSelectedValue((prev) => ({
          ...prev,
          latitude: lat,
          longitude: lng
        }))
      }
    },
    [getAddress]
  )

  const setCurrentLocation = useCallback(
    async({ silent = false } = {}) => {
      try {
        const { coords, error } = await getCurrentLocation({ preferStored: false })
        if (!error && coords && isValidCoordinate(coords.latitude, coords.longitude)) {
          setLocationNotice('')
          isManualEditRef.current = false
          const newLocation = {
            latitude: coords.latitude,
            longitude: coords.longitude
          }
          setInitialLocation(newLocation)

          if (mapRef.current) {
            mapRef.current.animateToRegion(
              {
                latitude: coords.latitude,
                longitude: coords.longitude,
                latitudeDelta: LATITUDE_DELTA,
                longitudeDelta: LONGITUDE_DELTA
              },
              800
            )
          }

          await reverseGeocodeCoords(coords.latitude, coords.longitude, {
            overwriteAddress: true
          })
        } else {
          setLocationNotice(t('unableToGetLocation'))
          if (!silent) {
            FlashMessage({ message: t('unableToGetLocation') })
          }
        }
      } catch (error) {
        console.log('Error setting current location:', error?.message)
        setLocationNotice(t('unableToGetLocation'))
        if (!silent) {
          FlashMessage({ message: t('unableToGetLocation') })
        }
      }
    },
    [getCurrentLocation, reverseGeocodeCoords, t]
  )

  useLayoutEffect(() => {
    navigation.setOptions(
      screenOptions({
        title: id ? t('editAddress') : t('addAddress'),
        fontColor: currentTheme.newFontcolor,
        backColor: currentTheme.newheaderBG,
        iconColor: currentTheme.newIconColor,
        lineColor: currentTheme.newIconColor,
        setCurrentLocation: () => setCurrentLocation({ silent: false }),
        locationPrevScreen: prevScreen
      })
    )
  }, [navigation, prevScreen, id, currentTheme, setCurrentLocation, t])

  // On mount: use passed coords if provided, otherwise try GPS silently without blocking manual input
  useEffect(() => {
    if (hasValidRouteCoords) {
      reverseGeocodeCoords(Number(latitude), Number(longitude), {
        overwriteAddress: !initialDeliveryAddress
      })
    } else {
      setCurrentLocation({ silent: true })
    }
  }, [])

  const onSelectCity = (item) => {
    isManualEditRef.current = false
    setSelectedValue((prev) => ({
      ...prev,
      city: item.name || prev.city,
      latitude: Number(item.latitude),
      longitude: Number(item.longitude)
    }))
    setCoordinates(
      {
        latitude: Number(item.latitude),
        longitude: Number(item.longitude)
      },
      false
    )
    setCityModalVisible(false)
  }

  const onRegionChangeComplete = useCallback(
    async(coordinates) => {
      if (!isValidCoordinate(coordinates?.latitude, coordinates?.longitude)) return
      if (isManualEditRef.current) {
        setSelectedValue((prev) => ({
          ...prev,
          latitude: coordinates.latitude,
          longitude: coordinates.longitude
        }))
        return
      }
      await reverseGeocodeCoords(coordinates.latitude, coordinates.longitude, {
        overwriteAddress: true
      })
    },
    [reverseGeocodeCoords]
  )

  const setCoordinates = useCallback((location, shouldTilt = false) => {
    if (mapRef.current) {
      if (!shouldTilt) {
        mapRef.current.animateToRegion(
          {
            latitude: location.latitude,
            longitude: location.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01
          },
          500
        )
      } else {
        mapRef.current.animateCamera(
          {
            center: {
              latitude: location.latitude,
              longitude: location.longitude
            },
            pitch: 45,
            heading: 0,
            zoom: 18,
            altitude: 0
          },
          { duration: 1000 }
        )
      }
    }
  }, [])

  const onSelectLocation = () => {
    const trimmedAddress = String(selectedValue.address || '').trim()
    if (!trimmedAddress) {
      setAddressError(t('DeliveryAddressIsRequired'))
      return
    }
    setAddressError('')

    const lat = Number(selectedValue.latitude)
    const lng = Number(selectedValue.longitude)
    const safeLat = Number.isFinite(lat) ? lat : DEFAULT_LATITUDE
    const safeLng = Number.isFinite(lng) ? lng : DEFAULT_LONGITUDE

    setLocation({
      label: initialLabel || 'Location',
      deliveryAddress: trimmedAddress,
      latitude: safeLat,
      longitude: safeLng,
      city: selectedValue.city || ''
    })

    if (isLoggedIn) {
      navigation.navigate('SaveAddress', {
        locationData: {
          id,
          label: initialLabel || 'Location',
          deliveryAddress: trimmedAddress,
          details: initialDetails || '',
          latitude: safeLat,
          longitude: safeLng,
          city: selectedValue.city || '',
          prevScreen: prevScreen || null
        }
      })
    } else {
      navigation.navigate('Main')
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles().flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'android' ? 80 : 0}
    >
      <View style={styles().flex}>
        <View style={[styles().mapView, { height: '48%', zIndex: 0 }]}>
          <MapView
            ref={mapRef}
            provider={PROVIDER_GOOGLE}
            style={{ flex: 1, width: '100%', height: '100%' }}
            initialRegion={{
              latitude: initialLocation.latitude,
              longitude: initialLocation.longitude,
              latitudeDelta: LATITUDE_DELTA,
              longitudeDelta: LONGITUDE_DELTA
            }}
            customMapStyle={
              themeContext.ThemeValue === 'Dark' ? darkMapStyle : customMapStyle
            }
            onRegionChangeComplete={onRegionChangeComplete}
            showsBuildings={true}
            showsIndoors={true}
            showsCompass={true}
            pitchEnabled={true}
            rotateEnabled={true}
            toolbarEnabled={true}
            moveOnMarkerPress={false}
            showsPointsOfInterest={true}
            zoomEnabled={true}
            scrollEnabled={true}
            zoomControlEnabled={true}
            zoomTapEnabled={true}
            maxZoomLevel={22}
            minZoomLevel={1}
            mapType='standard'
            onMapReady={() => setMapReady(true)}
          />

          {/* Marker overlay with pointer events disabled */}
          <View style={styles().mainContainer} pointerEvents='none'>
            <Image
              source={blackmarker}
              style={{
                width: 40,
                height: 40,
                resizeMode: 'contain',
                transform: [{ translateY: -20 }]
              }}
            />
          </View>

          {/* Zoom buttons for easier control */}
          <View style={styles().zoomButtonsContainer}>
            <TouchableOpacity
              style={styles(currentTheme).zoomButton}
              onPress={() => {
                if (mapRef.current) {
                  mapRef.current.animateCamera(
                    {
                      center: {
                        latitude: selectedValue.latitude,
                        longitude: selectedValue.longitude
                      },
                      pitch: 45,
                      zoom: 18,
                      heading: 0
                    },
                    { duration: 1000 }
                  )
                }
              }}
            >
              <TextDefault center bold textColor={currentTheme.fontMainColor}>
                3D
              </TextDefault>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles(currentTheme).zoomButton}
              onPress={() => {
                if (mapRef.current) {
                  mapRef.current.animateCamera(
                    {
                      center: {
                        latitude: selectedValue.latitude,
                        longitude: selectedValue.longitude
                      },
                      pitch: 0,
                      zoom: 17,
                      heading: 0
                    },
                    { duration: 1000 }
                  )
                }
              }}
            >
              <TextDefault center bold textColor={currentTheme.fontMainColor}>
                2D
              </TextDefault>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles(currentTheme).container2}>
          <ScrollView
            keyboardShouldPersistTaps='handled'
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between' }}
          >
            <View>
              <TextDefault
                textColor={currentTheme.newFontcolor}
                H3
                bolder
                isRTL
                style={styles().addressHeading}
              >
                {id ? t('editAddress') : t('addAddress')}
              </TextDefault>

              {locationNotice
                ? (
                  <TextDefault style={styles(currentTheme).noticeText} isRTL>
                    {locationNotice}
                  </TextDefault>
                  )
                : null}

              <CityModal
                theme={currentTheme}
                setCityModalVisible={setCityModalVisible}
                selectedValue={selectedValue.city}
                cityModalVisible={cityModalVisible}
                onSelect={onSelectCity}
                t={t}
              />

              <View
                style={[
                  styles(currentTheme).textInput,
                  addressError
                    ? { borderColor: currentTheme.textErrorColor || '#EF4444' }
                    : null
                ]}
              >
                <TextInput
                  style={styles(currentTheme).addressTextInput}
                  placeholder={t('deliveryAddress') || t('address')}
                  placeholderTextColor={currentTheme.fontSecondColor || '#9CA3AF'}
                  value={selectedValue.address}
                  onChangeText={(text) => {
                    isManualEditRef.current = true
                    setSelectedValue((prev) => ({ ...prev, address: text }))
                    if (text.trim()) setAddressError('')
                  }}
                  multiline={false}
                  returnKeyType='done'
                  maxLength={500}
                />
                <TouchableOpacity
                  style={styles(currentTheme).searchIconBtn}
                  onPress={() => setSearchModalVisible(true)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons
                    name='search'
                    size={20}
                    color={currentTheme.newIconColor}
                  />
                </TouchableOpacity>
              </View>

              {addressError
                ? (
                  <TextDefault style={styles(currentTheme).errorText} isRTL>
                    {addressError}
                  </TextDefault>
                  )
                : null}
            </View>

            <TouchableOpacity
              activeOpacity={0.7}
              style={[
                styles(currentTheme).emptyButton,
                !selectedValue.address.trim() ? { opacity: 0.6 } : null
              ]}
              onPress={onSelectLocation}
            >
              <TextDefault textColor={currentTheme.buttonText} center H5 bold>
                {t('saveBtn')}
              </TextDefault>
            </TouchableOpacity>
          </ScrollView>

          <SearchModal
            visible={searchModalVisible}
            onClose={() => setSearchModalVisible(false)}
            onSubmit={(description, coords) => {
              setSearchModalVisible(false)
              isManualEditRef.current = true
              setAddressError('')
              setSelectedValue((prev) => ({
                ...prev,
                address: description || prev.address,
                latitude: coords.lat,
                longitude: coords.lng
              }))
              setCoordinates(
                {
                  latitude: coords.lat,
                  longitude: coords.lng
                },
                false
              )
            }}
          />
        </View>
        <View style={{ paddingBottom: inset.bottom }} />
      </View>
    </KeyboardAvoidingView>
  )
}

const CityModal = React.memo(
  function CityModal({
    theme,
    setCityModalVisible,
    selectedValue,
    cityModalVisible,
    onSelect,
    t
  }) {
    return (
      <View style={styles().dropdownContainer}>
        <TouchableOpacity
          style={styles(theme).button1}
          onPress={() => {
            setCityModalVisible(true)
          }}
        >
          {selectedValue && (
            <Text style={styles(theme).cityField}>{selectedValue}</Text>
          )}
          {!selectedValue && (
            <Text style={styles(theme).cityField}>{t('selectCity')}</Text>
          )}
          <Feather
            name='chevron-down'
            size={18}
            color={theme.newIconColor}
            style={styles().icon1}
          />
        </TouchableOpacity>
        <ModalDropdown
          theme={theme}
          visible={cityModalVisible}
          onItemPress={onSelect}
          onClose={() => {
            setCityModalVisible(false)
          }}
        />
      </View>
    )
  },
  (prevprops, nextprops) => {
    return (
      prevprops?.cityModalVisible === nextprops?.cityModalVisible &&
      prevprops?.selectedValue === nextprops?.selectedValue
    )
  }
)