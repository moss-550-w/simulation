<script setup lang="ts">
import { MATERIALS } from '../../domain/gear/data';
import type { GearMaterialKey, GearRawInputs, GearValidationErrors } from '../../domain/gear/types';

const props = defineProps<{
  inputs: GearRawInputs;
  errors: GearValidationErrors;
}>();

const emit = defineEmits<{
  updateField: [field: string, value: string];
  setGrade: [grade: GearRawInputs['grade']];
  setMaterial: [which: 'mat1' | 'mat2', key: GearMaterialKey];
}>();

function onUpdate(field: string, event: Event): void {
  emit('updateField', field, (event.target as HTMLInputElement).value);
}

function onGrade(event: Event): void {
  emit('setGrade', Number((event.target as HTMLSelectElement).value) as GearRawInputs['grade']);
}

function onMaterial(which: 'mat1' | 'mat2', event: Event): void {
  emit('setMaterial', which, (event.target as HTMLSelectElement).value as GearMaterialKey);
}
</script>

<template>
  <aside class="panel gear-param-panel" aria-label="齿轮参数输入">
    <div class="panel-heading">
      <span class="section-kicker">PARAMETERS</span>
      <h2>减速器参数</h2>
    </div>

    <div class="param-groups">
      <section class="param-group">
        <h3>工况参数</h3>
        <label class="param-row" :class="{ 'has-error': errors.P }">
          <span class="param-label">输入功率 P</span>
          <span class="input-with-unit">
            <input :value="inputs.P" type="number" min="1" max="100" step="0.5" aria-label="输入功率 P" @input="onUpdate('P', $event)" />
            <span>kW</span>
          </span>
        </label>
        <label class="param-row" :class="{ 'has-error': errors.n1 }">
          <span class="param-label">输入转速 n₁</span>
          <span class="input-with-unit">
            <input :value="inputs.n1" type="number" min="100" max="3000" step="10" aria-label="输入转速 n₁" @input="onUpdate('n1', $event)" />
            <span>r/min</span>
          </span>
        </label>
        <label class="param-row" :class="{ 'has-error': errors.i }">
          <span class="param-label">名义传动比 i</span>
          <span class="input-with-unit">
            <input :value="inputs.i" type="number" min="1.5" max="6" step="0.1" aria-label="名义传动比 i" @input="onUpdate('i', $event)" />
            <span></span>
          </span>
        </label>
        <label class="param-row" :class="{ 'has-error': errors.Lh }">
          <span class="param-label">工作寿命 Lh</span>
          <span class="input-with-unit">
            <input :value="inputs.Lh" type="number" min="1000" max="100000" step="1000" aria-label="工作寿命 Lh" @input="onUpdate('Lh', $event)" />
            <span>h</span>
          </span>
        </label>
      </section>

      <section class="param-group">
        <h3>齿轮参数</h3>
        <label class="param-row" :class="{ 'has-error': errors.z1 }">
          <span class="param-label">小齿轮齿数 z₁</span>
          <span class="input-with-unit">
            <input :value="inputs.z1" type="number" min="14" max="50" step="1" aria-label="小齿轮齿数 z₁" @input="onUpdate('z1', $event)" />
            <span>齿</span>
          </span>
        </label>
        <label class="param-row" :class="{ 'has-error': errors.phi_d }">
          <span class="param-label">齿宽系数 φd</span>
          <span class="input-with-unit">
            <input :value="inputs.phi_d" type="number" min="0.4" max="1.4" step="0.05" aria-label="齿宽系数 φd" @input="onUpdate('phi_d', $event)" />
            <span></span>
          </span>
        </label>
        <label class="param-row">
          <span class="param-label">精度等级</span>
          <select :value="inputs.grade" aria-label="精度等级" @change="onGrade">
            <option :value="6">6级（高精度）</option>
            <option :value="7">7级</option>
            <option :value="8">8级（常用）</option>
            <option :value="9">9级</option>
          </select>
        </label>
      </section>

      <section class="param-group">
        <h3>材料与载荷</h3>
        <label class="param-row" :class="{ 'has-error': errors.KA }">
          <span class="param-label">使用系数 KA</span>
          <span class="input-with-unit">
            <input :value="inputs.KA" type="number" min="1.0" max="2.0" step="0.05" aria-label="使用系数 KA" @input="onUpdate('KA', $event)" />
            <span></span>
          </span>
        </label>
        <label class="param-row">
          <span class="param-label">小齿轮材料</span>
          <select :value="inputs.mat1" aria-label="小齿轮材料" @change="onMaterial('mat1', $event)">
            <option v-for="(mat, key) in MATERIALS" :key="key" :value="key">{{ mat.name }}</option>
          </select>
        </label>
        <label class="param-row">
          <span class="param-label">大齿轮材料</span>
          <select :value="inputs.mat2" aria-label="大齿轮材料" @change="onMaterial('mat2', $event)">
            <option v-for="(mat, key) in MATERIALS" :key="key" :value="key">{{ mat.name }}</option>
          </select>
        </label>
      </section>
    </div>
  </aside>
</template>
