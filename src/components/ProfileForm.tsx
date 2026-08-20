import { Ionicons } from '@expo/vector-icons';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { AVATAR_EMOJIS, GENDERS } from '../constants';
import { useTheme } from '../context/ThemeContext';
import { useI18n } from '../i18n/useI18n';
import { useProfileDraft, type ProfileDraft } from '../hooks/useProfileDraft';
import type { UserProfile } from '../types';
import { radii } from '../theme';
import { parseDateKey, toDateKey } from '../utils/dates';
import Avatar from './Avatar';
import PrimaryButton from './PrimaryButton';

const GENDER_EMOJI: Record<string, string> = {
  female: '♀️',
  male: '♂️',
  other: '🌈',
  unspecified: '😐',
};

const GENDER_TINT: Record<string, { icon: string; soft: string; border: string }> = {
  female: { icon: '#E85D8C', soft: '#FDE8F0', border: '#E85D8C' },
  male: { icon: '#067A52', soft: '#E5F6EE', border: '#0EBE7A' },
  other: { icon: '#7C6CF0', soft: '#EEE9FF', border: '#7C6CF0' },
  unspecified: { icon: '#7A8190', soft: '#F1F3F6', border: '#C5CAD3' },
};

export function ProfileDetailsFields({ draft }: { draft: ProfileDraft }) {
  const { colors } = useTheme();
  const { t, locale } = useI18n();
  const {
    firstName,
    setFirstName,
    lastName,
    setLastName,
    birthDate,
    setBirthDate,
    gender,
    setGender,
    showDate,
    setShowDate,
  } = draft;

  return (
    <View style={styles.stack}>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        <FieldRow icon="person-outline" label={t('profile.firstName')} colors={colors}>
          <TextInput
            value={firstName}
            onChangeText={setFirstName}
            placeholder="Ana"
            placeholderTextColor={colors.muted}
            style={[styles.fieldInput, { color: colors.ink }]}
          />
        </FieldRow>
        <View style={[styles.divider, { backgroundColor: colors.line }]} />
        <FieldRow icon="person-outline" label={t('profile.lastName')} colors={colors}>
          <TextInput
            value={lastName}
            onChangeText={setLastName}
            placeholder="Sitoe"
            placeholderTextColor={colors.muted}
            style={[styles.fieldInput, { color: colors.ink }]}
          />
        </FieldRow>
        <View style={[styles.divider, { backgroundColor: colors.line }]} />
        <Pressable onPress={() => setShowDate(true)}>
          <FieldRow icon="calendar-outline" label={t('profile.birth')} colors={colors}>
            <Text style={[styles.fieldInput, { color: colors.ink }]}>
              {parseDateKey(birthDate).toLocaleDateString(locale)}
            </Text>
          </FieldRow>
        </Pressable>
        {showDate ? (
          <DateTimePicker
            value={parseDateKey(birthDate)}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            maximumDate={new Date()}
            minimumDate={new Date(1940, 0, 1)}
            onChange={(event: DateTimePickerEvent, date) => {
              if (Platform.OS !== 'ios') setShowDate(false);
              if (event.type === 'dismissed' || !date) return;
              setBirthDate(toDateKey(date));
            }}
          />
        ) : null}
        {Platform.OS === 'ios' && showDate ? (
          <Pressable onPress={() => setShowDate(false)} style={styles.dateOk}>
            <Text style={{ color: colors.primary, fontWeight: '800' }}>OK</Text>
          </Pressable>
        ) : null}
      </View>

      <Text style={[styles.sectionLabel, { color: colors.muted }]}>{t('profile.gender')}</Text>
      <View style={styles.genderRow}>
        {GENDERS.map((item) => {
          const selected = gender === item.id;
          const tint = GENDER_TINT[item.id];
          return (
            <Pressable
              key={item.id}
              onPress={() => setGender(item.id)}
              style={[
                styles.gender,
                {
                  backgroundColor: selected ? tint.soft : colors.surface,
                  borderColor: selected ? tint.border : colors.line,
                },
              ]}
            >
              <Text style={styles.genderEmoji}>{GENDER_EMOJI[item.id]}</Text>
              <Text
                numberOfLines={1}
                style={[styles.genderLabel, { color: selected ? tint.icon : colors.ink }]}
              >
                {t(`gender.${item.id}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function ProfilePhotoFields({ draft }: { draft: ProfileDraft }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const { preview, pickPhoto, takePhoto, avatarType, avatarValue, setAvatarType, setAvatarValue } = draft;
  const [emojiOpen, setEmojiOpen] = useState(false);

  return (
    <View style={styles.stack}>
      <View style={styles.hero}>
        <View style={styles.avatarWrap}>
          <Avatar
            profile={preview}
            size={112}
            tone="soft"
            letterFallback={avatarType !== 'icon'}
          />
          <Pressable
            onPress={pickPhoto}
            style={[styles.editBadge, { backgroundColor: colors.primaryDeep, borderColor: colors.surface }]}
          >
            <Ionicons name="pencil" size={14} color="#fff" />
          </Pressable>
        </View>
        <View style={styles.photoActions}>
          <Pressable
            onPress={pickPhoto}
            style={[styles.outlineBtn, { borderColor: colors.primary }]}
          >
            <Ionicons name="image-outline" size={16} color={colors.primaryDeep} />
            <Text style={[styles.outlineText, { color: colors.primaryDeep }]}>{t('profile.gallery')}</Text>
          </Pressable>
          <Pressable
            onPress={takePhoto}
            style={[styles.outlineBtn, { borderColor: colors.primary }]}
          >
            <Ionicons name="camera-outline" size={16} color={colors.primaryDeep} />
            <Text style={[styles.outlineText, { color: colors.primaryDeep }]}>{t('profile.camera')}</Text>
          </Pressable>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        <Pressable onPress={() => setEmojiOpen((open) => !open)} style={styles.emojiToggle}>
          <Text style={[styles.cardTitle, { color: colors.ink }]}>{t('profile.orEmoji')}</Text>
          <View style={styles.emojiToggleRight}>
            {avatarType === 'icon' ? <Text style={styles.emojiPreview}>{avatarValue}</Text> : null}
            <Text style={[styles.emojiChevron, { color: colors.muted }]}>{emojiOpen ? '▴' : '▾'}</Text>
          </View>
        </Pressable>
        {emojiOpen ? (
          <View style={styles.icons}>
            {AVATAR_EMOJIS.map((emoji) => {
              const selected = avatarType === 'icon' && avatarValue === emoji;
              return (
                <Pressable
                  key={emoji}
                  onPress={() => {
                    setAvatarType('icon');
                    setAvatarValue(emoji);
                  }}
                  style={[
                    styles.emojiChip,
                    {
                      backgroundColor: selected ? colors.primarySoft : colors.surfaceMuted,
                      borderColor: selected ? colors.primary : 'transparent',
                    },
                  ]}
                >
                  <Text style={styles.emoji}>{emoji}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
    </View>
  );
}

function FieldRow({
  icon,
  label,
  colors,
  children,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  colors: { muted: string; inkSoft: string };
  children: ReactNode;
}) {
  return (
    <View style={styles.fieldRow}>
      <Ionicons name={icon} size={20} color={colors.inkSoft} />
      <View style={styles.fieldCopy}>
        <Text style={[styles.fieldLabel, { color: colors.muted }]}>{label}</Text>
        {children}
      </View>
    </View>
  );
}

type Props = {
  initial?: UserProfile | null;
  submitLabel: string;
  onSaved: () => void;
};

export default function ProfileForm({ initial, submitLabel, onSaved }: Props) {
  const draft = useProfileDraft(initial);

  return (
    <View style={styles.stack}>
      <ProfilePhotoFields draft={draft} />
      <ProfileDetailsFields draft={draft} />
      <PrimaryButton
        title={submitLabel}
        onPress={async () => {
          if (await draft.save()) onSaved();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 14 },
  hero: { alignItems: 'center', gap: 14, paddingTop: 4 },
  avatarWrap: { width: 112, height: 112 },
  editBadge: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoActions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderRadius: radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  outlineText: { fontWeight: '800', fontSize: 13 },
  card: {
    borderRadius: 18,
    padding: 16,
    gap: 12,
    borderWidth: 1,
  },
  cardTitle: { fontWeight: '800', fontSize: 15 },
  emojiToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 28,
  },
  emojiToggleRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  emojiChevron: { fontSize: 16, fontWeight: '800' },
  emojiPreview: { fontSize: 20 },
  icons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  emojiChip: {
    width: 48,
    height: 48,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 24 },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
    minHeight: 58,
  },
  fieldCopy: { flex: 1 },
  fieldLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5, textTransform: 'uppercase' },
  fieldInput: { fontSize: 16, fontWeight: '700', padding: 0, marginTop: 2 },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: 32 },
  dateOk: { alignSelf: 'flex-end', paddingVertical: 4 },
  sectionLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5, textTransform: 'uppercase', marginTop: 2 },
  genderRow: { flexDirection: 'row', gap: 8 },
  gender: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1.5,
    paddingVertical: 12,
    paddingHorizontal: 4,
    alignItems: 'center',
    gap: 4,
  },
  genderEmoji: { fontSize: 18 },
  genderLabel: { fontWeight: '800', fontSize: 11, textAlign: 'center' },
});
