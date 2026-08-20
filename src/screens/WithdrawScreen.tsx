import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import KeyboardScreen from '../components/KeyboardScreen';
import PinModal from '../components/PinModal';
import PrimaryButton from '../components/PrimaryButton';
import ScreenLoader from '../components/ScreenLoader';
import { PIN_LENGTH } from '../constants';
import { useApp } from '../context/AppContext';
import { useDialog } from '../context/DialogContext';
import { useTheme } from '../context/ThemeContext';
import * as repo from '../db/repository';
import { ClosedGoalError } from '../db/errors';
import { useI18n } from '../i18n/useI18n';
import type { RootStackParamList } from '../navigation/RootNavigator';
import type { GoalStats } from '../types';
import { radii } from '../theme';
import { suggestWithdrawal } from '../utils/combinations';
import { formatMoney, parseAmount, toUnits } from '../utils/money';
import { pinsMatch } from '../utils/pin';

type Props = NativeStackScreenProps<RootStackParamList, 'Withdraw'>;

export default function WithdrawScreen({ navigation, route }: Props) {
  const { goalId } = route.params;
  const { refresh, wallet } = useApp();
  const { confirm, notify } = useDialog();
  const { colors } = useTheme();
  const { locale, currency, t } = useI18n();
  const [goal, setGoal] = useState<GoalStats | null>(null);
  const [marked, setMarked] = useState<number[]>([]);
  const [raw, setRaw] = useState('');
  const [pinOpen, setPinOpen] = useState(false);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([repo.getGoal(goalId), repo.listSavedCells(goalId)]).then(([nextGoal, cells]) => {
      setGoal(nextGoal);
      setMarked(cells);
    });
  }, [goalId]);

  const amount = parseAmount(raw);
  const units = goal && amount != null ? toUnits(amount, goal.multiplier) : null;
  const combo = useMemo(() => {
    if (units == null) return null;
    return suggestWithdrawal(marked, units);
  }, [marked, units]);

  if (!goal) return <ScreenLoader />;

  const apply = async () => {
    if (amount == null || units == null || !combo || busy) return;
    setBusy(true);
    try {
      await repo.markCells(goal.id, combo, 'withdrawal');
      await refresh();
      navigation.goBack();
    } catch (error) {
      if (error instanceof ClosedGoalError) {
        await notify({ title: t('closed.title'), message: t('closed.body') });
        return;
      }
      throw error;
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    if (goal.vaultLocked && !goal.completedAt) {
      await notify({ title: t('closed.title'), message: t('closed.body') });
      return;
    }
    if (amount == null) {
      await notify({ title: t('deposit.invalidTitle'), message: t('withdraw.invalid') });
      return;
    }
    if (units == null) {
      await notify({
        title: t('deposit.incompatTitle'),
        message: t('withdraw.incompat', { money: formatMoney(goal.multiplier, goal.currency, locale) }),
      });
      return;
    }
    if (!combo) {
      await notify({
        title: t('withdraw.noMatchTitle'),
        message: t('withdraw.noMatch'),
      });
      return;
    }
    if (goal.vaultLocked) {
      setPinOpen(true);
      return;
    }
    const ok = await confirm({
      title: t('withdraw.confirmTitle'),
      message: t('withdraw.confirmMessage', { count: combo.length, cells: combo.join(', ') }),
      confirmLabel: t('dialog.confirm'),
    });
    if (ok) await apply();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
    <KeyboardScreen contentContainerStyle={styles.content}>
      {goal.vaultLocked && !goal.completedAt ? (
        <View style={[styles.notice, { backgroundColor: colors.goldSoft }]}>
          <Text style={[styles.noticeTitle, { color: colors.ink }]}>{t('closed.title')}</Text>
          <Text style={[styles.lead, { color: colors.inkSoft }]}>{t('closed.body')}</Text>
        </View>
      ) : (
        <Text style={[styles.lead, { color: colors.inkSoft }]}>{t('withdraw.lead')}</Text>
      )}
      <TextInput
        value={raw}
        onChangeText={setRaw}
        editable={!(goal.vaultLocked && !goal.completedAt)}
        keyboardType="decimal-pad"
        placeholder={t('deposit.placeholder', { currency: goal.currency })}
        placeholderTextColor={colors.muted}
        style={[
          styles.input,
          { backgroundColor: colors.surface, borderColor: colors.line, color: colors.ink },
        ]}
      />
      {combo ? (
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <Text style={[styles.label, { color: colors.ink }]}>{t('withdraw.reopenLabel')}</Text>
          <Text style={[styles.cells, { color: colors.danger }]}>{combo.join(' · ')}</Text>
          <Text style={[styles.meta, { color: colors.muted }]}>
            {formatMoney(
              combo.reduce((sum, cell) => sum + cell * goal.multiplier, 0),
              goal.currency,
              locale,
            )}{' '}
            {t('withdraw.backToSave')}
          </Text>
          <Text style={[styles.meta, { color: colors.inkSoft }]}>
            {t('detail.walletChip', { balance: formatMoney(wallet?.balance ?? 0, currency, locale) })}
          </Text>
        </View>
      ) : amount != null ? (
        <Text style={[styles.warn, { color: colors.warning }]}>{t('withdraw.noExact')}</Text>
      ) : null}
      <PrimaryButton
        title={t('withdraw.reopen')}
        tone="danger"
        onPress={submit}
        disabled={goal.vaultLocked && !goal.completedAt}
      />
      <PinModal
        visible={pinOpen}
        title={t('pin.locked')}
        subtitle={t('pin.withdraw')}
        error={pinError}
        value={pin}
        onChange={async (next) => {
          setPin(next);
          setPinError(null);
          if (next.length === PIN_LENGTH && goal.pinHash) {
            if (await pinsMatch(next, goal.pinHash)) {
              setPinOpen(false);
              setPin('');
              await apply();
            } else {
              setPinError(t('pin.wrong'));
              setPin('');
            }
          }
        }}
        onCancel={() => setPinOpen(false)}
      />
    </KeyboardScreen>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 14 },
  lead: { lineHeight: 22, fontWeight: '600' },
  notice: { borderRadius: radii.lg, padding: 16, gap: 8 },
  noticeTitle: { fontWeight: '800', fontSize: 18 },
  input: {
    borderRadius: radii.md,
    borderWidth: 1,
    minHeight: 54,
    paddingHorizontal: 14,
    fontSize: 20,
    fontWeight: '700',
  },
  card: {
    borderRadius: radii.lg,
    padding: 16,
    gap: 6,
  },
  label: { fontWeight: '800' },
  cells: { fontSize: 18, fontWeight: '700' },
  meta: { fontWeight: '600' },
  warn: { fontWeight: '600' },
});
