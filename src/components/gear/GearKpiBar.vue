<script setup lang="ts">
import { formatNumber } from '../../domain/normalize';
import type { GearDesignResult } from '../../domain/gear/types';

const props = defineProps<{
  result: GearDesignResult | null;
}>();
</script>

<template>
  <div v-if="result" class="kpi-bar">
    <div class="kpi">
      <div class="k">小齿轮分度圆 d₁</div>
      <div class="v">{{ formatNumber(result.d1, 1) }}<span class="u">mm</span></div>
    </div>
    <div class="kpi">
      <div class="k">大齿轮分度圆 d₂</div>
      <div class="v">{{ formatNumber(result.d2, 1) }}<span class="u">mm</span></div>
    </div>
    <div class="kpi highlight">
      <div class="k">中心距 a</div>
      <div class="v">{{ formatNumber(result.a, 1) }}<span class="u">mm</span></div>
    </div>
    <div class="kpi">
      <div class="k">模数 m</div>
      <div class="v">{{ formatNumber(result.m, 2) }}<span class="u">mm</span></div>
    </div>
    <div class="kpi highlight">
      <div class="k">实际传动比 u</div>
      <div class="v">{{ formatNumber(result.u, 3) }}</div>
    </div>
    <div class="kpi">
      <div class="k">输出转速 n₂</div>
      <div class="v">{{ formatNumber(result.n2, 0) }}<span class="u">r/min</span></div>
    </div>
    <div class="kpi">
      <div class="k">输入转矩 T₁</div>
      <div class="v">{{ formatNumber(result.T1 / 1000, 1) }}<span class="u">N·m</span></div>
    </div>
    <div class="kpi highlight">
      <div class="k">总效率 η</div>
      <div class="v">{{ formatNumber(result.eta * 100, 1) }}<span class="u">%</span></div>
    </div>
  </div>
  <div v-else class="kpi-bar empty">填写有效参数后显示设计结果。</div>
</template>
