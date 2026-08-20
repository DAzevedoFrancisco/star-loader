import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { APP_NAME } from '../constants';

type Props = {
  size?: number;
  color: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
};

export default function AppBrand({ size = 18, color, style, textStyle }: Props) {
  return (
    <View style={[styles.row, style]}>
      <Ionicons name="leaf" size={size} color={color} />
      <Text
        style={[
          {
            fontSize: size,
            fontWeight: '800',
            color,
            lineHeight: Math.round(size * 1.2),
          },
          textStyle,
        ]}
      >
        {APP_NAME}
      </Text>
    </View>
  );
}

export function AppBrandInline({ size = 15, color }: { size?: number; color: string }) {
  return (
    <Text style={{ color, fontWeight: '800', fontSize: size }}>
      <Ionicons name="leaf" size={size} color={color} /> {APP_NAME}
    </Text>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
