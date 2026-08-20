import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import ColorPicker from '../components/ColorPicker';
import GoalGlyph from '../components/GoalGlyph';
import IconPicker from '../components/IconPicker';
import KeyboardScreen from '../components/KeyboardScreen';
import PinModal from '../components/PinModal';
import PrimaryButton from '../components/PrimaryButton';
import { MIN_LIMIT, MULTIPLIER_PRESETS, PIN_LENGTH, DEADLINE_UNITS } from '../constants';
import { useApp } from '../context/AppContext';
import { useDialog } from '../context/DialogContext';
import { useTheme } from '../context/ThemeContext';
import * as repo from '../db/repository';
import { useI18n } from '../i18n/useI18n';
import type { RootStackParamList } from '../navigation/RootNavigator';
import type { DeadlineUnit } from '../types';
import { goalPalette, radii, shadow } from '../theme';
import { dueDateKey, formatDateNumeric, toDateKey } from '../utils/dates';
import { arithmeticTotal, formatMoney } from '../utils/money';
import { hashPin } from '../utils/pin';
import {
  achievementKeySet,
  canCreateGoal,
  isCustomMultiplierAllowed,
  isEmojiUnlocked,
  maxCustomMultiplier,
  multiplierUnlockHintKey,
  nextSlotHintKey,
  unlockedMultipliers,
} from '../utils/unlocks';

type Props = NativeStackScreenProps<RootStackParamList, 'CreateGoal'>;

const DEADLINE_LABEL_KEY: Record<DeadlineUnit, string> = {
  weeks: 'create.deadlineWeeks',
  months: 'create.deadlineMonths',
  years: 'create.deadlineYears',
};

