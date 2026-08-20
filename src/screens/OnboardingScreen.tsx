import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppBrand from '../components/AppBrand';
import { ProfileDetailsFields, ProfilePhotoFields } from '../components/ProfileForm';
import PrimaryButton from '../components/PrimaryButton';
import ScreenBackdrop from '../components/ScreenBackdrop';
import WaveHeader from '../components/WaveHeader';
import { useApp } from '../context/AppContext';
import { useDialog } from '../context/DialogContext';
import { useTheme } from '../context/ThemeContext';
import * as repo from '../db/repository';
import { LANGUAGES } from '../i18n/strings';
import { useI18n } from '../i18n/useI18n';
import { useProfileDraft } from '../hooks/useProfileDraft';
import type { Language } from '../types';
import { radii } from '../theme';

const STEPS = 3;

export default function OnboardingScreen() {
  const { refresh } = useApp();
  const { notify } = useDialog();
  const { colors } = useTheme();
  const { t } = useI18n();
  const draft = useProfileDraft();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  const goNext = async () => {
    if (step === 1 && !draft.detailsReady) {
      await notify({
        title: t('onboard.incompleteTitle'),
        message: t('onboard.incompleteMessage'),
      });
      return;
    }
    if (step === 2) {
      if (saving) return;
      setSaving(true);
      const ok = await draft.save();
      setSaving(false);
      if (ok) await refresh();
      return;
    }
    setStep((current) => current + 1);
  };

  const footerLabel = step === 2 ? t('onboard.start') : t('onboard.continue');

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <ScreenBackdrop />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          {step === 0 ? (
            <WelcomeStep />
          ) : (
            <View style={styles.flex}>
              <View style={styles.topBar}>
                <Pressable onPress={() => setStep((current) => current - 1)} hitSlop={12} style={styles.backBtn}>
                  <Text style={[styles.backMark, { color: colors.ink }]}>‹</Text>
                </Pressable>
                <StepDots current={step} colors={colors} />
                <View style={styles.backBtn} />
              </View>
              <ScrollView
                style={styles.flex}
                contentContainerStyle={styles.form}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                automaticallyAdjustKeyboardInsets
                showsVerticalScrollIndicator={false}
              >
                {step === 1 ? (
                  <>
                    <Text style={[styles.kicker, { color: colors.primary }]}>{t('onboard.step2')}</Text>
                    <Text style={[styles.title, { color: colors.ink }]}>{t('onboard.profile')}</Text>
                    <ProfileDetailsFields draft={draft} />
                  </>
                ) : (
                  <>
                    <Text style={[styles.kicker, { color: colors.primary }]}>{t('onboard.step3')}</Text>
                    <Text style={[styles.title, { color: colors.ink }]}>{t('onboard.photo')}</Text>
                    <ProfilePhotoFields draft={draft} />
                  </>
                )}
              </ScrollView>
            </View>
          )}
          <View style={[styles.footer, step > 0 ? { borderTopColor: colors.line, borderTopWidth: 1 } : null]}>
            <PrimaryButton title={footerLabel} onPress={goNext} disabled={saving} />
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

function WelcomeStep() {
  const { colors } = useTheme();
  const { t, language } = useI18n();
  const { settings, refresh } = useApp();

  const setLanguage = async (next: Language) => {
    if (next === language) return;
    await repo.saveSettings({ ...settings, language: next });
    await refresh();
  };

  return (
    <View style={styles.flex}>
      <WaveHeader height={240}>
        <View style={styles.welcomeHero}>
          <View style={styles.logoWrap}>
            <LinearGradient colors={[colors.gold, colors.primary]} style={styles.logo}>
              <Text style={styles.logoLetter}>P</Text>
            </LinearGradient>
          </View>
        </View>
      </WaveHeader>
      <View style={styles.welcomeCopy}>
        <Text style={[styles.kicker, { color: colors.primary }]}>{t('onboard.hi')}</Text>
        <View style={styles.welcomeTitleRow}>
          <Text style={[styles.welcomeTitle, { color: colors.ink }]}>{t('onboard.welcome')}</Text>
          <AppBrand size={28} color={colors.ink} />
        </View>
        <Text style={[styles.lead, { color: colors.inkSoft }]}>{t('onboard.lead')}</Text>
        <View style={styles.langRow}>
          {LANGUAGES.map((item) => {
            const active = language === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => setLanguage(item.id)}
                style={[
                  styles.langChip,
                  {
                    backgroundColor: active ? colors.primarySoft : colors.surfaceMuted,
                    borderColor: active ? colors.primary : colors.line,
                  },
                ]}
              >
                <Text style={[styles.langChipText, { color: active ? colors.primaryDeep : colors.ink }]}>
                  {item.native}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={[styles.langHint, { color: colors.muted }]}>{t('onboard.languageHint')}</Text>
        <StepDots current={0} colors={colors} />
      </View>
    </View>
  );
}

function StepDots({
  current,
  colors,
}: {
  current: number;
  colors: { primary: string; line: string };
}) {
  return (
    <View style={styles.dots}>
      {Array.from({ length: STEPS }).map((_, index) => (
        <View
          key={index}
          style={[
            styles.dot,
            { backgroundColor: index === current ? colors.primary : colors.line },
            index === current && styles.dotOn,
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  flex: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingTop: 4,
    minHeight: 44,
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  backMark: { fontSize: 32, fontWeight: '400', marginTop: -2 },
  form: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, gap: 8 },
  kicker: { fontWeight: '800' },
  title: { fontSize: 32, fontWeight: '800', marginBottom: 10 },
  lead: { lineHeight: 22, marginBottom: 8, fontWeight: '600' },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  welcomeHero: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 36 },
  logoWrap: {
    borderWidth: 4,
    borderColor: '#fff',
    borderRadius: 999,
  },
  logo: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoLetter: { color: '#fff', fontSize: 42, fontWeight: '800' },
  welcomeCopy: { paddingHorizontal: 24, gap: 8, marginTop: -8, flex: 1 },
  welcomeTitleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  welcomeTitle: { fontSize: 34, fontWeight: '800' },
  langRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  langChip: {
    borderWidth: 1.5,
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  langChipText: { fontWeight: '800', fontSize: 13 },
  langHint: { fontSize: 12, fontWeight: '600', lineHeight: 18 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 10 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotOn: { width: 22 },
});
