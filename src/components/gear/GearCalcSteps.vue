<script setup lang="ts">
import { formatNumber } from '../../domain/normalize';
import type { GearDesignResult, GearNormalizedInputs } from '../../domain/gear/types';

const props = defineProps<{
  inputs: GearNormalizedInputs | null;
  result: GearDesignResult | null;
}>();
</script>

<template>
  <section class="panel calc-panel" aria-labelledby="gear-calc-title">
    <div class="panel-heading">
      <span class="section-kicker">DESIGN</span>
      <h2 id="gear-calc-title">设计计算过程（GB/T 3480 简化模型）</h2>
    </div>

    <div v-if="inputs && result" class="calc-steps">
      <div class="calc-step">
        <span class="step-number">1</span>
        <div>
          <strong>输入转矩 T₁</strong>
          <p>T₁ = 9550·P/n₁ = 9550×{{ formatNumber(inputs.P, 1) }}/{{ formatNumber(inputs.n1, 0) }} = <b>{{ formatNumber(result.T1 / 1000, 2) }} N·m</b></p>
        </div>
      </div>
      <div class="calc-step">
        <span class="step-number">2</span>
        <div>
          <strong>确定齿数与传动比</strong>
          <p>z₂ = z₁·i = {{ inputs.z1 }}×{{ formatNumber(inputs.i, 2) }} → 取 <b>{{ result.z2 }} 齿</b>；实际传动比 u = z₂/z₁ = <b>{{ formatNumber(result.u, 4) }}</b></p>
        </div>
      </div>
      <div class="calc-step">
        <span class="step-number">3</span>
        <div>
          <strong>许用接触应力</strong>
          <p>[σH]₁ = {{ formatNumber(result.sHa1, 0) }} MPa；[σH]₂ = {{ formatNumber(result.sHa2, 0) }} MPa；取 [σH] = <b>{{ formatNumber(result.sHa, 0) }} MPa</b></p>
        </div>
      </div>
      <div class="calc-step wide-step">
        <span class="step-number">4</span>
        <div>
          <strong>按齿面接触疲劳强度设计分度圆直径</strong>
          <p>d₁ₜ = ∛[2(ZH·Zε)²·(KₜT₁/φd)·((u+1)/u)·(ZE/[σH])²] = <b>{{ formatNumber(result.d1t, 2) }} mm</b></p>
        </div>
      </div>
      <div class="calc-step">
        <span class="step-number">5</span>
        <div>
          <strong>确定模数</strong>
          <p>m = d₁ₜ/z₁ = {{ formatNumber(result.mCalc, 3) }} mm → 取标准模数 m = <b>{{ formatNumber(result.m, 2) }} mm</b></p>
        </div>
      </div>
      <div class="calc-step wide-step">
        <span class="step-number">6</span>
        <div>
          <strong>主要几何尺寸</strong>
          <p>d₁ = m·z₁ = <b>{{ formatNumber(result.d1, 1) }} mm</b>；d₂ = m·z₂ = <b>{{ formatNumber(result.d2, 1) }} mm</b>；a = m(z₁+z₂)/2 = <b>{{ formatNumber(result.a, 1) }} mm</b></p>
          <p>b₂ = {{ result.b2 }} mm，b₁ = {{ result.b1 }} mm；da₁ = {{ formatNumber(result.da1, 1) }}，df₁ = {{ formatNumber(result.df1, 1) }} mm</p>
        </div>
      </div>
      <div class="calc-step">
        <span class="step-number">7</span>
        <div>
          <strong>圆周速度与载荷系数</strong>
          <p>v = π·d₁·n₁/60000 = {{ formatNumber(result.v, 2) }} m/s；Kv = {{ formatNumber(result.Kv, 3) }}；K = <b>{{ formatNumber(result.K, 3) }}</b></p>
        </div>
      </div>
      <div class="calc-step">
        <span class="step-number">8</span>
        <div>
          <strong>重合度校核</strong>
          <p>εα = <b>{{ formatNumber(result.eps, 3) }}</b> {{ result.eps > 1 ? '（>1，传动连续）' : '（<1，传动不连续！）' }}</p>
        </div>
      </div>
      <div class="calc-step wide-step">
        <span class="step-number">9</span>
        <div>
          <strong>齿面接触疲劳强度校核</strong>
          <p>σH = {{ formatNumber(result.sH, 1) }} MPa ≤ [σH] = {{ formatNumber(result.sHa, 0) }} MPa；SH = <b>{{ formatNumber(result.SH, 2) }}</b></p>
        </div>
      </div>
      <div class="calc-step wide-step">
        <span class="step-number">10</span>
        <div>
          <strong>齿根弯曲疲劳强度校核</strong>
          <p>σF₁ = {{ formatNumber(result.sF1, 1) }} MPa ≤ [σF]₁ = {{ formatNumber(result.sFa1, 0) }}（SF₁ = <b>{{ formatNumber(result.SF1, 2) }}</b>）</p>
          <p>σF₂ = {{ formatNumber(result.sF2, 1) }} MPa ≤ [σF]₂ = {{ formatNumber(result.sFa2, 0) }}（SF₂ = <b>{{ formatNumber(result.SF2, 2) }}</b>）</p>
        </div>
      </div>
      <div class="calc-step">
        <span class="step-number">11</span>
        <div>
          <strong>轴径估算</strong>
          <p>d ≥ A₀·∛(P/n₁) = 130×∛({{ formatNumber(inputs.P, 1) }}/{{ formatNumber(inputs.n1, 0) }}) = <b>{{ formatNumber(result.dShaft, 1) }} mm</b></p>
        </div>
      </div>
      <div class="calc-step">
        <span class="step-number">12</span>
        <div>
          <strong>轴承与效率</strong>
          <p>所需基本额定动载荷 C ≥ <b>{{ formatNumber(result.Creq, 2) }} kN</b>；总效率 η = <b>{{ formatNumber(result.eta * 100, 2) }}%</b>；P₂ = {{ formatNumber(result.P2, 2) }} kW；输出转矩 T₂ = {{ formatNumber(result.T2out / 1000, 2) }} N·m</p>
        </div>
      </div>
    </div>
    <div v-else class="empty-result">填写有效参数后显示设计计算过程。</div>
  </section>
</template>
