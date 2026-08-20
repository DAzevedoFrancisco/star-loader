import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { CompositeNavigationProp, useFocusEffect, useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Avatar from '../components/Avatar';
import GoalCard from '../components/GoalCard';
import ProgressBar from '../components/ProgressBar';
import ScreenLoader from '../components/ScreenLoader';
import { ACHIEVEMENTS } from '../constants';
import { useApp } from '../context/AppContext';
import { useDialog } from '../context/DialogContext';
import { useTheme } from '../context/ThemeContext';
import { useI18n } from '../i18n/useI18n';
import type { RootStackParamList, TabParamList } from '../navigation/RootNavigator';
import { radii, shadow, withAlpha } from '../theme';
import { formatHistoryWhen, isBirthday } from '../utils/dates';
import { formatMoney } from '../utils/money';
import { achievementKeySet, canCreateGoal, nextSlotHintKey } from '../utils/unlocks';

type DashboardNav = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList, 'Dashboard'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export default function DashboardScreen() {
  const navigation = useNavigation<DashboardNav>();
  const { colors } = useTheme();
  const { t, tp, greet, locale, currency } = useI18n();
  const { notify } = useDialog();
  const insets = useSafeAreaInsets();
  const {
    ready,
    profile,
    goals,
    achievements,
    refresh,
    todayHint,
    settings,
    streak,
    wallet,
    level,
    lastTransaction,
  } = useApp();
  const [hideBalance, setHideBalance] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  if (!ready) return <ScreenLoader />;

  const totalSaved = goals.reduce((sum, goal) => sum + goal.savedAmount, 0);
  const activeGoals = goals.filter((goal) => !goal.completedAt);
  const firstName = profile?.firstName ?? '';
  const unlockedKeys = achievementKeySet(achievements);
  const birthday = Boolean(profile && isBirthday(profile.birthDate));
  const nextBadge = ACHIEVEMENTS.find((item) => !unlockedKeys.has(item.key));
  const lastValue = lastTransaction
    ? formatHistoryWhen(lastTransaction.createdAt, locale)
    : t('dash.noTxn');
  const balanceLabel = hideBalance
    ? t('dash.hiddenBalance')
    : formatMoney(wallet?.balance ?? 0, currency, locale);

  const copyWallet = async () => {
    const number = wallet?.number;
    if (!number) return;
    await notify({ title: t('dash.copied'), message: number });
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <LinearGradient
        colors={['#034D32', '#067A52', '#0B8F62']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.hero, { paddingTop: insets.top + 8 }]}
      >
        <View style={styles.topRow}>
          <Pressable style={styles.identity} onPress={() => navigation.navigate('Settings')}>
            <View style={styles.avatarRing}>
              <Avatar profile={profile} size={42} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.hello} numberOfLines={1}>
                {firstName ? `${greet}, ${firstName}` : greet}
              </Text>
              <Text style={styles.subtitle} numberOfLines={1}>
                {t('dash.savings')}
              </Text>
            </View>
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('History')}
            style={styles.historyBtn}
            accessibilityLabel={t('wallet.history')}
          >
            <Ionicons name="time-outline" size={20} color="#fff" />
          </Pressable>
        </View>

        {birthday ? (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>{t('dash.birthday', { name: firstName })}</Text>
          </View>
        ) : null}

        <View style={styles.walletCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroLabel}>{t('wallet.label')}</Text>
            <View style={styles.walletNumberRow}>
              <Text style={styles.heroWallet}>{wallet?.number ?? '—'}</Text>
              <Pressable onPress={copyWallet} hitSlop={8} style={styles.iconBtn}>
                <Ionicons name="copy-outline" size={16} color="rgba(255,255,255,0.9)" />
              </Pressable>
            </View>
            <Pressable onPress={() => navigation.navigate('Deposit')} style={styles.depositChip}>
              <Ionicons name="arrow-down-outline" size={12} color="#fff" />
              <Text style={styles.depositChipText}>{t('wallet.deposit')}</Text>
            </Pressable>
          </View>
          <View style={styles.balanceCol}>
            <View style={styles.balanceLabelRow}>
              <Text style={styles.heroLabel}>{t('wallet.virtualBalance')}</Text>
              <Pressable onPress={() => setHideBalance((value) => !value)} hitSlop={8} style={styles.iconBtn}>
                <Ionicons name={hideBalance ? 'eye-off-outline' : 'eye-outline'} size={16} color="rgba(255,255,255,0.9)" />
              </Pressable>
            </View>
            <Text style={styles.heroValue}>{balanceLabel}</Text>
          </View>
        </View>

        <View style={styles.levelRow}>
          <Ionicons name="star" size={14} color="#F5C518" />
          <Text style={styles.levelText}>
            {t('wallet.level', { level: level.level, name: t(`level.${level.key}`) })}
          </Text>
        </View>
        <View style={styles.levelBarRow}>
          <View style={{ flex: 1 }}>
            <ProgressBar percent={level.progress} color="#FFFFFF" height={8} />
          </View>
          <Text style={styles.levelPct}>{Math.round(level.progress)}%</Text>
        </View>
        <Text style={styles.levelHint}>
          {level.nextLevel
            ? t('wallet.levelHint', {
                money: formatMoney(Math.max(0, (level.nextMinSaved ?? 0) - level.lifetimeSaved), currency, locale),
                level: level.nextLevel,
              })
            : t('wallet.maxLevel')}
        </Text>
      </LinearGradient>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.stats}>
          <StatCard
            label={t('dash.totalSaved')}
            value={formatMoney(totalSaved, currency, locale)}
            icon="wallet-outline"
            colors={colors}
          />
          <StatCard
            label={t('dash.streak')}
            value={tp('dash.streakDays', streak, { count: streak })}
            icon="flame-outline"
            colors={colors}
          />
          <StatCard
            label={t('dash.nextBadge')}
            value={nextBadge ? t(`medal.${nextBadge.key}.title`) : t('dash.noBadge')}
            icon="gift-outline"
            colors={colors}
          />
          <StatCard
            label={t('dash.lastTxn')}
            value={lastValue}
            icon="card-outline"
            colors={colors}
          />
        </View>

        {settings.showDailyHint && todayHint ? (
          <Pressable
            onPress={() => navigation.navigate('GoalDetail', { goalId: todayHint.goalId })}
            style={[styles.tip, { backgroundColor: colors.primarySoft, borderColor: withAlpha(colors.primary, 0.22) }]}
          >
            <View style={[styles.tipIcon, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="bulb-outline" size={18} color={colors.primaryDeep} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.tipTitle, { color: colors.primaryDeep }]}>{t('dash.tipTitle')}</Text>
              <Text style={[styles.tipText, { color: colors.ink }]}>
                {t('dash.tipBody', {
                  cell: todayHint.cell,
                  name: todayHint.name,
                  money: formatMoney(todayHint.value, todayHint.currency, locale),
                })}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
        ) : null}

        <View style={styles.sectionRow}>
          <Text style={[styles.section, { color: colors.ink }]}>{t('dash.myGoals')}</Text>
          <Pressable onPress={() => navigation.navigate('History', { tab: 'progress' })}>
            <Text style={[styles.seeAll, { color: colors.primaryDeep }]}>{t('dash.seeAll')}</Text>
          </Pressable>
        </View>

        {activeGoals.length === 0 ? (
          <View style={[styles.empty, { backgroundColor: colors.surface }]}>
            <Text style={[styles.emptyTitle, { color: colors.ink }]}>{t('dash.emptyNone')}</Text>
            <Text style={[styles.emptyText, { color: colors.inkSoft }]}>{t('dash.emptyText')}</Text>
          </View>
        ) : (
          <View style={styles.list}>
            {activeGoals.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                onPress={() => navigation.navigate('GoalDetail', { goalId: goal.id })}
              />
            ))}
          </View>
        )}
      </ScrollView>
      <Pressable
        style={[styles.fab, { bottom: 74 + Math.max(insets.bottom, 10) }]}
        onPress={() => {
          if (!canCreateGoal(goals, unlockedKeys)) {
            notify({
              title: t('dash.vaultsFull'),
              message: t(nextSlotHintKey(unlockedKeys)),
            });
            return;
          }
          navigation.navigate('CreateGoal');
        }}
      >
        <View style={[styles.fabInner, { backgroundColor: colors.primary }]}>
          <Text style={styles.fabPlus}>+</Text>
        </View>
      </Pressable>
    </View>
  );
}

