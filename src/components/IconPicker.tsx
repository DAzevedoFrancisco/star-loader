import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { GOAL_EMOJIS } from '../constants';
import { useTheme } from '../context/ThemeContext';
import { radii, withAlpha } from '../theme';
import { isEmojiUnlocked } from '../utils/unlocks';
import GoalGlyph from './GoalGlyph';

type Props = {
  value: string;
  color: string;
  unlockedKeys: Set<string>;
  onChange: (icon: string) => void;
  onLockedPress: (unlockKey: string) => void;
};

export default function IconPicker({ value, color, unlockedKeys, onChange, onLockedPress }: Props) {
  const { colors } = useTheme();
  const items = GOAL_EMOJIS.some((item) => item.emoji === value)
    ? GOAL_EMOJIS
    : [{ emoji: value, unlockKey: null as string | null }, ...GOAL_EMOJIS];

  return (
    <View style={styles.wrap}>
      {items.map((item) => {
        const selected = item.emoji === value;
        const unlocked = isEmojiUnlocked(item.emoji, unlockedKeys);
        return (
          <Pressable
            key={item.emoji}
            onPress={() => {
              if (!unlocked && item.unlockKey) {
                onLockedPress(item.unlockKey);
                return;
              }
              onChange(item.emoji);
            }}
            style={[
              styles.item,
              selected && { backgroundColor: color, borderColor: color },
              !selected && { backgroundColor: withAlpha(color, 0.1), borderColor: withAlpha(color, 0.25) },
              !unlocked && styles.locked,
            ]}
          >
            <GoalGlyph value={item.emoji} size={22} color={selected ? '#fff' : color} />
            {!unlocked ? (
              <View style={[styles.lock, { backgroundColor: colors.surface }]}>
                <Ionicons name="lock-closed" size={10} color={colors.inkSoft} />
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  item: {
    width: 46,
    height: 46,
    borderRadius: radii.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locked: { opacity: 0.55 },
  lock: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
