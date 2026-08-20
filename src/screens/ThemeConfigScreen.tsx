import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useColorScheme, View } from 'react-native';
import PrimaryButton from '../components/PrimaryButton';
import { useApp } from '../context/AppContext';
import { useDialog } from '../context/DialogContext';
import { useTheme } from '../context/ThemeContext';
import * as repo from '../db/repository';
import { useI18n } from '../i18n/useI18n';
import { palettes, radii, shadow } from '../theme';
import type { ThemeId } from '../types';

const THEME_IDS: ThemeId[] = ['system', 'light', 'dark'];

export default function ThemeConfigScreen() {
  const { settings, refresh } = useApp();
  const { colors } = useTheme();
  const { notify } = useDialog();
  const { t } = useI18n();
  const scheme = useColorScheme();
  const [theme, setTheme] = useState<ThemeId>(settings.theme);

  const save = async () => {
    await repo.saveSettings({ ...settings, theme });
    await refresh();
    await notify({ title: t('settings.theme'), message: t('theme.saved') });
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.content}>
      {THEME_IDS.map((id) => {
        const active = theme === id;
        const preview = id === 'system' ? palettes[scheme === 'dark' ? 'dark' : 'light'] : palettes[id];
        return (
          <Pressable
            key={id}
            onPress={() => setTheme(id)}
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: active ? preview.primary : colors.line },
            ]}
          >
            <View style={styles.row}>
              {id === 'system' ? (
                <>
                  {palettes.light.hero.slice(0, 2).map((tone) => (
                    <View key={`l-${tone}`} style={[styles.swatch, { backgroundColor: tone }]} />
                  ))}
                  {palettes.dark.hero.slice(0, 2).map((tone) => (
                    <View key={`d-${tone}`} style={[styles.swatch, { backgroundColor: tone }]} />
                  ))}
                </>
              ) : (
                preview.hero.map((tone) => (
                  <View key={tone} style={[styles.swatch, { backgroundColor: tone }]} />
                ))
              )}
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { color: colors.ink }]}>{t(`theme.${id}`)}</Text>
                <Text style={{ color: colors.inkSoft }}>{t(`theme.${id}Detail`)}</Text>
              </View>
            </View>
          </Pressable>
        );
      })}
      <PrimaryButton title={t('theme.apply')} onPress={save} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12, paddingBottom: 40 },
  card: { borderRadius: radii.lg, padding: 16, borderWidth: 1.5, ...shadow.card },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  swatch: { width: 14, height: 36, borderRadius: 8 },
  title: { fontWeight: '800' },
});
