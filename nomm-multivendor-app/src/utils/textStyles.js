import { scale } from './scaling'
import { fontStyles } from './fontStyles'

export const textStyles = {
  H1: {
    fontSize: scale(35)
  },
  H2: {
    fontSize: scale(24)
  },
  H3: {
    fontSize: scale(20)
  },
  H4: {
    fontSize: scale(16)
  },
  H5: {
    fontSize: scale(14)
  },
  Normal: {
    fontSize: scale(12)
  },
  Small: {
    fontSize: scale(10)
  },
  Smaller: {
    fontSize: scale(8)
  },
  get Regular() {
    return {
      fontFamily: fontStyles.MuseoSans300
    }
  },
  get Bold() {
    return {
      fontFamily: fontStyles.MuseoSans500
    }
  },
  get Bolder() {
    return {
      fontFamily: fontStyles.MuseoSans700
    }
  },
  Center: {
    textAlign: 'center'
  },
  Right: {
    textAlign: 'right'
  },
  Left: {
    textAlign: 'left'
  },
  UpperCase: {
    textTransform: 'uppercase'
  },
  LineOver: {
    textDecorationLine: 'line-through'
  },
  B700: {
    fontWeight: '700'
  },

  TextItalic: {
    fontStyle: 'italic',
  }


}
