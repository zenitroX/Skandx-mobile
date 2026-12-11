// Whether expo-blur can blur on this platform. It cannot on Android below 12 (API 31), so glass
// surfaces there fall back to a near-solid colour instead of a weak, see-through tint.
import { Platform } from 'react-native';

export const CAN_BLUR = Platform.OS === 'ios' || (Platform.OS === 'android' && Number(Platform.Version) >= 31);
