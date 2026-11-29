<script setup lang="ts">
import { computed } from 'vue';
import { computeGearDesign } from '../../domain/gear/design';
import type { GearNormalizedInputs } from '../../domain/gear/types';

const props = defineProps<{
  inputs: GearNormalizedInputs | null;
}>();

const chartData = computed(() => {
  if (!props.inputs) return null;
  const points: Array<{ x: number; y: number; label: string }> = [];
  for (let i = 0; i <= 20; i++) {
    const phi = 0.4 + i * 0.05;
    const r = computeGearDesign({ ...props.inputs, phi_d: phi });
    points.push({ x: r.d1, y: r.sH, label: `φd=${phi.toFixed(2)}` });
  }
  return points;
});

const svgProps = computed(() => {
  const data = chartData.value;
  if (!data) return null;
  const xs = data.map((p) => p.x);
  const ys = data.map((p) => p.y);
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const yMin = Math.min(...ys);
  const yMax = Math.max(...ys);
  const W = 320;
  const H = 180;
  const padX = 36;
  const padY = 20;
  const sx = (x: number) => padX + (x - xMin) / (xMax - xMin || 1) * (W - padX - 10);
  const sy = (y: number) => H - padY - (y - yMin) / (yMax - yMin || 1) * (H - padY - 10);
  const path = data.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ');
  return { path, points: data.map((p) => ({ x: sx(p.x), y: sy(p.y) })), xMin, xMax, yMin, yMax, W, H };
});
</script>

<template>
  <section class="panel sensitivity-panel" aria-labelledby="sens-title">
    <div class="panel-heading">
      <span class="section-kicker">ANALYSIS</span>
      <h2 id="sens-title">参数敏感性分析（σH 随 φd 变化）</h2>
    </div>
    <div v-if="svgProps" class="sens-chart">
      <svg :width="svgProps.W" :height="svgProps.H" viewBox="0 0 320 180">
        <line :x1="36" :y1="160" :x2="310" :y2="160" stroke="#cbd5e1" stroke-width="1" />
        <line :x1="36" :y1="10" :x2="36" :y2="160" stroke="#cbd5e1" stroke-width="1" />
        <path :d="svgProps.path" fill="none" stroke="#2563eb" stroke-width="2" />
        <circle v-for="(p, i) in svgProps.points" :key="i" :cx="p.x" :cy="p.y" r="2.5" fill="#2563eb" />
        <text x="304" y="14" text-anchor="end" class="sens-unit">σH / MPa</text>
        <text x="173" y="176" text-anchor="middle" class="sens-unit">d₁ / mm</text>
      </svg>
      <div class="sens-legend">
        <span><i style="background:#2563eb"></i>σH 随 d₁（φd 0.4→1.4）</span>
      </div>
    </div>
    <div v-else class="empty-result">填写有效参数后显示敏感性曲线。</div>
  </section>
</template>
