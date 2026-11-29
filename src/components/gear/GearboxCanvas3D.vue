<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { AssemblyLine } from '../../visualization/three/AssemblyLine';
import { GearboxScene } from '../../visualization/three/GearboxScene';
import type { GearDesignResult } from '../../domain/gear/types';

const props = withDefaults(defineProps<{
  result: GearDesignResult | null;
  /** 'sim' 只显示整机装配（齿轮传动）；'line' 只显示装配流水线数字孪生 */
  mode?: 'sim' | 'line';
}>(), { mode: 'sim' });

const gearboxRef = ref<HTMLElement | null>(null);
const assemblyRef = ref<HTMLElement | null>(null);
let gearboxScene: GearboxScene | null = null;
let assemblyLine: AssemblyLine | null = null;
const playing = ref(true);
const speed = ref(1);

function applyGearboxUpdate(r: GearDesignResult): void {
  gearboxScene?.update({
    d1: r.d1,
    d2: r.d2,
    m: r.m,
    a: r.a,
    b: r.b2,
    z1: r.z1,
    z2: r.z2,
    u: r.u,
    zm: r.zm,
    z3: r.z3,
    m2: r.m2,
    dMid: r.dMid,
    d3: r.d3,
    a2: r.a2,
    i2: r.i2,
  });
}

function applyAssemblyUpdate(r: GearDesignResult): void {
  const params = { d1: r.d1, d2: r.d2, m: r.m, a: r.a, b: r.b2, z1: r.z1, z2: r.z2 };
  if (assemblyLine) {
    assemblyLine.update(params);
  } else if (assemblyRef.value) {
    assemblyLine = new AssemblyLine(assemblyRef.value, params);
  }
}

onMounted(() => {
  if (props.mode === 'sim' && gearboxRef.value) {
    gearboxScene = new GearboxScene(gearboxRef.value);
    // 关键：immediate watch 在 onMounted 之前已执行过一次（此时 scene 尚未创建），
    // 场景创建完成后必须立即把当前 result 灌进去，否则整机装配视图为空
    if (props.result) applyGearboxUpdate(props.result);
  }
  if (props.mode === 'line' && assemblyRef.value && props.result) {
    applyAssemblyUpdate(props.result);
  }
});

watch(() => props.result, (r) => {
  if (!r) return;
  if (props.mode === 'sim') applyGearboxUpdate(r);
  else applyAssemblyUpdate(r);
});

watch(playing, (v) => {
  gearboxScene?.setPlaying(v);
  assemblyLine?.setPlaying(v);
});

watch(speed, (v) => {
  gearboxScene?.setSpeed(v);
  assemblyLine?.setSpeed(v);
});

function resetView(): void {
  gearboxScene?.resetView();
}

onUnmounted(() => {
  gearboxScene?.dispose();
  assemblyLine?.dispose();
  gearboxScene = null;
  assemblyLine = null;
});
</script>

<template>
  <div class="gearbox-canvas3d">
    <div class="canvas-toolbar">
      <button type="button" @click="playing = !playing">{{ playing ? '⏸ 暂停' : '▶ 播放' }}</button>
      <button type="button" v-if="mode === 'sim'" @click="resetView">↺ 重置视角</button>
      <label class="speed-ctrl">
        <span>速度</span>
        <input v-model.number="speed" type="range" min="0.2" max="3" step="0.1" />
        <span>{{ speed.toFixed(1) }}×</span>
      </label>
    </div>

    <div class="canvas-views" :class="{ single: true }">
      <div v-if="mode === 'sim'" class="view-panel">
        <h3>整机装配 · 齿轮传动仿真</h3>
        <div ref="gearboxRef" class="canvas-container"></div>
      </div>
      <div v-else class="view-panel">
        <h3>装配流水线（3D 数字孪生）</h3>
        <div ref="assemblyRef" class="canvas-container"></div>
      </div>
    </div>
  </div>
</template>
