import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import GoalCard from '../components/GoalCard';
import { useApp } from '../context/AppContext';
import { useDialog } from '../context/DialogContext';
import { useTheme } from '../context/ThemeContext';
import * as repo from '../db/repository';
import { useI18n } from '../i18n/useI18n';
import type { RootStackParamList } from '../navigation/RootNavigator';
import type { GoalStats, LedgerEntry, LedgerType } from '../types';
import { radii } from '../theme';
import { formatDate, formatHistoryWhen } from '../utils/dates';
import { formatMoney } from '../utils/money';

type Props = NativeStackScreenProps<RootStackParamList, 'History'>;
type Tab = 'tx' | 'progress' | 'goals';

export default function HistoryScreen({ navigation, route }: Props) {
  const { goals, refresh } = useApp();
  const { confirm } = useDialog();
  const { colors } = useTheme();
  const { t, locale, currency } = useI18n();
  const [tab, setTab] = useState<Tab>(route.params?.tab ?? 'tx');
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const inProgress = goals.filter((goal) => !goal.completedAt);
  const archived = goals.filter((goal) => goal.completedAt);

  useEffect(() => {
    if (route.params?.tab) setTab(route.params.tab);
  }, [route.params?.tab]);

  const load = useCallback(async () => {
    setEntries(await repo.listVisibleLedger());
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const hide = async (entry: LedgerEntry) => {
    const ok = await confirm({
      title: t('history.hideTitle'),
      message: t('history.hideMessage'),
      confirmLabel: t('history.hideConfirm'),
      tone: 'danger',
    });
    if (!ok) return;
    await repo.hideLedgerEntry(entry.id);
    await load();
    await refresh();
  };

  const sign = (entry: LedgerEntry) => (entry.type === 'goal_save' ? '−' : '+');
  const amountColor = (entry: LedgerEntry) => (entry.type === 'goal_save' ? colors.danger : colors.primaryDeep);
  const typeIcon = (type: LedgerType): keyof typeof Ionicons.glyphMap => {
    if (type === 'wallet_deposit') return 'arrow-down-circle';
    if (type === 'goal_withdraw') return 'arrow-up-circle';
    return 'bookmark';
  };

  const renderGoals = (list: GoalStats[], emptyTitle: string, emptyText: string) =>
    list.length === 0 ? (
      <View style={[styles.empty, { backgroundColor: colors.surface }]}>
        <Text style={[styles.emptyTitle, { color: colors.ink }]}>{emptyTitle}</Text>
        <Text style={[styles.emptyText, { color: colors.inkSoft }]}>{emptyText}</Text>
      </View>
    ) : (
      <View style={styles.list}>
        {list.map((goal) => (
          <View key={goal.id} style={styles.item}>
            <GoalCard goal={goal} onPress={() => navigation.navigate('GoalDetail', { goalId: goal.id })} />
            {goal.completedAt ? (
              <Text style={[styles.done, { color: colors.primary }]}>
                {t('history.done', { date: formatDate(goal.completedAt, locale) })}
              </Text>
            ) : null}
          </View>
        ))}
      </View>
    );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[styles.tabs, { backgroundColor: colors.surfaceMuted, borderColor: colors.line }]}>
        {(
          [
            { id: 'tx' as const, label: t('history.tabTx'), count: entries.length },
            { id: 'progress' as const, label: t('history.tabProgress'), count: inProgress.length },
            { id: 'goals' as const, label: t('history.tabGoals'), count: archived.length },
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => setTab(item.id)}
              style={[styles.tab, active && { backgroundColor: colors.surface }]}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[styles.tabLabel, { color: active ? colors.ink : colors.muted }]}
              >
                {item.label}
              </Text>
              <Text style={[styles.tabCount, { color: active ? colors.primaryDeep : colors.muted }]}>
                {item.count}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {tab === 'tx' ? (
          entries.length === 0 ? (
            <View style={[styles.empty, { backgroundColor: colors.surface }]}>
              <Text style={[styles.emptyTitle, { color: colors.ink }]}>{t('history.emptyLedger')}</Text>
              <Text style={[styles.emptyText, { color: colors.inkSoft }]}>{t('history.emptyLedgerText')}</Text>
            </View>
          ) : (
            <View style={styles.list}>
              {entries.map((entry) => {
                const tint = amountColor(entry);
                const detail = [entry.goalName, entry.cells.length > 0 ? entry.cells.join(', ') : null]
                  .filter(Boolean)
                  .join(' · ');
                return (
                  <View key={entry.id} style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.line }]}>
                    <View style={[styles.rowIcon, { backgroundColor: entry.type === 'goal_save' ? colors.dangerSoft : colors.primarySoft }]}>
                      <Ionicons name={typeIcon(entry.type)} size={18} color={tint} />
                    </View>
                    <View style={styles.rowCopy}>
                      <Text style={[styles.rowTitle, { color: colors.ink }]} numberOfLines={1}>
                        {t(`history.type.${entry.type}`)}
                      </Text>
                      <Text style={[styles.rowMeta, { color: colors.muted }]} numberOfLines={1}>
                        {formatHistoryWhen(entry.createdAt, locale)}
                        {detail ? ` · ${detail}` : ''}
                      </Text>
                    </View>
                    <View style={styles.rowAmount}>
                      <Text style={[styles.rowValue, { color: tint }]}>
                        {sign(entry)}
                        {formatMoney(entry.amount, currency, locale)}
                      </Text>
                      <Pressable onPress={() => hide(entry)} hitSlop={8} style={styles.rowHide}>
                        <Ionicons name="close" size={16} color={colors.muted} />
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          )
        ) : tab === 'progress' ? (
          renderGoals(inProgress, t('history.emptyProgress'), t('history.emptyProgressText'))
        ) : (
          renderGoals(archived, t('history.emptyTitle'), t('history.emptyText'))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
    padding: 4,
    flexDirection: 'row',
    gap: 4,
  },
  tab: {
    flex: 1,
    borderRadius: radii.pill,
    paddingVertical: 9,
    paddingHorizontal: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  tabLabel: { fontWeight: '800', fontSize: 11, flexShrink: 1 },
  tabCount: { fontWeight: '800', fontSize: 11 },
  content: { padding: 20, paddingTop: 12, paddingBottom: 40, gap: 12 },
  list: { gap: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowCopy: { flex: 1, minWidth: 0 },
  rowTitle: { fontWeight: '800', fontSize: 14 },
  rowMeta: { fontWeight: '600', fontSize: 11, marginTop: 2 },
  rowAmount: { alignItems: 'flex-end', gap: 2 },
  rowValue: { fontWeight: '800', fontSize: 14 },
  rowHide: { paddingTop: 1 },
  item: { gap: 8 },
  done: { fontWeight: '800', marginLeft: 4 },
  empty: {
    borderRadius: radii.lg,
    padding: 28,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: { fontSize: 18, fontWeight: '800' },
  emptyText: { textAlign: 'center', lineHeight: 22, fontWeight: '600' },
});
