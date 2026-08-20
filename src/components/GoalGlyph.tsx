import { Ionicons } from '@expo/vector-icons';
import { Text } from 'react-native';

type Props = {
  value: string;
  size?: number;
  color?: string;
};

export function isGlyphIcon(value: string) {
  return value.includes('-outline') || value.includes('-sharp');
}

export default function GoalGlyph({ value, size = 24, color = '#12203A' }: Props) {
  if (isGlyphIcon(value)) {
    return <Ionicons name={value as never} size={size} color={color} />;
  }
  return (
    <Text style={{ fontSize: size * 0.9, lineHeight: size, textAlign: 'center' }} allowFontScaling={false}>
      {value}
    </Text>
  );
}
