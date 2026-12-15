import React, { memo, useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';
import { colors, typography, spacing } from '../../theme/tokens';

interface ScoreGaugeProps {
  score: number;
  size?: number;
  label?: string;
}

const STROKE_WIDTH = 12;

function ScoreGaugeComponent({ score, size = 160, label }: ScoreGaugeProps) {
  const safeSize = Math.max(80, size);
  const cx = safeSize / 2;
  const cy = safeSize / 2;

  const gauge = useMemo(() => {
    const safeScore = typeof score === 'number' && Number.isFinite(score) ? score : 0;
    const clampedScore = Math.max(0, Math.min(100, Math.round(safeScore)));
    const radius = (safeSize - STROKE_WIDTH) / 2;

    const startAngle = 180;
    const endAngle = 360;
    const scoreAngle = startAngle + (clampedScore / 100) * (endAngle - startAngle);

    const polarToCartesian = (angle: number) => {
      const rad = (angle * Math.PI) / 180;
      return {
        x: cx + radius * Math.cos(rad),
        y: cy + radius * Math.sin(rad),
      };
    };

    const start = polarToCartesian(startAngle);
    const end = polarToCartesian(endAngle);
    const scoreEnd = polarToCartesian(scoreAngle);

    const bgPath = `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 0 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
    const scorePath = clampedScore > 0
      ? `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 0 1 ${scoreEnd.x.toFixed(2)} ${scoreEnd.y.toFixed(2)}`
      : '';

    let scoreColor: string = colors.danger;
    if (clampedScore >= 80) scoreColor = colors.success;
    else if (clampedScore >= 60) scoreColor = colors.primary;
    else if (clampedScore >= 40) scoreColor = colors.warning;

    const gradId = `scoreGrad-${clampedScore}-${Math.round(cx)}`;
    return { clampedScore, bgPath, scorePath, scoreColor, gradId };
  }, [score, safeSize, cx, cy]);

  return (
    <View style={styles.container}>
      <Svg width={safeSize} height={safeSize / 2 + 20}>
        <Defs>
          <LinearGradient id={gauge.gradId} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0%" stopColor={gauge.scoreColor} stopOpacity="0.6" />
            <Stop offset="100%" stopColor={gauge.scoreColor} stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Path d={gauge.bgPath} stroke={colors.border} strokeWidth={STROKE_WIDTH} fill="none" strokeLinecap="round" />
        {gauge.scorePath ? (
          <Path d={gauge.scorePath} stroke={`url(#${gauge.gradId})`} strokeWidth={STROKE_WIDTH} fill="none" strokeLinecap="round" />
        ) : null}
        <SvgText
          x={cx}
          y={cy - 10}
          fontSize={32}
          fontWeight="700"
          fill={colors.text}
          textAnchor="middle"
          fontFamily={typography.fontFamilyBold}
        >
          {gauge.clampedScore}
        </SvgText>
      </Svg>
      {label && <Text style={[styles.label, { color: gauge.scoreColor }]}>{label}</Text>}
    </View>
  );
}

export const ScoreGauge = memo(ScoreGaugeComponent);
ScoreGauge.displayName = 'ScoreGauge';

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: typography.sizes.h3,
    fontFamily: typography.fontFamilySemiBold,
    marginTop: spacing.xs,
  },
});
