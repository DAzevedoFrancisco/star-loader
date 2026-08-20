import { StyleSheet, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { withAlpha } from '../theme';

export default function ScreenBackdrop() {
  const { colors } = useTheme();
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[styles.orb, styles.orbA, { backgroundColor: withAlpha(colors.azure, 0.16) }]} />
      <View style={[styles.orb, styles.orbB, { backgroundColor: withAlpha(colors.primary, 0.16) }]} />
      <View style={[styles.orb, styles.orbC, { backgroundColor: withAlpha(colors.gold, 0.2) }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  orb: { position: 'absolute', borderRadius: 999 },
  orbA: { width: 220, height: 220, top: -70, right: -50 },
  orbB: { width: 180, height: 180, top: 120, left: -80 },
  orbC: { width: 140, height: 140, top: 320, right: -40 },
});