function StatCard({
  label,
  value,
  icon,
  colors,
}: {
  label: string;
  value: string;
  icon: keyof typeof Ionicons.glyphMap;
  colors: { surface: string; muted: string; ink: string; primary: string; primarySoft: string };
}) {
  return (
    <View style={[styles.stat, { backgroundColor: colors.surface }]}>
      <View style={styles.statTop}>
        <Text style={[styles.statLabel, { color: colors.muted }]}>{label}</Text>
        <View style={[styles.statIcon, { backgroundColor: colors.primarySoft }]}>
          <Ionicons name={icon} size={16} color={colors.primary} />
        </View>
      </View>
      <Text style={[styles.statValue, { color: colors.ink }]} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  hero: {
    paddingHorizontal: 16,
    paddingBottom: 18,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  identity: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatarRing: {
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.7)',
    borderRadius: 999,
  },
  hello: { fontSize: 16, fontWeight: '800', color: '#fff' },
  subtitle: { fontWeight: '600', marginTop: 1, color: 'rgba(255,255,255,0.78)', fontSize: 12 },
  historyBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  banner: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 10,
  },
  bannerText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  walletCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: 'rgba(0,0,0,0.18)',
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 14,
  },
  walletNumberRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  depositChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
    borderRadius: radii.pill,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  depositChipText: { color: '#fff', fontWeight: '800', fontSize: 11 },
  heroLabel: { color: 'rgba(255,255,255,0.72)', fontWeight: '700', fontSize: 11 },
  heroWallet: { fontSize: 18, fontWeight: '800', color: '#fff', letterSpacing: 0.6 },
  iconBtn: { padding: 2 },
  balanceCol: { alignItems: 'flex-end' },
  balanceLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroValue: { fontSize: 26, fontWeight: '800', color: '#fff', marginTop: 2 },
  levelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  levelText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  levelBarRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  levelPct: { color: '#fff', fontWeight: '800', fontSize: 12, width: 34, textAlign: 'right' },
  levelHint: { color: 'rgba(255,255,255,0.78)', fontWeight: '600', marginTop: 6, fontSize: 12 },
  content: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 120 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
  stat: {
    width: '47.5%',
    flexGrow: 1,
    borderRadius: radii.md,
    padding: 12,
    minHeight: 86,
    ...shadow.card,
  },
  statTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  statLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.4, textTransform: 'uppercase', flex: 1, paddingRight: 6 },
  statIcon: { width: 28, height: 28, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  statValue: { fontWeight: '800', marginTop: 10, fontSize: 16 },
  tip: {
    borderRadius: radii.md,
    padding: 12,
    borderWidth: 1,
    marginBottom: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tipIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tipTitle: { fontWeight: '800', fontSize: 13 },
  tipText: { fontWeight: '600', lineHeight: 18, marginTop: 2, fontSize: 13 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  section: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  seeAll: { fontWeight: '800', fontSize: 13 },
  list: { gap: 14 },
  empty: {
    borderRadius: radii.lg,
    padding: 28,
    alignItems: 'center',
    gap: 10,
    ...shadow.card,
  },
  emptyTitle: { fontSize: 18, fontWeight: '800' },
  emptyText: { textAlign: 'center', lineHeight: 22 },
  fab: {
    position: 'absolute',
    right: 20,
    ...shadow.glow,
  },
  fabInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabPlus: { color: '#fff', fontSize: 32, fontWeight: '700', marginTop: -2 },
});
