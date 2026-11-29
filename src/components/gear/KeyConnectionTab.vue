<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useKeySimulation } from '../../composables/useKeySimulation';
import FormulaPanel from '../FormulaPanel.vue';
import MaterialPanel from '../MaterialPanel.vue';
import ParamPanel from '../ParamPanel.vue';
import ResultPanel from '../ResultPanel.vue';
import SimulationCanvas from '../SimulationCanvas.vue';
import type { GearDesignResult } from '../../domain/gear/types';

const props = defineProps<{
  gearResult: GearDesignResult | null;
}>();

const {
  rawInputs,
  validationErrors,
  displayResult,
  displayInputs,
  canvasResult,
  status,
  recommendedKey,
  dimensionMode,
  showFormulas,
  showDimensions,
  updateNumericField,
  setKeyType,
  setEnableShear,
  setDimensionMode,
  setViewOption,
  applyRecommendedKey,
  loadRawInputs,
} = useKeySimulation();

const filled = ref(false);

function fillFromGear(): void {
  if (!props.gearResult) return;
  loadRawInputs({
    ...rawInputs,
    d: String(Math.round(props.gearResult.dShaft)),
    T: String(Math.round(props.gearResult.T1 / 1000)),
  });
  filled.value = true;
}

onMounted(() => {
  if (props.gearResult && !filled.value) {
    fillFromGear();
  }
});
</script>

<template>
  <div class="key-connection-tab">
    <div class="key-header">
      <h3>轴-毂-键连接校核（平键子模块）</h3>
      <p v-if="gearResult" class="key-hint">
        已按减速器结果预填：轴径 d ≈ {{ Math.round(gearResult.dShaft) }} mm，转矩 T ≈ {{ Math.round(gearResult.T1 / 1000) }} N·m。
        可在此基础上调整键尺寸与材料参数。
      </p>
      <p v-else class="key-hint">请先完成减速器设计，再预填轴径与转矩。</p>
      <button v-if="gearResult" type="button" class="btn ghost" @click="fillFromGear">以减速器结果重新填充</button>
    </div>

    <div class="key-layout">
      <div class="key-sidebar">
        <ParamPanel
          :inputs="rawInputs"
          :errors="validationErrors"
          :recommended="recommendedKey"
          :dimension-mode="dimensionMode"
          :show-formulas="showFormulas"
          :show-dimensions="showDimensions"
          @update-field="updateNumericField"
          @update-type="setKeyType"
          @update-shear="setEnableShear"
          @update-mode="setDimensionMode"
          @update-option="setViewOption"
          @apply-recommendation="applyRecommendedKey"
        />
        <MaterialPanel :inputs="rawInputs" :errors="validationErrors" @update-field="updateNumericField" />
      </div>
      <div class="key-main">
        <SimulationCanvas :inputs="displayInputs" :result="canvasResult" :status="status" :show-dimensions="showDimensions" />
      </div>
    </div>

    <div class="key-results">
      <ResultPanel :result="displayResult" :status="status" :errors="validationErrors" />
      <FormulaPanel v-if="showFormulas" :inputs="displayInputs" :result="displayResult" />
    </div>
  </div>
</template>
