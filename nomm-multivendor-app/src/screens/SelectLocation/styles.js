import { scale } from '../../utils/scaling'
import { alignment } from '../../utils/alignment'
const { StyleSheet } = require('react-native')

const styles = (props = null) =>
  StyleSheet.create({
    flex: {
      flex: 1
    },
    mapView: {
      height: '70%',
      marginBottom: scale(-20)
    },
    container: {
      flex: 1,
      height: '90%',
      overflow: 'visible',
      justifyContent: 'space-around',
      borderTopLeftRadius: scale(30),
      borderTopRightRadius: scale(30),
      backgroundColor: props !==null ? props?.cardBackground : '#f5f5f5',
      borderWidth: scale(1),
      borderColor: props !==null ? props?.customBorder : 'transparent',
      paddingTop: scale(20),
      paddingBottom: scale(20)
    },
    container2: {
      flex: 1,
      overflow: 'visible',
      borderTopLeftRadius: scale(24),
      borderTopRightRadius: scale(24),
      backgroundColor: props !== null ? props?.cardBackground : '#f5f5f5',
      borderWidth: scale(1),
      borderColor: props !== null ? props?.customBorder : 'transparent',
      paddingHorizontal: scale(20),
      paddingTop: scale(18),
      paddingBottom: scale(20)
    },
    heading: {
      ...alignment.MBlarge,
      ...props?.isRTL ? {paddingRight: scale(20)} : {paddingLeft: scale(20)}
    },
    addressHeading: {
      marginBottom: scale(14)
    },
    button: {
      width: '100%',
      minHeight: scale(48),
      alignItems: 'center',
      display: 'flex',
      flexDirection: props?.isRTL ? 'row-reverse' : 'row',
      paddingHorizontal: scale(20),
      marginTop: scale(10),
      marginBottom: scale(10),
      gap: scale(15)
    },
    dropdownContainer: {
      borderWidth: 1,
      borderColor: '#DAD6D6',
      borderRadius: 8,
      minHeight: scale(46),
      overflow: 'hidden',
      justifyContent: 'center',
      marginBottom: scale(12)
    },
    button1: {
      flexDirection: props?.isRTL ? 'row-reverse' : 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 10
    },
    cityField: {
      color: props != null ? props?.newFontcolor : '#E5E7EB'
    },
    icon1: {
      marginLeft: 10
    },
    textInput: {
      width: '100%',
      minHeight: scale(50),
      flexDirection: props?.isRTL ? 'row-reverse' : 'row',
      alignItems: 'center',
      paddingHorizontal: scale(12),
      paddingVertical: scale(6),
      borderWidth: 1,
      borderColor: props != null ? props?.borderBottomColor : '#E5E7EB',
      borderRadius: scale(8),
      backgroundColor: props != null ? props?.themeBackground : '#FFFFFF'
    },
    addressTextInput: {
      flex: 1,
      fontSize: scale(14),
      color: props != null ? props?.newFontcolor : '#111827',
      paddingVertical: scale(4)
    },
    searchIconBtn: {
      paddingLeft: scale(10),
      paddingVertical: scale(6),
      justifyContent: 'center',
      alignItems: 'center'
    },
    errorText: {
      color: props != null ? props?.textErrorColor || '#EF4444' : '#EF4444',
      fontSize: scale(12),
      marginTop: scale(6)
    },
    noticeText: {
      color: props != null ? props?.fontSecondColor || '#6B7280' : '#6B7280',
      fontSize: scale(12),
      marginBottom: scale(10)
    },
    zoomButtonsContainer: {
      position: 'absolute',
      right: scale(12),
      bottom: scale(28),
      gap: scale(8),
      zIndex: 2
    },
    zoomButton: {
      width: scale(38),
      height: scale(38),
      borderRadius: scale(19),
      backgroundColor: props !== null ? props?.cardBackground : '#FFFFFF',
      borderWidth: 1,
      borderColor: props !== null ? props?.customBorder : '#E5E7EB',
      justifyContent: 'center',
      alignItems: 'center',
      elevation: 3
    },
    overlay: {
      position: 'absolute',
      width: '100%',
      height: '100%',
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.2)'
    },
    icon: {
      backgroundColor: props != null ? props?.iconBackground : '#E5E7EB',
      height: scale(36),
      width: scale(36),
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: scale(18),
      // marginRight: scale(16)
    },
    line: {
      borderBottomWidth: scale(1),
      borderBottomColor: props != null ? props?.borderBottomColor : '#DAD6D6',
      width: '100%'
    },
    emptyButton: {
      display: 'flex',
      flexDirection: 'row',
      width: '100%',
      minHeight: scale(48),
      backgroundColor: props !== null ? props?.main : 'transparent',
      justifyContent: 'space-evenly',
      alignItems: 'center',
      alignSelf: 'center',
      borderRadius: scale(28),
      marginTop: scale(18)
    },
    mainContainer: {
      width: scale(50),
      height: scale(50),
      position: 'absolute',
      top: '46%',
      left: '50%',
      zIndex: 1,
      translateX: scale(-25),
      translateY: scale(-25),
      justifyContent: 'center',
      alignItems: 'center',
      transform: [{ translateX: scale(-25) }, { translateY: scale(-25) }]
    }
  })
export default styles
