import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, radii } from '../theme';

type Props = {
  title: string;
  onPress: () => void;
  tone?: 'primary' | 'danger' | 'ghost';
  disabled?: boolean;
};

export default function PrimaryButton({ title, onPress, tone = 'primary', disabled }: Props) {
  if (tone === 'primary') {
    return (
      <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [styles.wrap, pressed && styles.pressed, disabled && styles.disabled]}>
        <LinearGradient colors={['#0EBE7A', '#12B5C9']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.btn}>
          <Text style={styles.label}>{title}</Text>
        </LinearGradient>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        tone === 'danger' && styles.danger,
        tone === 'ghost' && styles.ghost,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Text style={[styles.ghostLabel, tone === 'danger' && styles.dangerLabel]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%' },
  btn: {
    borderRadius: radii.md,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    width: '100%',
  },
  danger: { backgroundColor: colors.dangerSoft },
  ghost: {
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.line,
  },
  pressed: { opacity: 0.88, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.45 },
  label: { color: colors.white, fontSize: 16, fontWeight: '800' },
  ghostLabel: { color: colors.ink, fontSize: 16, fontWeight: '800' },
  dangerLabel: { color: colors.danger },
});
