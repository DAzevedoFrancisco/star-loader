import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import { useCallback, useLayoutEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import PinModal from '../components/PinModal';
import PrimaryButton from '../components/PrimaryButton';
import ScreenLoader from '../components/ScreenLoader';
import { PIN_LENGTH } from '../constants';
import { useApp } from '../context/AppContext';
import { useDialog } from '../context/DialogContext';
import { useTheme } from '../context/ThemeContext';
import * as repo from '../db/repository';
import { CellAlreadySavedError, DailyCellLimitError, InsufficientBalanceError } from '../db/errors';
import { useI18n } from '../i18n/useI18n';
import type { RootStackParamList } from '../navigation/RootNavigator';
import type { GoalStats, Transaction, ViewMode } from '../types';
import { radii, shadow, withAlpha } from '../theme';
import { estimateCompletion } from '../utils/pace';
import { formatDateNumeric } from '../utils/dates';
import { formatMoney, roundMoney } from '../utils/money';
import { pinsMatch } from '../utils/pin';

type Props = NativeStackScreenProps<RootStackParamList, 'GoalDetail'>;

export default function GoalDetailScreen({ navigation, route }: Props) {
  const { goalId } = route.params;
  const { refresh, settings, wallet, dailyMarks } = useApp();
  const { confirm, notify } = useDialog();
  const { colors } = useTheme();
  const { locale, currency, t, tp } = useI18n();
  const [goal, setGoal] = useState<GoalStats | null>(null);
  const [marked, setMarked] = useState<number[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<null | (() => Promise<void>)>(null);
  const [withdrawOpen, setWithdrawOpen] = useState(false);

  const load = useCallback(async () => {
    const next = await repo.getGoal(goalId);
    setGoal(next);
    setMarked(await repo.listSavedCells(goalId));
    setTransactions(await repo.listTransactions(goalId));
  }, [goalId]);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: goal?.name ?? t('nav.goal'),
      headerStyle: { backgroundColor: '#034D32' },
      headerTintColor: '#fff',
      headerTitleStyle: { fontWeight: '800', color: '#fff' },
      headerRight: () => (
        <Pressable onPress={() => navigation.navigate('CreateGoal', { goalId })} hitSlop={8}>
          <Ionicons name="create-outline" size={22} color="#fff" />
        </Pressable>
      ),
    });
  }, [goal, goalId, navigation, t]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const markedSet = useMemo(() => new Set(marked), [marked]);
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const numbers = useMemo(
    () => (goal ? Array.from({ length: goal.limitN }, (_, i) => i + 1) : []),
    [goal],
  );
  const selectedTotal = useMemo(() => {
    if (!goal) return 0;
    return roundMoney(selected.reduce((sum, cell) => sum + cell * goal.multiplier, 0));
  }, [goal, selected]);

  const requireVault = async (action: () => Promise<void>) => {
    if (!goal?.vaultLocked) {
      await action();
      return;
    }
    setPendingAction(() => action);
    setPin('');
    setPinError(null);
    setPinOpen(true);
  };

  const confirmPin = async (value: string) => {
    if (!goal?.pinHash || value.length !== PIN_LENGTH) return;
    if (!(await pinsMatch(value, goal.pinHash))) {
      setPinError(t('pin.wrong'));
      setPin('');
      return;
    }
    setPinOpen(false);
    setPin('');
    const action = pendingAction;
    setPendingAction(null);
    await action?.();
  };

  const onPressCell = async (cell: number) => {
    if (!goal) return;
    if (markedSet.has(cell)) {
      await notify({ title: t('save.alreadyTitle'), message: t('save.already') });
      return;
    }
    if (selectedSet.has(cell)) {
      setSelected((current) => current.filter((item) => item !== cell));
      return;
    }
    if (selected.length >= dailyMarks.remaining) {
      await notify({
        title: t('save.dailyTitle'),
        message:
          dailyMarks.remaining <= 0
            ? t('save.dailyDone', { limit: dailyMarks.limit })
            : t('save.daily', {
                limit: dailyMarks.limit,
                used: dailyMarks.used,
                left: dailyMarks.remaining,
              }),
      });
      return;
    }
    setSelected((current) => [...current, cell].sort((a, b) => a - b));
  };

  const saveSelected = async () => {
    if (!goal || selected.length === 0 || busy) return;
    if (selected.length > dailyMarks.remaining) {
      await notify({
        title: t('save.dailyTitle'),
        message: t('save.daily', {
          limit: dailyMarks.limit,
          used: dailyMarks.used,
          left: dailyMarks.remaining,
        }),
      });
      return;
    }
    const walletBalance = wallet?.balance ?? 0;
    if (walletBalance < selectedTotal) {
      await notify({
        title: t('save.insufficientTitle'),
        message: t('save.insufficient', {
          available: formatMoney(walletBalance, currency, locale),
          needed: formatMoney(selectedTotal, currency, locale),
          missing: formatMoney(roundMoney(selectedTotal - walletBalance), currency, locale),
        }),
      });
      return;
    }
    const after = roundMoney(walletBalance - selectedTotal);
    const ok = await confirm({
      title: t('save.confirmTitle'),
      message: t('save.confirmBody', {
        goal: goal.name,
        cells: selected.map((cell) => formatMoney(cell * goal.multiplier, goal.currency, locale)).join('\n'),
        total: formatMoney(selectedTotal, goal.currency, locale),
        balance: formatMoney(walletBalance, currency, locale),
        after: formatMoney(after, currency, locale),
      }),
      confirmLabel: t('dialog.confirm'),
    });
    if (!ok) return;
    setBusy(true);
    try {
      await repo.markCells(goal.id, selected, 'deposit');
      try {
        if (settings.haptics) await Haptics.selectionAsync();
      } catch {
        /* web / emulador sem haptic */
      }
      const walletAfter = await repo.getWallet();
      const last = await repo.getLastLedgerEntry();
      const savedAmount = selectedTotal;
      const savedName = goal.name;
      setSelected([]);
      await notify({
        title: t('save.successTitle'),
        message: t('save.successBody', {
          amount: formatMoney(savedAmount, goal.currency, locale),
          goal: savedName,
          balance: formatMoney(walletAfter.balance, currency, locale),
          id: last?.txnId ?? '—',
        }),
      });
      await refresh();
      const next = await repo.getGoal(goal.id);
      if (next?.completedAt) {
        const goHistory = await confirm({
          title: t('detail.missionTitle'),
          message: t('detail.missionMessage', { name: next.name }),
          confirmLabel: t('detail.seeHistory'),
          cancelLabel: t('ok'),
        });
        if (goHistory) {
          navigation.replace('History');
          return;
        }
      }
      navigation.navigate('Tabs');
    } catch (error) {
      if (error instanceof InsufficientBalanceError) {
        await notify({
          title: t('save.insufficientTitle'),
          message: t('save.insufficient', {
            available: formatMoney(error.available, currency, locale),
            needed: formatMoney(error.needed, currency, locale),
            missing: formatMoney(error.missing, currency, locale),
          }),
        });
        return;
      }
      if (error instanceof DailyCellLimitError) {
        await notify({
          title: t('save.dailyTitle'),
          message: t('save.daily', {
            limit: error.limit,
            used: error.used,
            left: error.remaining,
          }),
        });
        return;
      }
      if (error instanceof CellAlreadySavedError) {
        await notify({ title: t('save.alreadyTitle'), message: t('save.already') });
        await load();
        setSelected((current) => current.filter((cell) => !error.cells.includes(cell)));
        return;
      }
      throw error;
    } finally {
      setBusy(false);
    }
  };

  const openWithdraw = async () => {
    if (!goal) return;
    if (goal.vaultLocked && !goal.completedAt) {
      await notify({ title: t('closed.title'), message: t('closed.body') });
      return;
    }
    navigation.navigate('Withdraw', { goalId });
  };

  const resetTable = async () => {
    if (!goal) return;
    if (goal.vaultLocked && !goal.completedAt) {
      await notify({ title: t('closed.title'), message: t('closed.body') });
      return;
    }
    const ok = await confirm({
      title: t('detail.resetTitle'),
      message: t('detail.resetMessage'),
      confirmLabel: t('detail.resetConfirm'),
      tone: 'danger',
    });
    if (!ok) return;
    await requireVault(async () => {
      await repo.resetGoal(goalId);
      setSelected([]);
      await load();
      await refresh();
    });
  };

  const removeGoal = async () => {
    const ok = await confirm({
      title: t('detail.deleteTitle'),
      message: t('detail.deleteMessage'),
      confirmLabel: t('detail.deleteConfirm'),
      tone: 'danger',
    });
    if (!ok) return;
    await requireVault(async () => {
      await repo.deleteGoal(goalId);
      await refresh();
      navigation.goBack();
    });
  };

  if (!goal) return <ScreenLoader />;

  const pace = estimateCompletion(goal.remainingAmount, transactions, locale);
  const moneyCurrency = goal.currency;
  const cellBorder = withAlpha(colors.primary, 0.45);

  return (
    <View style={[styles.flex, { backgroundColor: colors.bg }]}>
      <FlatList
        data={numbers}
        key={goal.viewMode}
        numColumns={goal.viewMode === 'grid' ? 5 : 1}
        keyExtractor={(item) => String(item)}
        contentContainerStyle={[styles.list, selected.length > 0 && { paddingBottom: 140 }]}
        columnWrapperStyle={goal.viewMode === 'grid' ? styles.gridRow : undefined}
        extraData={`${marked.join(',')}|${selected.join(',')}`}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.toolBar}>
              <Pressable
                onPress={resetTable}
                style={[styles.toolBtn, { backgroundColor: colors.surface, borderColor: colors.primary }]}
              >
                <Ionicons name="refresh" size={16} color={colors.primaryDeep} />
                <Text style={[styles.toolLabel, { color: colors.primaryDeep }]}>{t('detail.reset')}</Text>
              </Pressable>
              <Pressable
                onPress={removeGoal}
                style={[styles.toolBtn, { backgroundColor: colors.dangerSoft, borderColor: 'transparent' }]}
              >
                <Ionicons name="trash-outline" size={16} color={colors.danger} />
                <Text style={[styles.toolLabel, { color: colors.danger }]}>{t('detail.deleteGoal')}</Text>
              </Pressable>
            </View>

            <View style={[styles.walletCard, { backgroundColor: colors.surface, borderColor: colors.line }]}>
              <View style={[styles.walletIcon, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name="wallet-outline" size={22} color={colors.primaryDeep} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.walletLabel, { color: colors.muted }]}>{t('wallet.label')}</Text>
                <Text style={[styles.walletValue, { color: colors.primaryDeep }]}>
                  {formatMoney(wallet?.balance ?? 0, currency, locale)}
                </Text>
              </View>
            </View>

            {goal.completedAt ? (
              <View style={[styles.hintRow, { backgroundColor: colors.goldSoft }]}>
                <Ionicons name="information-circle-outline" size={18} color={colors.inkSoft} />
                <Text style={[styles.hint, { color: colors.ink }]}>{t('detail.inHistory')}</Text>
              </View>
            ) : (
              <View style={styles.hintRow}>
                <Ionicons name="information-circle-outline" size={18} color={colors.inkSoft} />
                <Text style={[styles.hint, { color: colors.inkSoft }]}>{t('detail.saveHint')}</Text>
              </View>
            )}
            <Text style={[styles.marksToday, { color: colors.muted }]}>
              {t('detail.marksToday', {
                used: dailyMarks.used + selected.length,
                limit: dailyMarks.limit,
              })}
            </Text>

            <View style={[styles.metricsCard, { backgroundColor: colors.surface, borderColor: colors.line }]}>
              <View style={styles.metric}>
                <Text style={[styles.metricLabel, { color: colors.muted }]}>{t('detail.saved')}</Text>
                <Text style={[styles.metricValue, { color: colors.primaryDeep }]}>
                  {formatMoney(goal.savedAmount, moneyCurrency, locale)}
                </Text>
              </View>
              <View style={[styles.metricSplit, { backgroundColor: colors.line }]} />
              <View style={styles.metric}>
                <Text style={[styles.metricLabel, { color: colors.muted }]}>{t('detail.left')}</Text>
                <Text style={[styles.metricValue, { color: colors.coral }]}>
                  {formatMoney(goal.remainingAmount, moneyCurrency, locale)}
                </Text>
              </View>
              <View style={[styles.metricSplit, { backgroundColor: colors.line }]} />
              <View style={styles.metric}>
                <Text style={[styles.metricLabel, { color: colors.muted }]}>{t('detail.progress')}</Text>
                <View style={styles.metricProgress}>
                  <Text style={[styles.metricValue, { color: colors.ink }]}>{Math.round(goal.percent)}%</Text>
                  <MiniRing percent={goal.percent} color={colors.primary} />
                </View>
              </View>
            </View>

            {goal.deadlineValue != null && goal.deadlineUnit && goal.dueAt ? (
              <View style={[styles.metricsCard, { backgroundColor: colors.surface, borderColor: colors.line }]}>
                <View style={styles.metric}>
                  <Text style={[styles.metricLabel, { color: colors.muted }]}>{t('detail.startDate')}</Text>
                  <Text style={[styles.metricValue, { color: colors.ink }]}>
                    {formatDateNumeric(goal.createdAt, locale)}
                  </Text>
                </View>
                <View style={[styles.metricSplit, { backgroundColor: colors.line }]} />
                <View style={styles.metric}>
                  <Text style={[styles.metricLabel, { color: colors.muted }]}>{t('detail.deadline')}</Text>
                  <Text style={[styles.metricValue, { color: colors.ink }]}>
                    {goal.deadlineValue} {tp(`deadline.${goal.deadlineUnit}`, goal.deadlineValue)}
                  </Text>
                </View>
                <View style={[styles.metricSplit, { backgroundColor: colors.line }]} />
                <View style={styles.metric}>
                  <Text style={[styles.metricLabel, { color: colors.muted }]}>{t('detail.dueDate')}</Text>
                  <Text style={[styles.metricValue, { color: colors.primaryDeep }]}>
                    {formatDateNumeric(goal.dueAt, locale)}
                  </Text>
                </View>
              </View>
            ) : null}

            <View style={[styles.paceCard, { backgroundColor: colors.goldSoft }]}>
              <Ionicons name="bulb-outline" size={18} color={colors.warning} />
              <Text style={[styles.pace, { color: colors.ink }]}>{t(pace.key, pace.vars)}</Text>
            </View>

            <View style={[styles.foldCard, { backgroundColor: colors.surface, borderColor: colors.line }]}>
              <Pressable onPress={() => setWithdrawOpen((open) => !open)} style={styles.foldHead}>
                <View style={[styles.walletIcon, { backgroundColor: colors.primarySoft }]}>
                  <Ionicons name="trending-down-outline" size={20} color={colors.primaryDeep} />
                </View>
                <Text style={[styles.foldTitle, { color: colors.ink }]}>{t('detail.withdraw')}</Text>
                <Ionicons name={withdrawOpen ? 'chevron-up' : 'chevron-down'} size={18} color={colors.muted} />
              </Pressable>
              {withdrawOpen ? (
                <Pressable onPress={openWithdraw} style={[styles.foldBody, { borderTopColor: colors.line }]}>
                  <Text style={[styles.foldHint, { color: colors.inkSoft }]}>{t('detail.withdrawHint')}</Text>
                </Pressable>
              ) : null}
            </View>

            <View style={styles.switchRow}>
              <Text style={[styles.switchLabel, { color: colors.ink }]}>{t('detail.view')}</Text>
              <View style={[styles.switchBtns, { backgroundColor: colors.surfaceMuted }]}>
                {(['grid', 'list'] as ViewMode[]).map((mode) => {
                  const on = goal.viewMode === mode;
                  return (
                    <Pressable
                      key={mode}
                      onPress={async () => {
                        await repo.updateGoal(goalId, { viewMode: mode });
                        await load();
                      }}
                      style={[styles.switchBtn, on && { backgroundColor: colors.primary }]}
                    >
                      <Text style={[styles.switchText, { color: on ? '#fff' : colors.inkSoft }]}>
                        {mode === 'grid' ? t('detail.grid') : t('detail.list')}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const saved = markedSet.has(item);
          const picked = selectedSet.has(item);
          const value = item * goal.multiplier;
          if (goal.viewMode === 'list') {
            return (
              <Pressable
                onPress={() => onPressCell(item)}
                style={[
                  styles.row,
                  {
                    backgroundColor: saved ? withAlpha(goal.color, 0.16) : picked ? withAlpha(goal.color, 0.1) : colors.surface,
                    borderColor: saved || picked ? goal.color : colors.line,
                  },
                ]}
              >
                <View style={[styles.rowBadge, { backgroundColor: saved ? goal.color : withAlpha(goal.color, 0.14) }]}>
                  <Text style={[styles.rowNum, { color: saved ? colors.white : goal.color }]}>{item}</Text>
                </View>
                <Text style={[styles.rowVal, { color: colors.inkSoft }]}>{formatMoney(value, moneyCurrency, locale)}</Text>
                <Text style={[styles.rowState, { color: saved ? goal.color : picked ? goal.color : colors.muted }]}>
                  {saved ? '✓' : picked ? '•' : ''}
                </Text>
              </Pressable>
            );
          }
          return (
            <Pressable
              onPress={() => onPressCell(item)}
              style={[
                styles.cell,
                saved
                  ? { backgroundColor: colors.primary, borderColor: colors.primary }
                  : picked
                    ? { backgroundColor: colors.primarySoft, borderColor: colors.primary }
                    : { backgroundColor: colors.surface, borderColor: cellBorder },
              ]}
            >
              <Text style={[styles.cellText, { color: saved ? colors.white : colors.primaryDeep }]}>{item}</Text>
            </Pressable>
          );
        }}
      />
      {selected.length > 0 ? (
        <View style={[styles.footer, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <Text style={[styles.footerTotal, { color: colors.ink }]}>
            {t('save.selectedTotal', { amount: formatMoney(selectedTotal, moneyCurrency, locale) })}
          </Text>
          <View style={styles.footerActions}>
            <View style={styles.flexItem}>
              <PrimaryButton title={t('save.clear')} tone="ghost" onPress={() => setSelected([])} />
            </View>
            <View style={styles.flexItem}>
              <PrimaryButton title={t('save.action')} onPress={saveSelected} disabled={busy} />
            </View>
          </View>
        </View>
      ) : null}
      <PinModal
        visible={pinOpen}
        title={t('pin.locked')}
        subtitle={t('pin.continue')}
        error={pinError}
        value={pin}
        onChange={(next) => {
          setPin(next);
          setPinError(null);
          if (next.length === PIN_LENGTH) confirmPin(next);
        }}
        onCancel={() => {
          setPinOpen(false);
          setPendingAction(null);
        }}
      />
    </View>
  );
}

function MiniRing({ percent, color }: { percent: number; color: string }) {
  const pct = Math.round(percent);
  return (
    <View style={styles.ring}>
      <View style={[styles.ringTrack, { borderColor: withAlpha(color, 0.22) }]} />
      <View
        style={[
          styles.ringFill,
          {
            borderColor: color,
            borderTopColor: pct > 12 ? color : 'transparent',
            opacity: pct > 0 ? 1 : 0,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { padding: 16, paddingBottom: 40 },
  header: { gap: 12, marginBottom: 12 },
  toolBar: { flexDirection: 'row', gap: 10 },
  toolBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: radii.pill,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderWidth: 1.5,
  },
  toolLabel: { fontWeight: '800', fontSize: 13 },
  walletCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: radii.lg,
    padding: 14,
    borderWidth: 1,
    ...shadow.card,
  },
  walletIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletLabel: { fontSize: 12, fontWeight: '800', letterSpacing: 0.3 },
  walletValue: { fontSize: 22, fontWeight: '800', marginTop: 2 },
  hintRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingHorizontal: 2 },
  hint: { flex: 1, fontWeight: '600', fontStyle: 'italic', lineHeight: 20, fontSize: 13 },
  marksToday: { fontWeight: '800', fontSize: 12, paddingHorizontal: 2 },
  metricsCard: {
    flexDirection: 'row',
    borderRadius: radii.lg,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderWidth: 1,
    ...shadow.card,
  },
  metric: { flex: 1, alignItems: 'center', gap: 4 },
  metricSplit: { width: StyleSheet.hairlineWidth, marginVertical: 4 },
  metricLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.2 },
  metricValue: { fontWeight: '800', fontSize: 15 },
  metricProgress: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ring: { width: 22, height: 22 },
  ringTrack: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 11,
    borderWidth: 3,
  },
  ringFill: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 11,
    borderWidth: 3,
  },
  paceCard: {
    borderRadius: radii.md,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  pace: { flex: 1, lineHeight: 20, fontWeight: '600', fontSize: 13 },
  foldCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
    ...shadow.card,
  },
  foldHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
  },
  foldTitle: { flex: 1, fontWeight: '800', fontSize: 16 },
  foldBody: { paddingHorizontal: 14, paddingBottom: 14, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  foldHint: { fontWeight: '600', lineHeight: 20, fontSize: 13 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  switchLabel: { fontWeight: '800' },
  switchBtns: { flexDirection: 'row', borderRadius: radii.pill, padding: 4 },
  switchBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radii.pill },
  switchText: { fontWeight: '800', fontSize: 13 },
  flexItem: { flex: 1 },
  gridRow: { gap: 8 },
  cell: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellText: { fontWeight: '800', fontSize: 16 },
  row: {
    borderRadius: radii.md,
    padding: 12,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.5,
  },
  rowBadge: {
    minWidth: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowNum: { fontWeight: '800', fontSize: 16 },
  rowVal: { flex: 1, fontWeight: '700' },
  rowState: { fontWeight: '800', fontSize: 18, width: 18, textAlign: 'center' },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 16,
    gap: 10,
    borderTopWidth: 1,
  },
  footerTotal: { fontWeight: '800', fontSize: 16 },
  footerActions: { flexDirection: 'row', gap: 8 },
});
