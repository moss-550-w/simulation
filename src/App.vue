<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useGearDesign } from './composables/useGearDesign';
import GearboxCanvas3D from './components/gear/GearboxCanvas3D.vue';
import GearCalcSteps from './components/gear/GearCalcSteps.vue';
import KeyConnectionTab from './components/gear/KeyConnectionTab.vue';
import GearCheckPanel from './components/gear/GearCheckPanel.vue';
import GearKpiBar from './components/gear/GearKpiBar.vue';
import GearParamPanel from './components/gear/GearParamPanel.vue';
import GearSensitivity from './components/gear/GearSensitivity.vue';

const {
  rawInputs,
  validationErrors,
  displayResult,
  displayInputs,
  statusMeta,
  updateNumericField,
  setGrade,
  setMaterial,
} = useGearDesign();

const activeTab = ref<'sim' | 'line' | 'calc' | 'check' | 'analysis' | 'keys'>('sim');
const tabs = [
  { id: 'sim', label: '传动仿真' },
  { id: 'line', label: '工业应用' },
  { id: 'calc', label: '设计计算' },
  { id: 'check', label: '强度校核' },
  { id: 'analysis', label: '参数分析' },
  { id: 'keys', label: '键连接校核' },
] as const;

// 开场动画：3.2s 单次（与 3D 场景动画同步）
const introVisible = ref(true);
const introFading = ref(false);
onMounted(() => {
  // 2.4s 后开始淡出（与场景 2.4~3.2s 标题淡入同步）
  setTimeout(() => { introFading.value = true; }, 2400);
  setTimeout(() => { introVisible.value = false; }, 3200);
});
</script>

<template>
  <!-- 开场动画遮罩（3.2s 单次） -->
  <div v-if="introVisible" class="intro-overlay" :class="{ fading: introFading }">
    <div class="intro-content">
      <div class="intro-gear">⚙️</div>
      <h1>二级圆柱齿轮减速器</h1>
      <p>新能源驱动应用可视化 · 输入传动・减速增扭・工业驱动</p>
      <div class="intro-progress"><span></span></div>
    </div>
  </div>

  <div class="app-shell">
    <header class="topbar">
      <div class="brand-block">
        <h1>单级直齿圆柱齿轮减速器</h1>
        <p>参数化设计 · GB/T 3480 简化强度校核 · Three.js 3D 装配与流水线数字孪生</p>
      </div>
      <div class="header-status">
        <span class="method-tag">教学简化模型</span>
        <span class="status-badge" :style="{ background: statusMeta.color }">{{ statusMeta.label }}</span>
      </div>
    </header>

    <main class="app-main">
      <div class="workspace">
        <GearParamPanel :inputs="rawInputs" :errors="validationErrors" @update-field="updateNumericField" @set-grade="setGrade" @set-material="setMaterial" />

        <section class="visual-column">
          <GearKpiBar :result="displayResult" />

          <div class="tabs">
            <button v-for="t in tabs" :key="t.id" type="button" :class="{ active: activeTab === t.id }" @click="activeTab = t.id">{{ t.label }}</button>
          </div>

          <div v-if="activeTab === 'sim'" class="tab-page">
            <GearboxCanvas3D v-if="displayResult" :result="displayResult" mode="sim" />
            <div v-else class="empty-result">填写有效参数后显示 3D 整机。</div>
          </div>
          <div v-if="activeTab === 'line'" class="tab-page">
            <GearboxCanvas3D v-if="displayResult" :result="displayResult" mode="line" />
            <div v-else class="empty-result">填写有效参数后显示工业应用场景。</div>
          </div>
          <div v-show="activeTab === 'calc'" class="tab-page">
            <GearCalcSteps :inputs="displayInputs" :result="displayResult" />
          </div>
          <div v-show="activeTab === 'check'" class="tab-page">
            <GearCheckPanel :result="displayResult" />
          </div>
          <div v-show="activeTab === 'analysis'" class="tab-page">
            <GearSensitivity :inputs="displayInputs" />
          </div>
          <div v-show="activeTab === 'keys'" class="tab-page">
            <KeyConnectionTab :gear-result="displayResult" />
          </div>
        </section>
      </div>
    </main>

    <footer class="app-footer">
      <span>单级直齿圆柱齿轮减速器 · GB/T 3480 简化模型 · 单位 N·mm/MPa/mm</span>
      <strong>本系统为教学简化模型，不是有限元分析或精确仿真软件。</strong>
    </footer>
  </div>
</template>
