import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import AppBrand from '../components/AppBrand';
import ScreenBackdrop from '../components/ScreenBackdrop';
import { APP_AUTHOR, APP_NAME, SUPPORT_EMAIL } from '../constants';
import { useDialog } from '../context/DialogContext';
import { useTheme } from '../context/ThemeContext';
import { useI18n } from '../i18n/useI18n';
import { radii } from '../theme';

export default function AboutScreen() {
  const { colors } = useTheme();
  const { notify } = useDialog();
  const { t } = useI18n();

  const openMail = async () => {
    try {
      await Linking.openURL(`mailto:${SUPPORT_EMAIL}`);
    } catch {
      await notify({ title: 'Email', message: SUPPORT_EMAIL });
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <ScreenBackdrop />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <AppBrand size={28} color={colors.primaryDeep} />
        <Text style={[styles.tagline, { color: colors.inkSoft }]}>{t('about.tagline')}</Text>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <Text style={[styles.body, { color: colors.ink }]}>{t('about.p1', { app: APP_NAME })}</Text>
          <Text style={[styles.body, { color: colors.inkSoft }]}>{t('about.p2')}</Text>
          <Text style={[styles.body, { color: colors.inkSoft }]}>{t('about.p3')}</Text>
        </View>

        <Text style={[styles.section, { color: colors.muted }]}>{t('about.contact')}</Text>
        <Pressable
          onPress={openMail}
          style={[styles.mailCard, { backgroundColor: colors.surface, borderColor: colors.line }]}
        >
          <Text style={[styles.mailLabel, { color: colors.inkSoft }]}>{t('about.mail')}</Text>
          <Text style={[styles.mail, { color: colors.primaryDeep }]}>{SUPPORT_EMAIL}</Text>
        </Pressable>

        <Text style={[styles.signature, { color: colors.muted }]}>{t('about.signature', { name: APP_AUTHOR })}</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 20, paddingBottom: 40, gap: 12 },
  tagline: { fontSize: 15, fontWeight: '600', marginTop: -4, marginBottom: 4 },
  card: {
    borderRadius: radii.md,
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  body: { fontSize: 15, lineHeight: 23, fontWeight: '500' },
  section: { fontWeight: '800', fontSize: 12, letterSpacing: 0.6, textTransform: 'uppercase', marginTop: 8 },
  mailCard: {
    borderRadius: radii.md,
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  mailLabel: { lineHeight: 21, fontWeight: '500', fontSize: 14 },
  mail: { fontSize: 15, fontWeight: '700' },
  signature: {
    textAlign: 'center',
    marginTop: 16,
    fontSize: 13,
    fontWeight: '600',
  },
});
