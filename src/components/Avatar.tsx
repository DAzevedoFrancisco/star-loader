import { Ionicons } from '@expo/vector-icons';
import { Platform, StyleSheet, Text, View, Image } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import type { UserProfile } from '../types';

type Props = {
  profile: Pick<UserProfile, 'avatarType' | 'avatarValue' | 'firstName'> | null;
  size?: number;
  badge?: boolean;
  letterFallback?: boolean;
  tone?: 'solid' | 'soft';
};

function emojiFrom(value?: string | null) {
  if (!value || /^[a-z][a-z0-9-]*$/i.test(value)) return '😊';
  return value;
}

export default function Avatar({
  profile,
  size = 44,
  badge = false,
  letterFallback = false,
  tone = 'solid',
}: Props) {
  const { colors } = useTheme();
  const radius = size / 2;
  const letter = (profile?.firstName?.trim()?.[0] ?? 'P').toUpperCase();
  const fontSize = Math.round(size * 0.4);
  const soft = tone === 'soft';

  const circle = {
    width: size,
    height: size,
    borderRadius: radius,
    backgroundColor: soft ? colors.primarySoft : colors.primaryDeep,
  };

  let inner = (
    <View style={[styles.fallback, circle]}>
      <Text style={{ fontSize: size * 0.5, lineHeight: size * 0.56, includeFontPadding: false, textAlign: 'center' }}>
        {emojiFrom(profile?.avatarValue)}
      </Text>
    </View>
  );

  if (profile?.avatarType === 'photo' && profile.avatarValue) {
    inner = (
      <View style={[circle, styles.photoWrap, { backgroundColor: colors.bgDeep }]}>
        <Image
          source={{ uri: profile.avatarValue }}
          resizeMode="cover"
          style={{ width: size, height: size }}
        />
      </View>
    );
  } else if (letterFallback) {
    inner = (
      <View style={[styles.fallback, circle, { overflow: 'hidden' }]}>
        <Text
          allowFontScaling={false}
          style={[
            styles.letter,
            {
              fontSize,
              width: size,
              height: size,
              lineHeight: Platform.OS === 'android' ? size : Math.round(fontSize * 1.15),
              color: soft ? colors.primaryDeep : '#fff',
            },
          ]}
        >
          {letter}
        </Text>
      </View>
    );
  }

  return (
    <View style={{ width: size, height: size }}>
      {inner}
      {badge ? (
        <View style={[styles.badge, { backgroundColor: colors.primary, borderColor: colors.surface }]}>
          <Ionicons name="checkmark" size={12} color={colors.white} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoWrap: {
    overflow: 'hidden',
  },
  letter: {
    color: '#fff',
    fontWeight: '800',
    textAlign: 'center',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  badge: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
