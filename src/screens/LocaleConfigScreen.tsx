import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import * as repo from '../db/repository';
import { useI18n } from '../i18n/useI18n';
import { CURRENCIES, LANGUAGES } from '../i18n/strings';
import type { Language } from '../types';
import { radii } from '../theme';

export default function LocaleConfigScreen() {
  const { settings, refresh } = useApp();
  const { colors } = useTheme();
  const { t, language } = useI18n();

  const save = async (patch: { language?: Language; currency?: string }) => {
    await repo.saveSettings({ ...settings, ...patch });
    await refresh();
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.content}>
      <Text style={[styles.section, { color: colors.muted }]}>{t('locale.language')}</Text>
      <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        {LANGUAGES.map((item, index) => {
          const active = settings.language === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => save({ language: item.id })}
              style={[
                styles.row,
                index < LANGUAGES.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
              ]}
            >
              <Text style={[styles.label, { color: colors.ink }]}>{item.native}</Text>
              <Text style={[styles.mark, { color: active ? colors.primary : colors.line }]}>{active ? '●' : '○'}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.section, { color: colors.muted }]}>{t('locale.currency')}</Text>
      <Text style={[styles.hint, { color: colors.inkSoft }]}>{t('locale.currencyHint')}</Text>
      <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        {CURRENCIES.map((item, index) => {
          const active = settings.currency === item.code;
          return (
            <Pressable
              key={item.code}
              onPress={() => save({ currency: item.code })}
              style={[
                styles.row,
                index < CURRENCIES.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
              ]}
            >
              <Text style={[styles.code, { color: colors.ink }]}>{item.code}</Text>
              <Text style={[styles.label, { color: colors.inkSoft }]}>{item.name[language]}</Text>
              <Text style={[styles.mark, { color: active ? colors.primary : colors.line }]}>{active ? '●' : '○'}</Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 40 },
  section: {
    fontWeight: '800',
    fontSize: 12,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginTop: 8,
    marginBottom: 8,
    marginLeft: 4,
  },
  hint: { fontSize: 13, lineHeight: 19, marginBottom: 10, marginHorizontal: 4 },
  group: { borderRadius: radii.md, borderWidth: 1, overflow: 'hidden', marginBottom: 12 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    minHeight: 52,
    gap: 10,
  },
  code: { fontWeight: '800', width: 48 },
  label: { flex: 1, fontSize: 16, fontWeight: '600' },
  mark: { fontSize: 14, fontWeight: '800' },
});
