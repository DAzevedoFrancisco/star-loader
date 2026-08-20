import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import PrimaryButton from '../components/PrimaryButton';
import { useApp } from '../context/AppContext';
import { useDialog } from '../context/DialogContext';
import { useTheme } from '../context/ThemeContext';
import * as repo from '../db/repository';
import { useI18n } from '../i18n/useI18n';
import { radii, shadow } from '../theme';
import type { ViewMode } from '../types';

export default function PreferencesScreen() {
  const { settings, refresh } = useApp();
  const { colors } = useTheme();
  const { notify } = useDialog();
  const { t } = useI18n();
  const [haptics, setHaptics] = useState(settings.haptics);
  const [showDailyHint, setShowDailyHint] = useState(settings.showDailyHint);
  const [defaultViewMode, setDefaultViewMode] = useState<ViewMode>(settings.defaultViewMode);

  const save = async () => {
    await repo.saveSettings({ ...settings, haptics, showDailyHint, defaultViewMode });
    await refresh();
    await notify({ title: t('nav.preferences'), message: t('pref.saved') });
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.content}>
      <Text style={[styles.section, { color: colors.muted }]}>{t('pref.hapticsSection')}</Text>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.ink }]}>{t('pref.haptics')}</Text>
            <Text style={[styles.detail, { color: colors.inkSoft }]}>{t('pref.hapticsHint')}</Text>
          </View>
          <Switch value={haptics} onValueChange={setHaptics} trackColor={{ true: colors.primary }} />
        </View>
      </View>

      <Text style={[styles.section, { color: colors.muted }]}>{t('pref.homeSection')}</Text>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.ink }]}>{t('pref.hint')}</Text>
            <Text style={[styles.detail, { color: colors.inkSoft }]}>{t('pref.hintDetail')}</Text>
          </View>
          <Switch value={showDailyHint} onValueChange={setShowDailyHint} trackColor={{ true: colors.primary }} />
        </View>
      </View>

      <Text style={[styles.section, { color: colors.muted }]}>{t('pref.newGoals')}</Text>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <Text style={[styles.title, { color: colors.ink }]}>{t('pref.view')}</Text>
        <Text style={[styles.detail, { color: colors.inkSoft, marginTop: 4 }]}>{t('pref.viewHint')}</Text>
        <View style={styles.modes}>
          {([
            { id: 'grid' as const, label: t('pref.grid'), hint: t('pref.gridHint') },
            { id: 'list' as const, label: t('pref.list'), hint: t('pref.listHint') },
          ]).map((item) => {
            const active = defaultViewMode === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => setDefaultViewMode(item.id)}
                style={[
                  styles.mode,
                  {
                    backgroundColor: active ? colors.primarySoft : colors.surfaceMuted,
                    borderColor: active ? colors.primary : 'transparent',
                  },
                ]}
              >
                <Text style={[styles.modeLabel, { color: active ? colors.primaryDeep : colors.ink }]}>{item.label}</Text>
                <Text style={[styles.modeHint, { color: colors.inkSoft }]}>{item.hint}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <PrimaryButton title={t('pref.save')} onPress={save} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12, paddingBottom: 40 },
  section: { fontWeight: '800', fontSize: 12, letterSpacing: 0.6, textTransform: 'uppercase', marginTop: 6 },
  card: { borderRadius: radii.lg, padding: 16, ...shadow.card },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontWeight: '800', fontSize: 16 },
  detail: { marginTop: 4, lineHeight: 20 },
  modes: { flexDirection: 'row', gap: 10, marginTop: 14 },
  mode: {
    flex: 1,
    borderRadius: radii.md,
    borderWidth: 1.5,
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  modeLabel: { fontWeight: '800' },
  modeHint: { marginTop: 4, fontSize: 12, fontWeight: '600' },
});
