// packages
import { BackHandler, Alert } from 'react-native'
import i18next from '../../i18next'
/**
 * Attaches an event listener that handles the android-only hardware
 * back button
 * @param  {Function} callback The function to call on click
 */
const handleAndroidBackButton = callback => {
  BackHandler.addEventListener('hardwareBackPress', () => {
    callback()
    return true
  })
}
/**
 * Removes the event listener in order not to add a new one
 * every time the view component re-mounts
 */
const removeAndroidBackButtonHandler = () => {
  BackHandler.removeEventListener('hardwareBackPress')
}
const exitAlert = () => {
  Alert.alert(i18next.t('confirmExit'), i18next.t('quitAppPrompt'), [
    { text: i18next.t('Cancel'), style: 'cancel' },
    {
      text: i18next.t('ok'),
      onPress: () => {
        BackHandler.exitApp()
      }
    }
  ])
  return true
}

export { handleAndroidBackButton, removeAndroidBackButtonHandler, exitAlert }
