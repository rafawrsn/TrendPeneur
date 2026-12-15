import React, { memo, useState, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, useWindowDimensions, type GestureResponderEvent } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop, Rect, Line, Text as SvgText, Circle } from 'react-native-svg';
import { colors, typography, spacing } from '../../theme/tokens';
import type { TrendPoint } from '../../api/types';
import { formatPeriod } from '../../utils/format';

interface TrendLineChartProps {
  points: TrendPoint[];
  height?: number;
}

const PADDING = { top: 20, right: 16, bottom: 32, left: 36 };
const Y_GRID_VALUES = [0, 25, 50, 75, 100];

function TrendLineChartComponent({ points, height = 240 }: TrendLineChartProps) {
  const [touchX, setTouchX] = useState<number | null>(null);
  const { width: screenWidth } = useWindowDimensions();
  const chartWidth = Math.max(240, screenWidth - 32);
  const chartHeight = height;
  const innerWidth = chartWidth - PADDING.left - PADDING.right;
  const innerHeight = chartHeight - PADDING.top - PADDING.bottom;

  const chartData = useMemo(() => {
    if (points.length === 0) return null;

    const minVal = 0;
    const maxVal = 100;
    const xStep = innerWidth / Math.max(1, points.length - 1);

    const xFor = (i: number) => PADDING.left + i * xStep;
    const yFor = (v: number) =>
      PADDING.top + innerHeight - ((v - minVal) / (maxVal - minVal)) * innerHeight;

    const linePath = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(2)} ${yFor(p.value).toFixed(2)}`)
      .join(' ');

    const areaPath = `${linePath} L ${xFor(points.length - 1).toFixed(2)} ${(PADDING.top + innerHeight).toFixed(2)} L ${xFor(0).toFixed(2)} ${(PADDING.top + innerHeight).toFixed(2)} Z`;

    const labelStep = Math.max(1, Math.floor(points.length / 6));
    const xLabels = points
      .map((p, idx) => ({ point: p, idx }))
      .filter(({ idx }) => idx % labelStep === 0 || idx === points.length - 1);

    let sum = 0;
    let peak = points[0];
    let low = points[0];
    for (const p of points) {
      sum += p.value;
      if (p.value > peak.value) peak = p;
      if (p.value < low.value) low = p;
    }
    const avg = sum / points.length;
    const accSummary = `Grafik tren ${points.length} bulan. Rata-rata ${avg.toFixed(0)}, puncak ${peak.value} pada ${formatPeriod(peak.period)}, terendah ${low.value} pada ${formatPeriod(low.period)}.`;

    return { xStep, xFor, yFor, linePath, areaPath, xLabels, accSummary };
  }, [points, innerWidth, innerHeight]);

  const handleStartResponder = useCallback(() => true, []);
  const handleResponderMove = useCallback((e: GestureResponderEvent) => {
    setTouchX(e.nativeEvent.locationX);
  }, []);
  const handleResponderRelease = useCallback(() => {
    setTouchX(null);
  }, []);

  if (!chartData) {
    return (
      <View style={[styles.container, { height }]}>
        <Text style={styles.empty}>Tidak ada data</Text>
      </View>
    );
  }

  const { xStep, xFor, yFor, linePath, areaPath, xLabels, accSummary } = chartData;

  let touchedPoint: { point: TrendPoint; index: number; x: number; y: number } | null = null;
  if (touchX !== null) {
    const relX = touchX - PADDING.left;
    const idx = Math.round(relX / xStep);
    const clampedIdx = Math.max(0, Math.min(points.length - 1, idx));
    const p = points[clampedIdx];
    touchedPoint = { point: p, index: clampedIdx, x: xFor(clampedIdx), y: yFor(p.value) };
  }

  return (
    <View style={styles.container}>
      <Svg
        width={chartWidth}
        height={chartHeight}
        onStartShouldSetResponder={handleStartResponder}
        onMoveShouldSetResponder={handleStartResponder}
        onResponderGrant={handleResponderMove}
        onResponderMove={handleResponderMove}
        onResponderRelease={handleResponderRelease}
        accessibilityLabel={accSummary}
        accessibilityRole="image"
      >
        <Defs>
          <LinearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={colors.chartAreaStart} stopOpacity="0.2" />
            <Stop offset="100%" stopColor={colors.chartAreaStart} stopOpacity="0" />
          </LinearGradient>
        </Defs>

        {/* Y-axis grid */}
        {Y_GRID_VALUES.map((v) => (
          <React.Fragment key={v}>
            <Line
              x1={PADDING.left}
              y1={yFor(v)}
              x2={PADDING.left + innerWidth}
              y2={yFor(v)}
              stroke={colors.border}
              strokeWidth={1}
              strokeDasharray={v === 0 ? '0' : '4,4'}
            />
            <SvgText
              x={PADDING.left - 8}
              y={yFor(v) + 4}
              fontSize={10}
              fill={colors.textSubtle}
              fontFamily={typography.fontFamily}
              textAnchor="end"
            >
              {v}
            </SvgText>
          </React.Fragment>
        ))}

        {/* Area */}
        <Path d={areaPath} fill="url(#areaGradient)" />

        {/* Line */}
        <Path d={linePath} stroke={colors.chartLine} strokeWidth={2} fill="none" />

        {/* X-axis labels */}
        {xLabels.map(({ point: p, idx }) => (
          <SvgText
            key={p.period}
            x={xFor(idx)}
            y={chartHeight - 10}
            fontSize={10}
            fill={colors.textSubtle}
            fontFamily={typography.fontFamily}
            textAnchor="middle"
          >
            {formatPeriod(p.period)}
          </SvgText>
        ))}

        {/* Touch indicator */}
        {touchedPoint && (
          <React.Fragment>
            <Line
              x1={touchedPoint.x}
              y1={PADDING.top}
              x2={touchedPoint.x}
              y2={PADDING.top + innerHeight}
              stroke={colors.primary}
              strokeWidth={1}
              strokeDasharray="3,3"
            />
            <Circle
              cx={touchedPoint.x}
              cy={touchedPoint.y}
              r={5}
              fill={colors.surface}
              stroke={colors.primary}
              strokeWidth={2}
            />
          </React.Fragment>
        )}
      </Svg>

      {touchedPoint && (
        <View
          style={[
            styles.tooltip,
            {
              left: Math.min(Math.max(touchedPoint.x - 50, 4), chartWidth - 104),
              top: Math.max(touchedPoint.y - 50, 4),
            },
          ]}
        >
          <Text style={styles.tooltipPeriod}>{formatPeriod(touchedPoint.point.period)}</Text>
          <Text style={styles.tooltipValue}>Nilai: {touchedPoint.point.value}</Text>
        </View>
      )}

      <Text style={styles.accSummary}>{accSummary}</Text>
    </View>
  );
}

export const TrendLineChart = memo(TrendLineChartComponent);
TrendLineChart.displayName = 'TrendLineChart';

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  empty: {
    fontSize: typography.sizes.bodySmall,
    color: colors.textMuted,
    textAlign: 'center',
  },
  tooltip: {
    position: 'absolute',
    backgroundColor: colors.text,
    borderRadius: 8,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    zIndex: 10,
  },
  tooltipPeriod: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamilyMedium,
    color: '#FFFFFF',
  },
  tooltipValue: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily,
    color: '#FFFFFF',
    opacity: 0.8,
  },
  accSummary: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily,
    color: colors.textSubtle,
    textAlign: 'center',
    marginTop: spacing.xs,
    paddingHorizontal: spacing.lg,
  },
});
