import GoalGlyph from './GoalGlyph';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useI18n } from '../i18n/useI18n';
import type { GoalStats } from '../types';
import { radii, shadow, withAlpha } from '../theme';
import { formatMoney } from '../utils/money';
import ProgressBar from './ProgressBar';

type Props = {
  goal: GoalStats;
  onPress: () => void;
};

export default function GoalCard({ goal, onPress }: Props) {
  const { colors } = useTheme();
  const { locale, t } = useI18n();
  const pct = Math.round(goal.percent);
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, { backgroundColor: colors.surface }, pressed && styles.pressed]}
    >
      <View style={styles.header}>
        <View style={[styles.iconWrap, { backgroundColor: withAlpha(goal.color, 0.14) }]}>
          <GoalGlyph value={goal.icon} size={22} color={goal.color} />
        </View>
        <View style={styles.titles}>
          <Text style={[styles.name, { color: colors.ink }]} numberOfLines={1}>
            {goal.name}
          </Text>
          <Text style={[styles.meta, { color: colors.muted }]}>
            {t('goal.cellsMeta', { marked: goal.markedCount, limit: goal.limitN, mult: goal.multiplier })}
            {goal.vaultLocked ? ` · ${t('closed.title')}` : ''}
          </Text>
        </View>
        <View style={styles.ring}>
          <View style={[styles.ringTrack, { borderColor: withAlpha(goal.color, 0.22) }]} />
          <View
            style={[
              styles.ringFill,
              {
                borderColor: goal.color,
                borderTopColor: pct > 12 ? goal.color : 'transparent',
                opacity: pct > 0 ? 1 : 0,
              },
            ]}
          />
          <Text style={[styles.ringText, { color: colors.ink }]}>{pct}%</Text>
        </View>
      </View>
      <View style={styles.body}>
        <ProgressBar percent={goal.percent} color={goal.color} height={8} />
        <View style={styles.amounts}>
          <Text style={[styles.saved, { color: colors.ink }]}>
            {t('goal.savedLabel', { money: formatMoney(goal.savedAmount, goal.currency, locale) })}
          </Text>
          <Text style={[styles.target, { color: colors.muted }]}>
            {t('goal.ofAmount', { money: formatMoney(goal.targetAmount, goal.currency, locale) })}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    padding: 14,
    ...shadow.card,
  },
  pressed: { opacity: 0.94, transform: [{ scale: 0.985 }] },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titles: { flex: 1 },
  name: { fontSize: 17, fontWeight: '800' },
  meta: { marginTop: 3, fontSize: 12, fontWeight: '600' },
  ring: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringTrack: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 24,
    borderWidth: 4,
  },
  ringFill: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 24,
    borderWidth: 4,
  },
  ringText: { fontWeight: '800', fontSize: 12 },
  body: { gap: 10 },
  amounts: { flexDirection: 'row', justifyContent: 'space-between' },
  saved: { fontWeight: '800', fontSize: 14 },
  target: { fontWeight: '600' },
});
