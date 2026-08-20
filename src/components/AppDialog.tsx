import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { ACHIEVEMENTS } from '../constants';
import { useTheme } from '../context/ThemeContext';
import { useI18n } from '../i18n/useI18n';
import { medalColors, radii, shadow } from '../theme';

export type DialogTone = 'primary' | 'danger';

export type DialogView =
  | {
      kind: 'confirm';
      title: string;
      message: string;
      confirmLabel: string;
      cancelLabel: string;
      tone: DialogTone;
      icon?: keyof typeof Ionicons.glyphMap;
    }
  | {
      kind: 'notify';
      title: string;
      message: string;
      confirmLabel: string;
      icon?: keyof typeof Ionicons.glyphMap;
    }
  | {
      kind: 'medal';
      keys: string[];
    };

type Props = {
  dialog: DialogView | null;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function AppDialog({ dialog, onConfirm, onCancel }: Props) {
  const { colors } = useTheme();
  const { t } = useI18n();
  if (!dialog) return null;

  const medals =
    dialog.kind === 'medal'
      ? dialog.keys.map((key) => ACHIEVEMENTS.find((item) => item.key === key)).filter(Boolean)
      : [];

  const icon =
    dialog.kind === 'medal'
      ? 'ribbon'
      : dialog.icon ?? (dialog.kind === 'confirm' && dialog.tone === 'danger' ? 'alert-circle' : 'sparkles');
  const iconBg =
    dialog.kind === 'confirm' && dialog.tone === 'danger'
      ? colors.dangerSoft
      : dialog.kind === 'medal'
        ? colors.goldSoft
        : colors.primarySoft;
  const iconColor =
    dialog.kind === 'confirm' && dialog.tone === 'danger'
      ? colors.danger
      : dialog.kind === 'medal'
        ? colors.gold
        : colors.primaryDeep;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
      <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
        <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
          <View style={[styles.iconWrap, { backgroundColor: iconBg }]}>
            <Ionicons name={icon} size={28} color={iconColor} />
          </View>
          <Text style={[styles.title, { color: colors.ink }]}>
            {dialog.kind === 'medal' ? (medals.length > 1 ? t('dialog.newMedals') : t('dialog.newMedal')) : dialog.title}
          </Text>
          {dialog.kind === 'medal' ? (
            <View style={styles.medalList}>
              {medals.map((item) => {
                if (!item) return null;
                const tone = medalColors[item.key] ?? colors.primary;
                return (
                  <View key={item.key} style={[styles.medalCard, { backgroundColor: colors.surfaceMuted, borderColor: tone }]}>
                    <Text style={[styles.medalTitle, { color: colors.ink }]}>{t(`medal.${item.key}.title`)}</Text>
                    <Text style={[styles.medalBody, { color: colors.inkSoft }]}>{t(`medal.${item.key}.desc`)}</Text>
                    <Text style={[styles.medalReward, { color: tone }]}>{t('medals.prize', { reward: t(`medal.${item.key}.reward`) })}</Text>
                  </View>
                );
              })}
            </View>
          ) : (
            <Text style={[styles.message, { color: colors.inkSoft }]}>{dialog.message}</Text>
          )}

          <View style={styles.actions}>
            {dialog.kind === 'confirm' ? (
              <>
                <Pressable
                  onPress={onCancel}
                  style={[styles.btn, { backgroundColor: colors.surfaceMuted, borderColor: colors.line }]}
                >
                  <Text style={[styles.btnLabel, { color: colors.ink }]}>{dialog.cancelLabel}</Text>
                </Pressable>
                {dialog.tone === 'danger' ? (
                  <Pressable onPress={onConfirm} style={[styles.btn, { backgroundColor: colors.danger }]}>
                    <Text style={[styles.btnLabel, { color: colors.white }]}>{dialog.confirmLabel}</Text>
                  </Pressable>
                ) : (
                  <Pressable onPress={onConfirm} style={styles.btnFlex}>
                    <LinearGradient
                      colors={[colors.primary, colors.lagoon]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.btn}
                    >
                      <Text style={[styles.btnLabel, { color: colors.white }]}>{dialog.confirmLabel}</Text>
                    </LinearGradient>
                  </Pressable>
                )}
              </>
            ) : (
              <Pressable onPress={onConfirm} style={styles.btnFlex}>
                <LinearGradient
                  colors={[colors.primary, colors.lagoon]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.btn}
                >
                  <Text style={[styles.btnLabel, { color: colors.white }]}>
                    {dialog.kind === 'medal' ? t('dialog.nice') : dialog.confirmLabel}
                  </Text>
                </LinearGradient>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  sheet: {
    width: '100%',
    borderRadius: radii.xl,
    padding: 22,
    alignItems: 'center',
    ...shadow.card,
  },
  iconWrap: {
    width: 58,
    height: 58,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: { fontSize: 22, fontWeight: '800', textAlign: 'center' },
  message: { marginTop: 10, fontSize: 16, lineHeight: 24, fontWeight: '600', textAlign: 'center' },
  medalList: { width: '100%', gap: 10, marginTop: 14 },
  medalCard: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    padding: 12,
  },
  medalTitle: { fontWeight: '800', fontSize: 16 },
  medalBody: { marginTop: 4, fontWeight: '600', lineHeight: 20 },
  medalReward: { marginTop: 6, fontWeight: '800', fontSize: 13 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 22, width: '100%' },
  btnFlex: { flex: 1 },
  btn: {
    flex: 1,
    minHeight: 50,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
    paddingHorizontal: 12,
    width: '100%',
  },
  btnLabel: { fontWeight: '800', fontSize: 15 },
});
