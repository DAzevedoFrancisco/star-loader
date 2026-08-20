import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';

export type HeroShape = 'wave' | 'arc' | 'scallop';

type Props = {
  height?: number;
  children?: ReactNode;
  variant?: HeroShape;
  colors?: readonly [string, string, string];
  cut?: 'default' | 'soft';
};

export default function WaveHeader({
  height = 210,
  children,
  variant = 'wave',
  colors: gradient,
  cut = 'default',
}: Props) {
  const { colors } = useTheme();
  const palette = gradient ?? ([colors.primaryDeep, colors.primary, colors.lagoon] as const);

  return (
    <View style={{ height, overflow: 'hidden' }}>
      <LinearGradient colors={palette} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      {variant === 'wave' ? <WaveCut fill={colors.bg} soft={cut === 'soft'} /> : null}
      {variant === 'arc' ? <ArcCut fill={colors.bg} /> : null}
      {variant === 'scallop' ? <ScallopCut fill={colors.bg} /> : null}
      {children ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {children}
        </View>
      ) : null}
    </View>
  );
}

function WaveCut({ fill, soft }: { fill: string; soft: boolean }) {
  return (
    <>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 24,
          right: -48,
          bottom: soft ? -18 : -42,
          height: soft ? 48 : 92,
          backgroundColor: 'rgba(255,255,255,0.16)',
          borderTopLeftRadius: 160,
          borderTopRightRadius: 70,
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: -70,
          right: -16,
          bottom: soft ? -36 : -78,
          height: soft ? 68 : 148,
          backgroundColor: fill,
          borderTopLeftRadius: 240,
          borderTopRightRadius: 88,
        }}
      />
    </>
  );
}

function ArcCut({ fill }: { fill: string }) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: -90,
        right: -90,
        bottom: -128,
        height: 188,
        backgroundColor: fill,
        borderTopLeftRadius: 420,
        borderTopRightRadius: 420,
      }}
    />
  );
}

function ScallopCut({ fill }: { fill: string }) {
  return (
    <View pointerEvents="none" style={styles.scallopRow}>
      {Array.from({ length: 8 }).map((_, index) => (
        <View key={index} style={[styles.scallop, { backgroundColor: fill }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  scallopRow: {
    position: 'absolute',
    left: -18,
    right: -18,
    bottom: -20,
    height: 40,
    flexDirection: 'row',
  },
  scallop: {
    flex: 1,
    height: 40,
    marginHorizontal: -7,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
});
