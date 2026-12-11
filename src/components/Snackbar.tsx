// A short message with one action, floating above the tab bar. It calls onDismiss after `duration`
// ms, and the parent unmounts it. The action (e.g. Undo) is handled by the parent.
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';

import { fonts } from '@/lib/typography';
import { useTheme } from '@/theme';

export interface SnackbarProps {
  message: string;
  actionLabel: string;
  onAction(): void;
  onDismiss(): void;
  /** Distance of the snackbar's bottom edge from the bottom of the screen, in px. */
  bottom: number;
  duration?: number;
}

export function Snackbar({ message, actionLabel, onAction, onDismiss, bottom, duration = 4000 }: SnackbarProps) {
  const { colors } = useTheme();

  useEffect(() => {
    const t = setTimeout(onDismiss, duration);
    return () => clearTimeout(t);
  }, [onDismiss, duration]);

  return (
    <Animated.View
      entering={FadeInDown.duration(220)}
      exiting={FadeOutDown.duration(180)}
      style={[styles.wrap, { bottom }]}
      pointerEvents="box-none"
    >
      <View style={[styles.bar, { backgroundColor: colors.surface, shadowColor: colors.shadow }]} accessibilityLiveRegion="polite">
        <Text style={[styles.message, { color: colors.text }]} numberOfLines={2}>
          {message}
        </Text>
        <Pressable onPress={onAction} hitSlop={10} accessibilityRole="button">
          <Text style={[styles.action, { color: colors.accent }]}>{actionLabel}</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  message: { flex: 1, fontSize: 14, fontFamily: fonts.sans },
  action: { fontSize: 14, fontFamily: fonts.sansSemi },
});
