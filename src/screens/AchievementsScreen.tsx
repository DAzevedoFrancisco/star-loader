import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ScreenBackdrop from '../components/ScreenBackdrop';
import WaveHeader from '../components/WaveHeader';
import { ACHIEVEMENTS } from '../constants';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { useI18n } from '../i18n/useI18n';
import { medalColors, radii, shadow, withAlpha } from '../theme';
import { formatDate } from '../utils/dates';
import { achievementKeySet, activeGoalCount, maxActiveGoals } from '../utils/unlocks';

export default function AchievementsScreen() {
  const { achievements, goals } = useApp();
  const { colors } = useTheme();
  const { t, locale } = useI18n();
  const insets = useSafeAreaInsets();
  const unlocked = new Map(achievements.map((item) => [item.key, item.unlockedAt]));
  const unlockedCount = unlocked.size;
  const keys = achievementKeySet(achievements);
  const slots = maxActiveGoals(keys);
  const used = activeGoalCount(goals);

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <ScreenBackdrop />
      <WaveHeader
        height={insets.top + 196}
        variant="scallop"
        colors={['#4C1D95', '#7C3AED', '#F5C518'] as const}
      >
        <View style={[styles.sticky, { paddingTop: insets.top + 10 }]}>
          <View style={styles.topRow}>
            <View style={styles.medalMark}>
              <Ionicons name="ribbon" size={18} color="#F5C518" />
            </View>
            <Text style={styles.kicker}>{t('medals.collection')}</Text>
          </View>
          <Text style={styles.title}>{t('medals.title')}</Text>
          <View style={styles.stats}>
            <Text style={styles.heroValue}>
              {unlockedCount}
              <Text style={styles.heroTotal}>/{ACHIEVEMENTS.length}</Text>
            </Text>
            <View style={styles.heroChip}>
              <Ionicons name="albums" size={13} color="#fff" />
              <Text style={styles.heroChipText}>
                {t('medals.vaults', { used, slots })}
              </Text>
            </View>
          </View>
        </View>
      </WaveHeader>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.lead, { color: colors.inkSoft }]}>{t('medals.lead')}</Text>
        {ACHIEVEMENTS.map((item) => {
          const date = unlocked.get(item.key);
          const tone = medalColors[item.key] ?? colors.primary;
          return (
            <View
              key={item.key}
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: date ? tone : colors.line },
                !date && styles.locked,
              ]}
            >
              <View style={[styles.icon, { backgroundColor: date ? tone : withAlpha(tone, 0.18) }]}>
                <Ionicons name={(date ? item.icon : 'lock-closed') as never} size={22} color={date ? '#fff' : tone} />
              </View>
              <View style={styles.body}>
                <Text style={[styles.name, { color: colors.ink }]}>{t(`medal.${item.key}.title`)}</Text>
                <Text style={[styles.desc, { color: colors.inkSoft }]}>{t(`medal.${item.key}.desc`)}</Text>
                <Text style={[styles.reward, { color: date ? tone : colors.muted }]}>
                  {t('medals.prize', { reward: t(`medal.${item.key}.reward`) })}
                </Text>
                <Text style={[styles.meta, { color: date ? tone : colors.muted }]}>
                  {date ? t('medals.unlockedOn', { date: formatDate(date, locale) }) : t('medals.locked')}
                </Text>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  sticky: {
    paddingHorizontal: 22,
    paddingBottom: 36,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  medalMark: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(245,197,24,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kicker: { color: 'rgba(255,255,255,0.8)', fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase', fontSize: 11 },
  title: { fontSize: 32, fontWeight: '800', color: '#fff' },
  stats: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 10 },
  heroValue: { color: '#fff', fontSize: 36, fontWeight: '800' },
  heroTotal: { fontSize: 20, color: 'rgba(255,255,255,0.7)', fontWeight: '800' },
  heroChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginBottom: 6,
  },
  heroChipText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 12, paddingBottom: 40 },
  lead: { lineHeight: 22, marginBottom: 4 },
  card: {
    borderRadius: radii.lg,
    padding: 16,
    flexDirection: 'row',
    gap: 14,
    borderWidth: 1.5,
    ...shadow.card,
  },
  locked: { opacity: 0.78 },
  icon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1 },
  name: { fontWeight: '800', fontSize: 16 },
  desc: { marginTop: 4 },
  reward: { marginTop: 6, fontWeight: '800', fontSize: 13 },
  meta: { marginTop: 6, fontSize: 12, fontWeight: '700' },
});
