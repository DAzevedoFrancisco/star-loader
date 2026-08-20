import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { withAlpha } from '../theme';

type Props = {
  label: string;
  onPress: () => void;
  value?: string;
  badge?: string;
  danger?: boolean;
  last?: boolean;
};

export default function MenuRow({ label, onPress, value, badge, danger, last }: Props) {
  const { colors } = useTheme();
  const labelColor = danger ? colors.danger : colors.ink;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
        pressed && { backgroundColor: withAlpha(colors.ink, 0.04) },
      ]}
    >
      <Text style={[styles.label, { color: labelColor }]}>{label}</Text>
      {value ? <Text style={[styles.value, { color: colors.muted }]}>{value}</Text> : null}
      {badge ? (
        <View style={[styles.badge, { backgroundColor: colors.surfaceMuted }]}>
          <Text style={[styles.badgeText, { color: colors.inkSoft }]}>{badge}</Text>
        </View>
      ) : null}
      <Text style={[styles.chevron, { color: colors.muted }]}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    minHeight: 52,
    gap: 10,
  },
  label: { flex: 1, fontSize: 16, fontWeight: '600' },
  value: { fontSize: 13, fontWeight: '700' },
  badge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 7,
  },
  badgeText: { fontSize: 12, fontWeight: '700' },
  chevron: { fontSize: 22, fontWeight: '400' },
});
