import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import KeyboardScreen from '../components/KeyboardScreen';
import PrimaryButton from '../components/PrimaryButton';
import { WEEKDAYS } from '../constants';
import { useApp } from '../context/AppContext';
import { useDialog } from '../context/DialogContext';
import { useTheme } from '../context/ThemeContext';
import * as repo from '../db/repository';
import { useI18n } from '../i18n/useI18n';
import { radii } from '../theme';
import { syncReminders } from '../utils/notifications';

function onlyDigits(value: string, max: number) {
  return value.replace(/\D/g, '').slice(0, max);
}

export default function RemindersConfigScreen() {
  const { settings, refresh } = useApp();
  const { colors } = useTheme();
  const { notify } = useDialog();
  const { t } = useI18n();
  const [enabled, setEnabled] = useState(settings.reminderEnabled);
  const [days, setDays] = useState(settings.reminderDays);
  const [hourText, setHourText] = useState(String(settings.reminderHour).padStart(2, '0'));
  const [minuteText, setMinuteText] = useState(String(settings.reminderMinute).padStart(2, '0'));

  const toggleDay = (day: number) => {
    setDays((current) => (current.includes(day) ? current.filter((item) => item !== day) : [...current, day]));
  };

  const save = async () => {
    if (enabled && days.length === 0) {
      await notify({ title: t('remind.pickDaysTitle'), message: t('remind.pickDays') });
      return;
    }
    const hour = Number(hourText);
    const minute = Number(minuteText);
    if (
      hourText.trim() === '' ||
      minuteText.trim() === '' ||
      !Number.isInteger(hour) ||
      !Number.isInteger(minute) ||
      hour < 0 ||
      hour > 23 ||
      minute < 0 ||
      minute > 59
    ) {
      await notify({ title: t('remind.badTimeTitle'), message: t('remind.badTime') });
      return;
    }
    const next = {
      ...settings,
      reminderEnabled: enabled,
      reminderDays: days,
      reminderHour: hour,
      reminderMinute: minute,
    };
    const allowed = await syncReminders(next);
    if (enabled && !allowed) {
      await notify({
        title: t('remind.deniedTitle'),
        message: t('remind.denied'),
      });
      return;
    }
    await repo.saveSettings(next);
    await refresh();
    await notify({
      title: t('remind.savedTitle'),
      message: enabled
        ? t('remind.scheduled', { time: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}` })
        : t('remind.off'),
    });
  };

  return (
    <KeyboardScreen contentContainerStyle={styles.content}>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <View style={styles.switchRow}>
          <Text style={[styles.title, { color: colors.ink }]}>{t('remind.enable')}</Text>
          <Switch value={enabled} onValueChange={setEnabled} trackColor={{ true: colors.primary }} />
        </View>
        <Text style={{ color: colors.inkSoft, marginTop: 6 }}>{t('remind.hint')}</Text>
      </View>
      <View style={styles.days}>
        {WEEKDAYS.map((day) => {
          const active = days.includes(day.expo);
          return (
            <Pressable
              key={day.expo}
              onPress={() => toggleDay(day.expo)}
              style={[
                styles.chip,
                { backgroundColor: active ? colors.azure : colors.surface, borderColor: active ? colors.azure : colors.line },
              ]}
            >
              <Text style={{ color: active ? colors.white : colors.ink, fontWeight: '800' }}>{t(`weekday.${day.expo}`)}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={[styles.label, { color: colors.ink }]}>{t('remind.time')}</Text>
      <View style={[styles.timeCard, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        <TextInput
          value={hourText}
          onChangeText={(value) => setHourText(onlyDigits(value, 2))}
          onBlur={() => {
            if (hourText === '') return;
            const hour = Math.min(23, Number(hourText));
            if (Number.isInteger(hour)) setHourText(String(hour).padStart(2, '0'));
          }}
          keyboardType="number-pad"
          maxLength={2}
          placeholder="09"
          placeholderTextColor={colors.muted}
          style={[styles.timeInput, { color: colors.ink, backgroundColor: colors.surfaceMuted }]}
        />
        <Text style={[styles.colon, { color: colors.ink }]}>:</Text>
        <TextInput
          value={minuteText}
          onChangeText={(value) => setMinuteText(onlyDigits(value, 2))}
          onBlur={() => {
            if (minuteText === '') return;
            const minute = Math.min(59, Number(minuteText));
            if (Number.isInteger(minute)) setMinuteText(String(minute).padStart(2, '0'));
          }}
          keyboardType="number-pad"
          maxLength={2}
          placeholder="30"
          placeholderTextColor={colors.muted}
          style={[styles.timeInput, { color: colors.ink, backgroundColor: colors.surfaceMuted }]}
        />
      </View>
      <Text style={[styles.hint, { color: colors.muted }]}>{t('remind.timeHint')}</Text>
      <PrimaryButton title={t('remind.save')} onPress={save} />
    </KeyboardScreen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12, paddingBottom: 40 },
  card: { borderRadius: radii.lg, padding: 16 },
  title: { fontWeight: '800', fontSize: 16 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: radii.pill, borderWidth: 1.5 },
  label: { fontWeight: '800' },
  timeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    padding: 16,
  },
  timeInput: {
    width: 88,
    height: 72,
    borderRadius: radii.md,
    textAlign: 'center',
    fontSize: 32,
    fontWeight: '800',
  },
  colon: { fontSize: 32, fontWeight: '800', marginBottom: 4 },
  hint: { fontWeight: '600', textAlign: 'center' },
});
