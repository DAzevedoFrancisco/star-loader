import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { APP_NAME } from '../constants';
import { LOCALE_BY_LANGUAGE, translate } from '../i18n/strings';
import type { AppSettings } from '../types';
import { getReminderHint } from '../db/repository';
import { formatMoney } from './money';

try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
} catch {
  // Native notifications module may be unavailable during startup.
}

async function ensurePermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

export async function syncReminders(settings: AppSettings): Promise<boolean> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!settings.reminderEnabled || settings.reminderDays.length === 0) return true;
  if (!(await ensurePermission())) return false;

  const language = settings.language ?? 'pt';
  const locale = LOCALE_BY_LANGUAGE[language];
  const hint = await getReminderHint();
  const body = hint
    ? translate(language, 'notify.hint', {
        cell: hint.cell,
        name: hint.name,
        money: formatMoney(hint.value, hint.currency, locale),
      })
    : translate(language, 'notify.generic');

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('reminders', {
      name: translate(language, 'notify.channel'),
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const uniqueDays = [...new Set(settings.reminderDays)];
  const isEveryDay = uniqueDays.length === 7;

  if (isEveryDay) {
    await Notifications.scheduleNotificationAsync({
      content: { title: `🍃 ${APP_NAME}`, body, sound: false },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: settings.reminderHour,
        minute: settings.reminderMinute,
      },
    });
    return true;
  }

  for (const weekday of uniqueDays) {
    await Notifications.scheduleNotificationAsync({
      content: { title: `🍃 ${APP_NAME}`, body, sound: false },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday,
        hour: settings.reminderHour,
        minute: settings.reminderMinute,
      },
    });
  }

  return true;
}
