import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  ScrollView,
  Text,
  StyleSheet,
  Pressable,
  PanResponder,
} from "react-native";
import Svg, { Line, Rect, Polyline, Text as SvgText } from "react-native-svg";
import { formatChartTime } from "../../../utils/chartTime";

const UP = "#26a69a";
const DOWN = "#ef5350";
const EMA9 = "#ef5350";
const EMA20 = "#e4e4e7";
const CALL_OI = "#ef5350";
const PUT_OI = "#26a69a";
const RESISTANCE = "#f48fb1";

/** Candle width is zoomable; scroll uses fixed slot width per candle. */
const DEFAULT_SLOT_W = 9;
// Wider zoom range: see much more history / more detail.
const MIN_SLOT_W = 3;
const MAX_SLOT_W = 28;

const PRICE_AXIS_W = 62;
const OI_STRIP_W = 40;
const PAD_L = 8;
const PAD_T = 12;
const PAD_B = 20;
const VOL_H = 36;

function priceY(price, minP, maxP, top, chartH) {
  if (maxP <= minP) return top + chartH / 2;
  return top + chartH - ((price - minP) / (maxP - minP)) * chartH;
}

function visibleSlice(candles, scrollX, viewportW, slotW) {
  if (!candles.length) return { start: 0, end: 0 };
  const start = Math.max(0, Math.floor((scrollX - PAD_L) / slotW));
  const count = Math.ceil(viewportW / slotW) + 3;
  const end = Math.min(candles.length, start + count);
  return { start, end };
}

/** Minimum vertical gap between price labels (px). */
const MIN_TICK_LABEL_GAP_PX = 20;

function niceStepForCount(range, targetCount) {
  if (!range || !Number.isFinite(range) || targetCount < 2) return 1;
  const rough = range / targetCount;
  const pow = Math.pow(10, Math.floor(Math.log10(Math.max(rough, 1e-9))));
  const n = rough / pow;
  const m = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return m * pow;
}

/** Build evenly spaced "nice" prices; density follows chart height (TradingView-style). */
function buildTicks(yMin, yMax, chartHeightPx = 200) {
  const range = yMax - yMin;
  if (!Number.isFinite(range) || range <= 0) return [yMin, yMax];

  const maxByHeight = Math.max(
    6,
    Math.floor(chartHeightPx / MIN_TICK_LABEL_GAP_PX)
  );
  const targetCount = Math.min(maxByHeight, 18);

  const fillWithStep = (step) => {
    const first = Math.ceil(yMin / step) * step;
    const out = [];
    for (let p = first; p <= yMax + step * 0.001; p += step) {
      out.push(Math.round(p * 100) / 100);
      if (out.length > 40) break;
    }
    return out;
  };

  let step = niceStepForCount(range, targetCount);
  let ticks = fillWithStep(step);

  // Prefer a finer step when labels would still be sparse.
  const finer = step / 2;
  if (ticks.length < targetCount * 0.85 && finer >= range / 40) {
    const finerTicks = fillWithStep(finer);
    if (finerTicks.length > ticks.length) {
      step = finer;
      ticks = finerTicks;
    }
  }

  if (ticks.length < 4) {
    const linear = [];
    const n = Math.max(4, targetCount);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      linear.push(yMax - t * range);
    }
    return linear;
  }
  return ticks;
}

/** Drop axis labels that would overlap vertically. */
function filterOverlappingTicks(ticks, minGapPx = MIN_TICK_LABEL_GAP_PX) {
  const sorted = [...ticks].sort((a, b) => a.y - b.y);
  const out = [];
  for (const t of sorted) {
    const last = out[out.length - 1];
    if (!last || t.y - last.y >= minGapPx) out.push(t);
  }
  return out;
}

