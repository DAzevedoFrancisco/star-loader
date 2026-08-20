import { StyleSheet, View } from 'react-native';
import { radii, withAlpha } from '../theme';

type Props = {
  percent: number;
  color: string;
  height?: number;
};

export default function ProgressBar({ percent, color, height = 12 }: Props) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <View style={[styles.track, { backgroundColor: withAlpha(color, 0.16), height }]}>
      <View style={[styles.fill, { width: `${clamped}%`, backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radii.pill,
  },
});
