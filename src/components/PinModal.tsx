import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { PIN_LENGTH } from '../constants';
import { useTheme } from '../context/ThemeContext';
import { useI18n } from '../i18n/useI18n';
import { radii } from '../theme';

type Props = {
  visible: boolean;
  title: string;
  subtitle?: string;
  error?: string | null;
  value: string;
  onChange: (next: string) => void;
  onCancel: () => void;
};

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

export default function PinModal({ visible, title, subtitle, error, value, onChange, onCancel }: Props) {
  const { colors } = useTheme();
  const { t } = useI18n();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
        <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
          <Text style={[styles.title, { color: colors.ink }]}>{title}</Text>
          {subtitle ? <Text style={[styles.subtitle, { color: colors.inkSoft }]}>{subtitle}</Text> : null}
          <View style={styles.dots}>
            {Array.from({ length: PIN_LENGTH }).map((_, index) => (
              <View
                key={index}
                style={[
                  styles.dot,
                  { borderColor: colors.line },
                  index < value.length && { backgroundColor: colors.primary, borderColor: colors.primary },
                ]}
              />
            ))}
          </View>
          {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
          <View style={styles.pad}>
            {KEYS.map((key) => (
              <Pressable
                key={key || 'empty'}
                disabled={!key}
                onPress={() => {
                  if (key === 'del') onChange(value.slice(0, -1));
                  else if (value.length < PIN_LENGTH) onChange(value + key);
                }}
                style={({ pressed }) => [
                  styles.key,
                  pressed && key ? { backgroundColor: colors.bgDeep, borderRadius: radii.md } : null,
                ]}
              >
                {key === 'del' ? (
                  <Ionicons name="backspace-outline" size={22} color={colors.ink} />
                ) : (
                  <Text style={[styles.keyLabel, { color: colors.ink }]}>{key}</Text>
                )}
              </Pressable>
            ))}
          </View>
          <Pressable onPress={onCancel} style={styles.cancel}>
            <Text style={[styles.cancelText, { color: colors.muted }]}>{t('cancel')}</Text>
          </Pressable>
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
  },
  title: { fontSize: 20, fontWeight: '800', textAlign: 'center' },
  subtitle: { marginTop: 8, textAlign: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 12, marginVertical: 18 },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
  },
  error: { textAlign: 'center', marginBottom: 8 },
  pad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  key: {
    width: '30%',
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  keyLabel: { fontSize: 24, fontWeight: '700' },
  cancel: { alignItems: 'center', marginTop: 8, padding: 8 },
  cancelText: { fontWeight: '600' },
});