export default function LiveOiCandleChart({
  candles,
  emaSeries,
  oiStrikes = [],
  resistanceLevel,
  supportLevel,
  ltp,
  height = 220,
  onViewportChange,
}) {
  const scrollRef = useRef(null);
  const [viewportW, setViewportW] = useState(280);
  const [scrollX, setScrollX] = useState(0);
  const atLiveEdgeRef = useRef(true);
  const [slotW, setSlotW] = useState(DEFAULT_SLOT_W);
  const [yPanPx, setYPanPx] = useState(0);

  const innerH = height;
  const chartH = innerH - VOL_H - PAD_T - PAD_B;
  const plotScrollW = Math.max(candles.length * slotW + PAD_L * 2, viewportW);
  const bodyW = Math.max(slotW * 0.55, 3);

  const { start: visStart, end: visEnd } = visibleSlice(
    candles,
    scrollX,
    Math.max(viewportW - PRICE_AXIS_W - OI_STRIP_W, 40),
    slotW
  );
  const visibleCandles =
    candles.length > 0 ? candles.slice(visStart, visEnd) : [];

  const scale = useMemo(() => {
    if (!visibleCandles.length) return null;
    const minP = Math.min(...visibleCandles.map((c) => c.low));
    const maxP = Math.max(...visibleCandles.map((c) => c.high));
    const pad = (maxP - minP) * 0.08 || 1;
    const baseMin = minP - pad;
    const baseMax = maxP + pad;
    const span = baseMax - baseMin || 1;
    // Drag up/down to pan the price scale (not the candles).
    const shift = (-yPanPx / Math.max(chartH, 1)) * span;
    return {
      yMin: baseMin + shift,
      yMax: baseMax + shift,
      high: maxP,
      low: minP,
    };
  }, [visibleCandles]);

  useEffect(() => {
    if (!onViewportChange || !scale) return;
    onViewportChange({
      yMin: scale.yMin,
      yMax: scale.yMax,
      slotW,
    });
  }, [onViewportChange, scale, slotW]);

  const scrollToEnd = useCallback(
    (animated = false) => {
      requestAnimationFrame(() => {
        scrollRef.current?.scrollToEnd({ animated });
      });
    },
    []
  );

  useEffect(() => {
    if (atLiveEdgeRef.current) scrollToEnd(false);
  }, [candles.length, candles[candles.length - 1]?.time, scrollToEnd]);

  const onScroll = useCallback(
    (e) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    setScrollX(contentOffset.x);
    const maxX = Math.max(0, contentSize.width - layoutMeasurement.width);
    atLiveEdgeRef.current = contentOffset.x >= maxX - slotW * 3;
  },
    [slotW]
  );

  const zoomIn = useCallback(() => {
    setSlotW((w) => Math.min(MAX_SLOT_W, w + 3));
  }, []);

  const zoomOut = useCallback(() => {
    setSlotW((w) => Math.max(MIN_SLOT_W, w - 3));
  }, []);

  const panResponder = useMemo(() => {
    let startY = 0;
    let startPan = 0;
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dy) > 10 && Math.abs(g.dy) > Math.abs(g.dx) * 1.2,
      onPanResponderGrant: (_, g) => {
        startY = g.y0;
        startPan = yPanPx;
      },
      onPanResponderMove: (_, g) => {
        const next = startPan + (g.moveY - startY);
        // Clamp to avoid getting lost.
        const clamp = chartH * 1.2;
        setYPanPx(Math.max(-clamp, Math.min(clamp, next)));
      },
      onPanResponderTerminationRequest: () => true,
      onPanResponderRelease: () => {},
      onPanResponderTerminate: () => {},
    });
  }, [chartH, yPanPx]);

  const layout = useMemo(() => {
    if (!candles.length || !scale) return null;

    const { yMin, yMax, high, low } = scale;
    const volTop = PAD_T + chartH + 4;

    const elements = candles.map((c, i) => {
      const cx = PAD_L + i * slotW + slotW / 2;
      const yH = priceY(c.high, yMin, yMax, PAD_T, chartH);
      const yL = priceY(c.low, yMin, yMax, PAD_T, chartH);
      const yO = priceY(c.open, yMin, yMax, PAD_T, chartH);
      const yC = priceY(c.close, yMin, yMax, PAD_T, chartH);
      const up = c.close >= c.open;
      const color = up ? UP : DOWN;
      const top = Math.min(yO, yC);
      const h = Math.max(Math.abs(yC - yO), 1);
      const volMax = Math.max(...candles.map((x) => x.volume || 0), 1);
      const volHgt = ((c.volume || 0) / volMax) * (VOL_H - 4);
      return { cx, yH, yL, top, h, color, volHgt, i, volTop };
    });

    const emaLines = ["ema_9", "ema_20"].map((key, idx) => {
      const points = (emaSeries[key] || [])
        .map((p) => {
          const i = candles.findIndex((c) => c.time === p.time);
          if (i < 0) return null;
          const cx = PAD_L + i * slotW + slotW / 2;
          const y = priceY(p.value, yMin, yMax, PAD_T, chartH);
          return `${cx},${y}`;
        })
        .filter(Boolean)
        .join(" ");
      return { key, points, color: idx === 0 ? EMA9 : EMA20 };
    });

    const maxOi = Math.max(
      ...oiStrikes.flatMap((s) => [s.call_oi || 0, s.put_oi || 0]),
      1
    );
    const oiRight = plotScrollW - PAD_L;
    const oiBars = oiStrikes
      .map((row) => {
        const y = priceY(row.strike, yMin, yMax, PAD_T, chartH);
        if (y < PAD_T - 8 || y > PAD_T + chartH + 8) return null;
        const callW = ((row.call_oi || 0) / maxOi) * OI_STRIP_W;
        const putW = ((row.put_oi || 0) / maxOi) * OI_STRIP_W;
        return { y, callW, putW, oiRight };
      })
      .filter(Boolean);

    const resY =
      resistanceLevel != null
        ? priceY(resistanceLevel, yMin, yMax, PAD_T, chartH)
        : null;
    const supY =
      supportLevel != null
        ? priceY(supportLevel, yMin, yMax, PAD_T, chartH)
        : null;

    const last = candles[candles.length - 1];
    const ltpVal = ltp ?? last?.close ?? null;
    const ltpY =
      ltpVal != null ? priceY(ltpVal, yMin, yMax, PAD_T, chartH) : null;

    const labelIdx = [visStart, visStart + Math.floor((visEnd - visStart) / 2), visEnd - 1]
      .filter((v, i, a) => v >= 0 && v < candles.length && a.indexOf(v) === i);

    const timeLabels = labelIdx.map((i) => ({
      x: PAD_L + i * slotW + slotW / 2,
      label: formatChartTime(candles[i].time),
    }));

    const tickPrices = buildTicks(yMin, yMax, chartH);
    const ticks = filterOverlappingTicks(
      tickPrices
        .map((price) => ({
          price,
          y: priceY(price, yMin, yMax, PAD_T, chartH),
        }))
        .filter((t) => t.y >= PAD_T - 10 && t.y <= PAD_T + chartH + 10)
    );

    return {
      elements,
      emaLines,
      oiBars,
      resY,
      supY,
      ltpY,
      ltpVal,
      timeLabels,
      ticks,
      high,
      low,
      plotW: plotScrollW,
      lineEnd: plotScrollW - PAD_L,
    };
  }, [
    candles,
    emaSeries,
    oiStrikes,
    resistanceLevel,
    supportLevel,
    ltp,
    scale,
    chartH,
    plotScrollW,
    visStart,
    visEnd,
    slotW,
  ]);

  const ltpLabelTop =
    layout?.ltpY != null ? Math.max(PAD_T, Math.min(layout.ltpY - 10, PAD_T + chartH - 10)) : null;

  if (!layout) {
    return (
      <View
        style={[styles.empty, { height }]}
        onLayout={(e) => setViewportW(e.nativeEvent.layout.width)}
      />
    );
  }

  return (
    <View
      style={[styles.wrap, { height }]}
      onLayout={(e) => setViewportW(e.nativeEvent.layout.width)}
    >
      <View style={styles.zoomRow}>
        <Pressable onPress={zoomOut} style={styles.zoomBtn} accessibilityLabel="Zoom out">
          <Text style={styles.zoomText}>−</Text>
        </Pressable>
        <Pressable onPress={zoomIn} style={styles.zoomBtn} accessibilityLabel="Zoom in">
          <Text style={styles.zoomText}>+</Text>
        </Pressable>
      </View>

      <View style={[styles.row, { height: innerH - 16 }]} {...panResponder.panHandlers}>
        <ScrollView
          ref={scrollRef}
          horizontal
          nestedScrollEnabled
          directionalLockEnabled
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={onScroll}
          onContentSizeChange={() => {
            if (atLiveEdgeRef.current) scrollToEnd(false);
          }}
          style={styles.plotScroll}
          contentContainerStyle={{ width: layout.plotW, height: innerH }}
        >
          <Svg width={layout.plotW} height={innerH}>
            {layout.ticks.map((t, i) => (
              <Line
                key={`grid-${i}`}
                x1={PAD_L}
                y1={t.y}
                x2={layout.lineEnd}
                y2={t.y}
                stroke="rgba(255,255,255,0.06)"
                strokeWidth={1}
              />
            ))}

            {layout.supY != null ? (
              <Line
                x1={PAD_L}
                y1={layout.supY}
                x2={layout.lineEnd}
                y2={layout.supY}
                stroke={UP}
                strokeWidth={1}
                strokeDasharray="4,4"
                opacity={0.5}
              />
            ) : null}

            {layout.resY != null ? (
              <Line
                x1={PAD_L}
                y1={layout.resY}
                x2={layout.lineEnd}
                y2={layout.resY}
                stroke={RESISTANCE}
                strokeWidth={1}
                strokeDasharray="6,4"
                opacity={0.7}
              />
            ) : null}

            {layout.emaLines.map(
              (ema) =>
                ema.points ? (
                  <Polyline
                    key={ema.key}
                    points={ema.points}
                    fill="none"
                    stroke={ema.color}
                    strokeWidth={1.5}
                  />
                ) : null
            )}

            {layout.elements.map((el) => (
              <React.Fragment key={el.i}>
                <Line
                  x1={el.cx}
                  y1={el.yH}
                  x2={el.cx}
                  y2={el.yL}
                  stroke={el.color}
                  strokeWidth={1}
                />
                <Rect
                  x={el.cx - bodyW / 2}
                  y={el.top}
                  width={bodyW}
                  height={el.h}
                  fill={el.color}
                />
                <Rect
                  x={el.cx - bodyW / 2}
                  y={el.volTop + (VOL_H - 4 - el.volHgt)}
                  width={bodyW}
                  height={el.volHgt}
                  fill={el.color}
                  opacity={0.85}
                />
              </React.Fragment>
            ))}

            {layout.oiBars.map((bar, idx) => (
              <React.Fragment key={idx}>
                <Rect
                  x={bar.oiRight - bar.callW}
                  y={bar.y - 7}
                  width={bar.callW}
                  height={5}
                  fill={CALL_OI}
                />
                <Rect
                  x={bar.oiRight - bar.putW}
                  y={bar.y + 2}
                  width={bar.putW}
                  height={5}
                  fill={PUT_OI}
                />
              </React.Fragment>
            ))}

            {layout.timeLabels.map((t, i) => (
              <SvgText
                key={i}
                x={t.x - 16}
                y={innerH - 4}
                fill="rgba(255,255,255,0.45)"
                fontSize={9}
              >
                {t.label}
              </SvgText>
            ))}
          </Svg>
        </ScrollView>

        <View style={[styles.priceAxis, { width: PRICE_AXIS_W, height: innerH }]}>
          {layout.ticks.map((t, idx) => (
            <Text
              key={idx}
              style={[
                styles.axisTick,
                {
                  top: Math.max(
                    PAD_T - 6,
                    Math.min(t.y - 6, PAD_T + chartH - 10)
                  ),
                },
              ]}
            >
              {t.price.toFixed(2)}
            </Text>
          ))}

          {layout.ltpVal != null && ltpLabelTop != null ? (
            <View style={[styles.ltpTag, { top: ltpLabelTop }]}>
              <Text style={styles.ltpText}>{layout.ltpVal.toFixed(2)}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: "100%",
  },
  zoomRow: {
    position: "absolute",
    zIndex: 5,
    right: 10,
    top: 8,
    flexDirection: "row",
    gap: 8,
  },
  zoomBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  zoomText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "800",
    marginTop: -1,
  },
  row: {
    flexDirection: "row",
    flex: 1,
  },
  plotScroll: {
    flex: 1,
  },
  priceAxis: {
    position: "relative",
    borderLeftWidth: 1,
    borderLeftColor: "rgba(255,255,255,0.08)",
    paddingLeft: 4,
    paddingTop: PAD_T,
    paddingBottom: PAD_B + VOL_H,
  },
  axisTick: {
    position: "absolute",
    right: 2,
    color: "rgba(255,255,255,0.45)",
    fontSize: 9,
    fontVariant: ["tabular-nums"],
  },
  ltpTag: {
    position: "absolute",
    right: 0,
    backgroundColor: "#14b8a6",
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 3,
    minWidth: PRICE_AXIS_W - 4,
    alignItems: "center",
  },
  ltpText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  empty: {
    width: "100%",
    backgroundColor: "#0d0d12",
    borderRadius: 10,
  },
});