export default function CreateGoalScreen({ navigation, route }: Props) {
  const editingId = route.params?.goalId;
  const { refresh, settings, goals, achievements } = useApp();
  const { notify } = useDialog();
  const { colors } = useTheme();
  const { t, tp, locale, currency } = useI18n();
  const unlockedKeys = achievementKeySet(achievements);
  const allowedMultipliers = unlockedMultipliers(unlockedKeys);
  const customMax = maxCustomMultiplier(unlockedKeys);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('✈️');
  const [color, setColor] = useState(goalPalette[0]);
  const [limitN, setLimitN] = useState(String(MIN_LIMIT));
  const [multiplier, setMultiplier] = useState(1);
  const [customMultiplier, setCustomMultiplier] = useState('');
  const [vaultLocked, setVaultLocked] = useState(false);
  const [pinVisible, setPinVisible] = useState(false);
  const [pin, setPin] = useState('');
  const [pinHash, setPinHash] = useState<string | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [goalCurrency, setGoalCurrency] = useState(currency);
  const [deadlineN, setDeadlineN] = useState(editingId ? '' : '12');
  const [deadlineUnit, setDeadlineUnit] = useState<DeadlineUnit>('months');
  const [startedAt, setStartedAt] = useState<Date>(() => new Date());

  useEffect(() => {
    if (!editingId) return;
    repo.getGoal(editingId).then((goal) => {
      if (!goal) return;
      setName(goal.name);
      setIcon(goal.icon);
      setColor(goal.color);
      setLimitN(String(goal.limitN));
      setMultiplier(goal.multiplier);
      setVaultLocked(goal.vaultLocked);
      setPinHash(goal.pinHash);
      setGoalCurrency(goal.currency);
      if (goal.deadlineValue != null) setDeadlineN(String(goal.deadlineValue));
      if (goal.deadlineUnit) setDeadlineUnit(goal.deadlineUnit);
      setStartedAt(new Date(goal.createdAt));
    });
  }, [editingId]);

  const moneyCurrency = editingId ? goalCurrency : currency;
  const parsedLimit = Number(limitN);
  const parsedDeadline = Number(deadlineN);
  const deadlineLabel =
    Number.isInteger(parsedDeadline) && parsedDeadline >= 1
      ? `${parsedDeadline} ${tp(`deadline.${deadlineUnit}`, parsedDeadline)}`
      : null;
  const duePreview =
    deadlineLabel != null ? formatDateNumeric(dueDateKey(startedAt, parsedDeadline, deadlineUnit), locale) : null;
  const startPreview = formatDateNumeric(toDateKey(startedAt), locale);
  const effectiveMultiplier = customMultiplier ? Number(customMultiplier) || multiplier : multiplier;
  const target = useMemo(
    () => (parsedLimit >= MIN_LIMIT ? arithmeticTotal(parsedLimit, effectiveMultiplier) : 0),
    [parsedLimit, effectiveMultiplier],
  );

  useEffect(() => {
    if (pin.length === PIN_LENGTH && pinVisible) {
      hashPin(pin).then((hash) => {
        setPinHash(hash);
        setVaultLocked(true);
        setPinVisible(false);
        setPin('');
      });
    }
  }, [pin, pinVisible]);

  const save = async () => {
    if (!editingId && !canCreateGoal(goals, unlockedKeys)) {
      await notify({
        title: t('dash.vaultsFull'),
        message: t(nextSlotHintKey(unlockedKeys)),
      });
      return;
    }
    if (!name.trim()) {
      await notify({
        title: t('create.missingNameTitle'),
        message: t('create.missingName'),
      });
      return;
    }
    if (!Number.isInteger(parsedLimit) || parsedLimit < MIN_LIMIT) {
      await notify({
        title: t('create.badLimitTitle'),
        message: t('create.badLimit', { min: MIN_LIMIT }),
      });
      return;
    }
    if (!Number.isInteger(parsedDeadline) || parsedDeadline < 1) {
      if (!editingId || deadlineN.trim()) {
        await notify({
          title: t('create.badDeadlineTitle'),
          message: t('create.badDeadline'),
        });
        return;
      }
    }
    if (!effectiveMultiplier || effectiveMultiplier <= 0) {
      await notify({
        title: t('create.badMultTitle'),
        message: t('create.badMult'),
      });
      return;
    }
    if (!isCustomMultiplierAllowed(effectiveMultiplier, unlockedKeys)) {
      await notify({
        title: t('create.lockedTitle'),
        message:
          customMax == null
            ? t('create.lockedMult')
            : t('create.lockedMultMax', { max: customMax }),
      });
      return;
    }
    if (!isEmojiUnlocked(icon, unlockedKeys)) {
      await notify({
        title: t('create.emojiLockedTitle'),
        message: t('create.emojiLocked'),
      });
      return;
    }
    if (vaultLocked && !pinHash) {
      setPinVisible(true);
      return;
    }

    if (editingId) {
      await repo.updateGoal(editingId, {
        name: name.trim(),
        icon,
        color,
        vaultLocked,
        pinHash: vaultLocked ? pinHash : null,
        ...(Number.isInteger(parsedDeadline) && parsedDeadline >= 1
          ? { deadlineValue: parsedDeadline, deadlineUnit }
          : {}),
      });
    } else {
      await repo.createGoal({
        name: name.trim(),
        icon,
        color,
        limitN: parsedLimit,
        multiplier: effectiveMultiplier,
        currency: settings.currency,
        vaultLocked,
        pinHash: vaultLocked ? pinHash : null,
        viewMode: settings.defaultViewMode,
        deadlineValue: parsedDeadline,
        deadlineUnit,
      });
    }
    await refresh();
    navigation.goBack();
  };

  return (
    <View style={[styles.flex, { backgroundColor: colors.bg }]}>
      <KeyboardScreen contentContainerStyle={styles.content}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <Text style={[styles.fieldLabel, { color: colors.muted }]}>{t('create.name')}</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={t('create.namePlaceholder')}
            placeholderTextColor={colors.muted}
            style={[styles.fieldInput, { color: colors.ink }]}
          />
        </View>

        <LinearGradient colors={[color, colors.primaryDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.preview}>
          <Text style={styles.previewKicker}>{t('create.total')}</Text>
          <Text style={styles.previewValue}>{formatMoney(target, moneyCurrency, locale)}</Text>
          <View style={styles.previewMeta}>
            <View style={styles.previewPill}>
              <Text style={styles.previewPillText}>
                {t('create.cells', { count: parsedLimit >= MIN_LIMIT ? parsedLimit : MIN_LIMIT })}
              </Text>
            </View>
            <View style={styles.previewPill}>
              <Text style={styles.previewPillText}>× {effectiveMultiplier}</Text>
            </View>
            {deadlineLabel ? (
              <View style={styles.previewPill}>
                <Text style={styles.previewPillText}>{deadlineLabel}</Text>
              </View>
            ) : null}
          </View>
        </LinearGradient>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <Text style={[styles.cardTitle, { color: colors.ink }]}>{t('create.limit')}</Text>
          <Text style={[styles.help, { color: colors.muted }]}>
            {t('create.limitHelp', { min: MIN_LIMIT })}
          </Text>
          <TextInput
            value={limitN}
            onChangeText={setLimitN}
            keyboardType="number-pad"
            editable={!editingId}
            style={[
              styles.input,
              { backgroundColor: colors.surfaceMuted, borderColor: colors.line, color: colors.ink },
              editingId ? styles.disabled : null,
            ]}
          />

          <Text style={[styles.cardTitle, { color: colors.ink, marginTop: 8 }]}>{t('create.multiplier')}</Text>
          <View style={styles.multipliers}>
            {MULTIPLIER_PRESETS.map((value) => {
              const open = allowedMultipliers.includes(value);
              const selected = multiplier === value && !customMultiplier;
              return (
                <Pressable
                  key={value}
                  onPress={() => {
                    if (!open) {
                      notify({
                        title: t('create.lockedTitle'),
                        message: t(multiplierUnlockHintKey(value)),
                      });
                      return;
                    }
                    setMultiplier(value);
                    setCustomMultiplier('');
                  }}
                  disabled={!!editingId}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: colors.surfaceMuted,
                      borderColor: colors.line,
                    },
                    selected ? { backgroundColor: color, borderColor: color } : null,
                    editingId ? styles.disabled : null,
                    !open ? styles.disabled : null,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: selected ? '#fff' : colors.ink },
                    ]}
                  >
                    x{value}
                  </Text>
                  {!open ? (
                    <View style={[styles.lock, { backgroundColor: colors.surface }]}>
                      <Text style={[styles.lockMark, { color: colors.inkSoft }]}>•</Text>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
          <TextInput
            value={customMultiplier}
            onChangeText={(text) => {
              const normalized = text.replace(',', '.');
              if (normalized === '' || normalized === '.') {
                setCustomMultiplier(text);
                return;
              }
              if (!/^\d*\.?\d*$/.test(normalized)) return;
              const parsed = Number(normalized);
              if (Number.isFinite(parsed) && parsed > 0 && !isCustomMultiplierAllowed(parsed, unlockedKeys)) {
                notify({
                  title: t('create.lockedTitle'),
                  message:
                    customMax == null
                      ? t('create.lockedMult')
                      : t('create.lockedMultMax', { max: customMax }),
                });
                return;
              }
              setCustomMultiplier(normalized);
            }}
            placeholder={customMax == null ? t('create.otherMult') : t('create.otherMultMax', { max: customMax })}
            placeholderTextColor={colors.muted}
            keyboardType="decimal-pad"
            editable={!editingId}
            style={[
              styles.input,
              { backgroundColor: colors.surfaceMuted, borderColor: colors.line, color: colors.ink },
              editingId ? styles.disabled : null,
            ]}
          />
          <Text style={[styles.help, { color: colors.muted }]}>
            {t('create.cellValue', {
              one: formatMoney(effectiveMultiplier, moneyCurrency, locale),
              cell: parsedLimit || MIN_LIMIT,
              last: formatMoney((parsedLimit || MIN_LIMIT) * effectiveMultiplier, moneyCurrency, locale),
            })}
          </Text>
          <Text style={[styles.help, { color: colors.muted }]}>
            {t('create.currencyNote', { currency: moneyCurrency })}
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <Text style={[styles.cardTitle, { color: colors.ink }]}>{t('create.deadline')}</Text>
          <Text style={[styles.help, { color: colors.muted }]}>{t('create.deadlineHelp')}</Text>
          <View style={styles.deadlineRow}>
            <TextInput
              value={deadlineN}
              onChangeText={setDeadlineN}
              keyboardType="number-pad"
              style={[
                styles.input,
                styles.deadlineInput,
                { backgroundColor: colors.surfaceMuted, borderColor: colors.line, color: colors.ink },
              ]}
            />
            <View style={styles.deadlineUnits}>
              {DEADLINE_UNITS.map((unit) => {
                const selected = deadlineUnit === unit;
                return (
                  <Pressable
                    key={unit}
                    onPress={() => setDeadlineUnit(unit)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: colors.surfaceMuted,
                        borderColor: colors.line,
                        paddingHorizontal: 4,
                      },
                      selected ? { backgroundColor: color, borderColor: color } : null,
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={[styles.chipText, styles.deadlineChipText, { color: selected ? '#fff' : colors.ink }]}
                    >
                      {t(DEADLINE_LABEL_KEY[unit])}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          {deadlineLabel && duePreview ? (
            <>
              <Text style={[styles.help, { color: colors.inkSoft }]}>
                {t('create.deadlineResult', { duration: deadlineLabel })}
              </Text>
              <Text style={[styles.help, { color: colors.muted }]}>
                {t('create.startDate', { date: startPreview })}
                {'  ·  '}
                {t('create.dueDate', { date: duePreview })}
              </Text>
            </>
          ) : null}
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <Text style={[styles.cardTitle, { color: colors.ink }]}>{t('create.visual')}</Text>
          <Pressable onPress={() => setEmojiOpen((open) => !open)} style={styles.emojiToggle}>
            <Text style={[styles.emojiToggleLabel, { color: colors.ink }]}>
              {emojiOpen ? t('create.hideEmojis') : t('create.showEmojis')}
            </Text>
            <View style={styles.emojiToggleRight}>
              <View style={[styles.emojiPreview, { backgroundColor: colors.surfaceMuted, borderColor: colors.line }]}>
                <GoalGlyph value={icon} size={20} color={color} />
              </View>
              <Text style={[styles.emojiChevron, { color: colors.muted }]}>{emojiOpen ? '▴' : '▾'}</Text>
            </View>
          </Pressable>
          {emojiOpen ? (
            <>
              <Text style={[styles.help, { color: colors.muted }]}>
                {t('create.emojiHelp')}
              </Text>
              <IconPicker
                value={icon}
                color={color}
                unlockedKeys={unlockedKeys}
                onChange={setIcon}
                onLockedPress={(unlockKey) => {
                  notify({
                    title: t('create.emojiLockedTitle'),
                    message: t('create.emojiNeed', { medal: t(`medal.${unlockKey}.title`) }),
                  });
                }}
              />
            </>
          ) : null}
          <Text style={[styles.help, { color: colors.muted, marginTop: emojiOpen ? 8 : 0 }]}>
            {t('create.colorHelp')}
          </Text>
          <ColorPicker
            value={color}
            unlockedKeys={unlockedKeys}
            onChange={setColor}
            onLockedPress={(unlockKey) => {
              notify({
                title: t('create.colorLockedTitle'),
                message: t('create.colorNeed', { medal: t(`medal.${unlockKey}.title`) }),
              });
            }}
          />
        </View>

        <View style={[styles.card, styles.vault, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <View style={styles.flex}>
            <Text style={[styles.cardTitle, { color: colors.ink }]}>{t('create.vault')}</Text>
            <Text style={[styles.help, { color: colors.muted }]}>
              {t('create.vaultHelp')}
            </Text>
          </View>
          <Switch
            value={vaultLocked}
            onValueChange={(next) => {
              if (next) setPinVisible(true);
              else {
                setVaultLocked(false);
                setPinHash(null);
              }
            }}
            trackColor={{ true: colors.primary }}
          />
        </View>

        <PrimaryButton title={editingId ? t('create.save') : t('create.create')} onPress={save} />
      </KeyboardScreen>
      <PinModal
        visible={pinVisible}
        title={t('create.pinTitle')}
        subtitle={t('create.pinSubtitle')}
        value={pin}
        onChange={setPin}
        onCancel={() => {
          setPinVisible(false);
          setPin('');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 20, gap: 14, paddingBottom: 40 },
  card: {
    borderRadius: radii.lg,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    ...shadow.card,
  },
  fieldLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5, textTransform: 'uppercase' },
  fieldInput: { fontSize: 18, fontWeight: '700', padding: 0 },
  cardTitle: { fontWeight: '800', fontSize: 16 },
  input: {
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: 14,
    minHeight: 50,
    fontSize: 16,
    fontWeight: '700',
  },
  disabled: { opacity: 0.55 },
  help: { fontSize: 13, lineHeight: 18 },
  multipliers: { flexDirection: 'row', gap: 6 },
  deadlineRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  deadlineInput: { width: 72, textAlign: 'center', paddingHorizontal: 8 },
  deadlineUnits: { flex: 1, flexDirection: 'row', gap: 6 },
  deadlineChipText: { fontSize: 11 },
  chip: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 9,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: { fontWeight: '800', fontSize: 13 },
  lockMark: { fontSize: 10, fontWeight: '800', lineHeight: 12 },
  lock: {
    position: 'absolute',
    right: 3,
    top: 3,
    width: 14,
    height: 14,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  emojiToggleLabel: { fontWeight: '700', fontSize: 15 },
  emojiToggleRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  emojiChevron: { fontSize: 16, fontWeight: '800' },
  emojiPreview: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  preview: {
    borderRadius: radii.xl,
    paddingVertical: 22,
    paddingHorizontal: 20,
    gap: 6,
    ...shadow.card,
  },
  previewKicker: { color: '#FFFFFFCC', fontWeight: '700', letterSpacing: 0.4 },
  previewValue: { fontSize: 34, fontWeight: '800', color: '#fff' },
  previewMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  previewPill: {
    backgroundColor: '#FFFFFF22',
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  previewPillText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  vault: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
