// Small tag over a stock picture, so buyers don't take it for a photo of the actual property.
import { StyleSheet, Text, View } from 'react-native';

import { fonts } from '@/lib/typography';

export function SamplePhotoTag() {
  return (
    <View style={styles.tag} pointerEvents="none">
      <Text style={styles.text}>Sample photo</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.62)',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  text: { color: '#FFFFFF', fontSize: 11, fontFamily: fonts.sansSemi, letterSpacing: 0.2 },
});
