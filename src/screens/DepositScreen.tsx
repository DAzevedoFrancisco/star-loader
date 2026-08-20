import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useLayoutEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import KeyboardScreen from '../components/KeyboardScreen';
import { DAILY_DEPOSIT_LIMIT } from '../constants';
import { useApp } from '../context/AppContext';
import { useDialog } from '../context/DialogContext';
import { useTheme } from '../context/ThemeContext';
import * as repo from '../db/repository';
import { DailyDepositLimitError, DailyDepositSumLimitError, LevelDepositLimitError } from '../db/errors';
import { useI18n } from '../i18n/useI18n';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { radii, shadow } from '../theme';
import { formatMoney, parseAmount } from '../utils/money';

type Props = NativeStackScreenProps<RootStackParamList, 'Deposit'>;

const PRESETS = [50, 100, 200, 500, 1000, 2500, 5000, 10000, 20000];

export default function DepositScreen({ navigation }: Props) {
  const { refresh, wallet, level, dailyDeposits } = useApp();
  const { notify, confirm } = useDialog();
  const { colors } = useTheme();
  const { locale, currency, t } = useI18n();
  const [raw, setRaw] = useState('');
  const [busy, setBusy] = useState(false);

  const amount = parseAmount(raw);
  const blocked = dailyDeposits.remaining <= 0;
  const blockedMessage = dailyDeposits.maxedToday ? t('deposit.walletMaxed') : t('deposit.walletBlocked');
  const amountCap = dailyDeposits.remainingAmount;
  const presets = useMemo(
    () => PRESETS.filter((value) => value <= amountCap),
    [amountCap],
  );

  const dailySumMessage = (deposited: number, left: number, max: number) =>
    t('deposit.dailySum', {
      max: formatMoney(max, currency, locale),
      used: formatMoney(deposited, currency, locale),
      left: formatMoney(left, currency, locale),
    });

  useLayoutEffect(() => {
    navigation.setOptions({
      headerTintColor: colors.primaryDeep,
      headerTitleStyle: { fontWeight: '800', color: colors.ink },
    });
  }, [navigation, colors]);

  const submit = async () => {
    if (blocked) {
      await notify({
        title: t('deposit.dailyTitle'),
        message: blockedMessage,
      });
      return;
    }
    if (amount == null) {
      await notify({ title: t('deposit.invalidTitle'), message: t('deposit.invalid') });
      return;
    }
    if (amount > amountCap) {
      if (dailyDeposits.used > 0) {
        await notify({
          title: t('deposit.dailySumTitle'),
          message: dailySumMessage(dailyDeposits.depositedToday, amountCap, level.maxDeposit),
        });
      } else {
        await notify({
          title: t('deposit.levelLimitTitle'),
          message: t('deposit.levelLimit', {
            level: level.level,
            max: formatMoney(level.maxDeposit, currency, locale),
          }),
        });
      }
      return;
    }
    const ok = await confirm({
      title: t('deposit.confirmTitle'),
      message: t('deposit.confirmBody', {
        wallet: wallet?.number ?? '—',
        amount: formatMoney(amount, currency, locale),
      }),
      confirmLabel: t('dialog.confirm'),
    });
    if (!ok || busy) return;
    setBusy(true);
    try {
      const entry = await repo.depositToWallet(amount);
      await notify({
        title: t('deposit.successTitle'),
        message: t('deposit.successBody', {
          amount: formatMoney(entry.amount, currency, locale),
          balance: formatMoney(entry.balanceAfter, currency, locale),
          id: entry.txnId,
        }),
      });
      await refresh();
      navigation.goBack();
    } catch (error) {
      if (error instanceof DailyDepositLimitError) {
        await notify({
          title: t('deposit.dailyTitle'),
          message: error.maxedToday ? t('deposit.walletMaxed') : t('deposit.walletBlocked'),
        });
        return;
      }
      if (error instanceof DailyDepositSumLimitError) {
        await notify({
          title: t('deposit.dailySumTitle'),
          message: dailySumMessage(error.depositedToday, error.remainingAmount, error.maxDeposit),
        });
        return;
      }
      if (error instanceof LevelDepositLimitError) {
        await notify({
          title: t('deposit.levelLimitTitle'),
          message: t('deposit.levelLimit', {
            level: error.level,
            max: formatMoney(error.maxDeposit, currency, locale),
          }),
        });
        return;
      }
      throw error;
    } finally {
      setBusy(false);
    }
  };

  const canSubmit = !blocked && !busy && amount != null;

  return (
    <KeyboardScreen contentContainerStyle={styles.content}>
      <LinearGradient
        colors={['#034D32', '#067A52', '#0B8F62']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={styles.heroRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroKicker}>{t('wallet.label')}</Text>
            <Text style={styles.heroNumber}>{wallet?.number ?? '—'}</Text>
          </View>
          <View style={styles.heroBalance}>
            <Text style={styles.heroKicker}>{t('wallet.virtualBalance')}</Text>
            <Text style={styles.heroValue}>{formatMoney(wallet?.balance ?? 0, currency, locale)}</Text>
          </View>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {t('deposit.levelBadge', {
              level: level.level,
              name: t(`level.${level.key}`),
              used: dailyDeposits.used,
              limit: DAILY_DEPOSIT_LIMIT,
            })}
          </Text>
        </View>
      </LinearGradient>

      {blocked ? (
        <View style={[styles.notice, { backgroundColor: colors.goldSoft, borderColor: colors.gold }]}>
          <Ionicons name="information-circle" size={18} color={colors.ink} />
          <Text style={[styles.noticeText, { color: colors.ink }]}>{blockedMessage}</Text>
        </View>
      ) : (
        <View style={[styles.info, { backgroundColor: colors.primarySoft, borderColor: colors.primary }]}>
          <Ionicons name="information-circle" size={20} color={colors.primaryDeep} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.infoLine, { color: colors.ink }]}>{t('deposit.leadIntro')}</Text>
            <Text style={[styles.infoLine, { color: colors.ink }]}>
              {t('deposit.leadMax', { max: formatMoney(level.maxDeposit, currency, locale) })}
            </Text>
            <Text style={[styles.infoToday, { color: colors.primaryDeep }]}>
              {t('deposit.leadToday', { count: DAILY_DEPOSIT_LIMIT })}
            </Text>
            {dailyDeposits.used > 0 ? (
              <Text style={[styles.infoToday, { color: colors.primaryDeep }]}>
                {t('deposit.leadRemaining', {
                  used: formatMoney(dailyDeposits.depositedToday, currency, locale),
                  left: formatMoney(dailyDeposits.remainingAmount, currency, locale),
                })}
              </Text>
            ) : (
              <Text style={[styles.infoLine, { color: colors.inkSoft }]}>
                {t('deposit.leadMaxLocks', { max: formatMoney(level.maxDeposit, currency, locale) })}
              </Text>
            )}
          </View>
        </View>
      )}

      <Text style={[styles.amountLabel, { color: colors.ink }]}>{t('deposit.amountLabel')}</Text>
      <View style={[styles.inputWrap, { backgroundColor: colors.surface, borderColor: colors.lagoon }]}>
        <View style={[styles.currencyBox, { borderColor: colors.line, backgroundColor: colors.surfaceMuted }]}>
          <Text style={[styles.currency, { color: colors.ink }]}>{currency}</Text>
        </View>
        <TextInput
          value={raw}
          onChangeText={setRaw}
          editable={!blocked}
          keyboardType="decimal-pad"
          placeholder={t('deposit.placeholder', { currency })}
          placeholderTextColor={colors.muted}
          style={[styles.input, { color: colors.ink }]}
        />
      </View>

      <Text style={[styles.presetsLabel, { color: colors.ink }]}>{t('deposit.presets')}</Text>
      <View style={styles.presets}>
        {presets.map((value) => {
          const selected = amount === value;
          return (
            <Pressable
              key={value}
              disabled={blocked}
              onPress={() => setRaw(String(value))}
              style={[
                styles.preset,
                { backgroundColor: colors.surface, borderColor: colors.line },
                selected && { borderColor: colors.primary, backgroundColor: colors.primarySoft },
              ]}
            >
              <Ionicons name="cash-outline" size={22} color={selected ? colors.primaryDeep : colors.muted} />
              <Text style={[styles.presetText, { color: selected ? colors.primaryDeep : colors.ink }]}>
                {formatMoney(value, currency, locale)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        onPress={submit}
        disabled={!canSubmit}
        style={({ pressed }) => [pressed && canSubmit && styles.pressed, !canSubmit && styles.disabled]}
      >
        <LinearGradient colors={['#0EBE7A', '#12B5C9']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.confirm}>
          <Ionicons name="lock-closed" size={18} color="#fff" />
          <Text style={styles.confirmText}>{t('deposit.confirm')}</Text>
        </LinearGradient>
      </Pressable>

      <Text style={[styles.secure, { color: colors.muted }]}>🔒 {t('deposit.secureNote')}</Text>
    </KeyboardScreen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 16 },
  hero: {
    borderRadius: 20,
    padding: 16,
    gap: 12,
  },
  heroRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  heroKicker: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  heroNumber: { color: '#fff', fontSize: 22, fontWeight: '800', letterSpacing: 0.6, marginTop: 4 },
  heroBalance: { alignItems: 'flex-end' },
  heroValue: { color: '#fff', fontSize: 22, fontWeight: '800', marginTop: 4 },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0,0,0,0.28)',
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  badgeText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  info: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
  },
  infoLine: { fontWeight: '600', lineHeight: 20, fontSize: 14 },
  infoToday: { fontWeight: '800', lineHeight: 20, fontSize: 14, marginTop: 2 },
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
  },
  noticeText: { flex: 1, fontWeight: '700', lineHeight: 22 },
  amountLabel: { fontWeight: '800', fontSize: 16, marginBottom: -6 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    borderWidth: 1.5,
    paddingHorizontal: 10,
    minHeight: 62,
  },
  currencyBox: {
    minWidth: 44,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  currency: { fontWeight: '800', fontSize: 13 },
  input: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    paddingVertical: 12,
  },
  presetsLabel: { fontWeight: '800', fontSize: 16, marginBottom: -4 },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  preset: {
    width: '22%',
    flexGrow: 1,
    minWidth: 72,
    aspectRatio: 1,
    maxWidth: '24%',
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...shadow.card,
  },
  presetText: { fontWeight: '800', fontSize: 13 },
  confirm: {
    borderRadius: radii.md,
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  confirmText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  pressed: { opacity: 0.88, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.45 },
  secure: { textAlign: 'center', fontWeight: '600', fontSize: 13 },
});
