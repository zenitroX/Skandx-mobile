import { Ionicons } from './Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, type TextInputProps, View } from 'react-native';

import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';
import { fonts } from '@/lib/typography';

type Props = TextInputProps & { label: string; secure?: boolean };

// Password fields get no autocorrect or suggestions, even while shown, so the keyboard cannot learn the password.
const NO_LEARNING = { autoCorrect: false, spellCheck: false, autoCapitalize: 'none' } as const;

/** Labelled, borderless pill input. Password fields get a show/hide toggle. */
export function AuthField({ label, secure = false, ...rest }: Props) {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const [hidden, setHidden] = useState(secure);

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.box}>
        <TextInput
          style={styles.input}
          placeholderTextColor={colors.textDisabled}
          secureTextEntry={secure && hidden}
          {...rest}
          {...(secure ? NO_LEARNING : {})}
        />
        {secure && (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
          >
            <Ionicons name={hidden ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textTertiary} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  wrap: { marginBottom: 16 },
  label: { fontFamily: fonts.sansSemi, fontSize: 14, color: colors.textPrimary, marginBottom: 8 },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    paddingHorizontal: 18,
    borderRadius: 26,
    backgroundColor: colors.surfaceHover,
    gap: 8,
  },
  input: { flex: 1, fontSize: 15, color: colors.textPrimary, fontFamily: fonts.sans, paddingVertical: 0 },
});
