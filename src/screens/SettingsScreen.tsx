import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Notifications from 'expo-notifications';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppBrand from '../components/AppBrand';
import Avatar from '../components/Avatar';
import MenuRow from '../components/MenuRow';
import { useApp } from '../context/AppContext';
import { useDialog } from '../context/DialogContext';
import { useTheme } from '../context/ThemeContext';
import * as repo from '../db/repository';
import { LANGUAGES } from '../i18n/strings';
import { useI18n } from '../i18n/useI18n';
import type { RootStackParamList, TabParamList } from '../navigation/RootNavigator';
import { radii } from '../theme';

type SettingsNav = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList, 'Settings'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export default function SettingsScreen() {
  const navigation = useNavigation<SettingsNav>();
  const { profile, goals, refresh, wallet } = useApp();
  const { confirm } = useDialog();
  const { colors } = useTheme();
  const { t, language, currency } = useI18n();
  const archived = goals.filter((goal) => goal.completedAt).length;
  const fullName = `${profile?.firstName ?? ''} ${profile?.lastName ?? ''}`.trim();
  const languageLabel = LANGUAGES.find((item) => item.id === language)?.native ?? 'Português';

  const removeConfiguration = async () => {
    const ok = await confirm({
      title: t('settings.removeTitle'),
      message: t('settings.removeMessage'),
      confirmLabel: t('settings.removeConfirm'),
      tone: 'danger',
    });
    if (!ok) return;
    await repo.clearConfiguration();
    await Notifications.cancelAllScheduledNotificationsAsync();
    await refresh();
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <SafeAreaView edges={['top']} style={styles.safe}>
        <View style={styles.topBar}>
          <Text style={[styles.screenTitle, { color: colors.ink }]}>{t('settings.title')}</Text>
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Pressable
            onPress={() => navigation.navigate('EditProfile')}
            style={({ pressed }) => [
              styles.profileRow,
              { backgroundColor: colors.surface, borderColor: colors.line },
              pressed && { opacity: 0.88 },
            ]}
          >
            <Avatar profile={profile} size={64} />
            <View style={styles.profileCopy}>
              <Text style={[styles.fullName, { color: colors.ink }]} numberOfLines={1}>
                {fullName || t('settings.profile')}
              </Text>
              <Text style={[styles.wallet, { color: colors.primaryDeep }]}>{wallet?.number ?? '—'}</Text>
              <Text style={[styles.profileHint, { color: colors.muted }]}>{t('settings.editProfile')}</Text>
            </View>
            <Text style={[styles.chevron, { color: colors.muted }]}>›</Text>
          </Pressable>

          <Text style={[styles.section, { color: colors.muted }]}>{t('settings.app')}</Text>
          <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.line }]}>
            <MenuRow label={t('settings.locale')} value={`${languageLabel} · ${currency}`} onPress={() => navigation.navigate('LocaleConfig')} />
            <MenuRow label={t('settings.reminders')} onPress={() => navigation.navigate('RemindersConfig')} />
            <MenuRow label={t('settings.theme')} onPress={() => navigation.navigate('ThemeConfig')} />
            <MenuRow label={t('settings.preferences')} last onPress={() => navigation.navigate('Preferences')} />
          </View>

          <Text style={[styles.section, { color: colors.muted }]}>{t('settings.data')}</Text>
          <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.line }]}>
            <MenuRow
              label={t('settings.history')}
              onPress={() => navigation.navigate('History')}
              badge={archived > 0 ? String(archived) : undefined}
            />
            <MenuRow label={t('settings.about')} last onPress={() => navigation.navigate('About')} />
          </View>

          <Text style={[styles.section, { color: colors.muted }]}>{t('settings.account')}</Text>
          <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.line }]}>
            <MenuRow label={t('settings.remove')} danger last onPress={removeConfiguration} />
          </View>

          <View style={styles.footer}>
            <AppBrand size={13} color={colors.muted} textStyle={styles.footerText} />
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  topBar: {
    paddingHorizontal: 22,
    paddingTop: 6,
    paddingBottom: 10,
  },
  screenTitle: { fontSize: 28, fontWeight: '800' },
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginBottom: 8,
  },
  profileCopy: { flex: 1, gap: 3 },
  fullName: { fontSize: 18, fontWeight: '800' },
  wallet: { fontSize: 15, fontWeight: '800', letterSpacing: 0.6 },
  profileHint: { fontSize: 13, fontWeight: '600' },
  chevron: { fontSize: 22, fontWeight: '400' },
  section: {
    marginTop: 22,
    marginBottom: 8,
    marginLeft: 4,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  group: {
    borderRadius: radii.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  footer: {
    marginTop: 28,
    alignItems: 'center',
  },
  footerText: { fontWeight: '700', fontSize: 13 },
});
