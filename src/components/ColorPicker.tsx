import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { GOAL_COLORS, radii } from '../theme';
import { isColorUnlocked } from '../utils/unlocks';

type Props = {
  value: string;
  unlockedKeys: Set<string>;
  onChange: (color: string) => void;
  onLockedPress: (unlockKey: string) => void;
};

export default function ColorPicker({ value, unlockedKeys, onChange, onLockedPress }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      {GOAL_COLORS.map((item) => {
        const selected = value === item.color;
        const unlocked = isColorUnlocked(item.color, unlockedKeys);
        return (
          <Pressable
            key={item.color}
            onPress={() => {
              if (!unlocked && item.unlockKey) {
                onLockedPress(item.unlockKey);
                return;
              }
              onChange(item.color);
            }}
            style={[styles.ring, selected && { borderColor: item.color }, !unlocked && styles.locked]}
          >
            <View style={[styles.swatch, { backgroundColor: item.color, borderColor: colors.white }]} />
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
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  ring: {
    padding: 3,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  swatch: {
    width: 34,
    height: 34,
    borderRadius: radii.pill,
    borderWidth: 2,
  },
  locked: { opacity: 0.5 },
  lock: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
