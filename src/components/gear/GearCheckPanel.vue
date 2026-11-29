<script setup lang="ts">
import { formatNumber } from '../../domain/normalize';
import { GEAR_STATUS_META } from '../../domain/gear/strength';
import type { GearDesignResult, GearCheckStatus } from '../../domain/gear/types';

const props = defineProps<{
  result: GearDesignResult | null;
}>();

function gaugeColor(value: number, good: number, warn: number): string {
  if (value >= good) return '#16a34a';
  if (value >= warn) return '#d97706';
  return '#dc2626';
}

function gaugeStatus(value: number, good: number, warn: number): string {
  if (value >= good) return '合格';
  if (value >= warn) return '勉强';
  return '不合格';
}

interface GaugeItem {
  name: string;
  value: number;
  lim: number;
  good: number;
  max: number;
  hint: string;
}
</script>

<template>
  <section class="panel check-panel" aria-labelledby="gear-check-title">
    <div class="panel-heading">
      <span class="section-kicker">CHECK</span>
      <h2 id="gear-check-title">强度校核</h2>
    </div>

    <div v-if="result" class="check-content">
      <div class="gauge-list">
        <div v-for="g in [
          { name: '齿面接触安全系数 SH', value: result.SH, lim: 1.0, good: 1.2, max: 3.0, hint: '≥1.0 合格，建议 ≥1.2' },
          { name: '小齿轮弯曲安全系数 SF₁', value: result.SF1, lim: 1.25, good: 1.5, max: 3.0, hint: '≥1.25 合格，建议 ≥1.5' },
          { name: '大齿轮弯曲安全系数 SF₂', value: result.SF2, lim: 1.25, good: 1.5, max: 3.0, hint: '≥1.25 合格，建议 ≥1.5' },
          { name: '重合度 εα', value: result.eps, lim: 1.0, good: 1.2, max: 2.0, hint: '>1 连续传动' },
        ] as GaugeItem[]" :key="g.name" class="gauge">
          <div class="gauge-head">
            <span>{{ g.name }}　<b>{{ formatNumber(g.value, 3) }}</b></span>
            <span class="gauge-stat" :style="{ color: gaugeColor(g.value, g.good, g.lim), background: gaugeColor(g.value, g.good, g.lim) + '22' }">{{ gaugeStatus(g.value, g.good, g.lim) }}</span>
          </div>
          <div class="gauge-track">
            <div class="gauge-fill" :style="{ width: Math.min(100, g.value / g.max * 100) + '%', background: gaugeColor(g.value, g.good, g.lim) }"></div>
            <div class="gauge-mark" :style="{ left: g.lim / g.max * 100 + '%' }"></div>
          </div>
          <div class="gauge-hint">{{ g.hint }} · 竖线为合格线 {{ g.lim }}</div>
        </div>
      </div>

      <div class="check-conclusion">
        <div class="conclusion-badge" :style="{ background: GEAR_STATUS_META[result.status as GearCheckStatus].color }">
          {{ GEAR_STATUS_META[result.status as GearCheckStatus].label }}
        </div>
        <p>{{ GEAR_STATUS_META[result.status as GearCheckStatus].conclusion }}</p>
        <ul v-if="result.eps < 1" class="check-notes bad">
          <li>重合度 εα &lt; 1，齿轮不能连续啮合传动，需增加齿数或修正压力角。</li>
        </ul>
        <ul v-if="result.z1 < 17" class="check-notes warn">
          <li>小齿轮齿数 z₁ &lt; 17，标准齿条刀具加工时会发生根切，建议 z₁ ≥ 17。</li>
        </ul>
      </div>
    </div>
    <div v-else class="empty-result">填写有效参数后显示强度校核结果。</div>
  </section>
</template>
