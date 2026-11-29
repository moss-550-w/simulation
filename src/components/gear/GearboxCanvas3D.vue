<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { AssemblyLine } from '../../visualization/three/AssemblyLine';
import { GearboxScene } from '../../visualization/three/GearboxScene';
import type { GearDesignResult } from '../../domain/gear/types';

const props = defineProps<{
  result: GearDesignResult | null;
}>();

const gearboxRef = ref<HTMLElement | null>(null);
const assemblyRef = ref<HTMLElement | null>(null);
let gearboxScene: GearboxScene | null = null;
let assemblyLine: AssemblyLine | null = null;
const playing = ref(true);
const speed = ref(1);

onMounted(() => {
  if (gearboxRef.value) {
    gearboxScene = new GearboxScene(gearboxRef.value);
  }
  if (assemblyRef.value && props.result) {
    assemblyLine = new AssemblyLine(assemblyRef.value, {
      d1: props.result.d1,
      d2: props.result.d2,
      m: props.result.m,
      a: props.result.a,
      b: props.result.b2,
      z1: props.result.z1,
      z2: props.result.z2,
    });
  }
});

watch(() => props.result, (r) => {
  if (r && gearboxScene) {
    gearboxScene.update({
      d1: r.d1,
      d2: r.d2,
      m: r.m,
      a: r.a,
      b: r.b2,
      z1: r.z1,
      z2: r.z2,
      u: r.u,
    });
  }
  if (r && assemblyLine) {
    assemblyLine.update({
      d1: r.d1,
      d2: r.d2,
      m: r.m,
      a: r.a,
      b: r.b2,
      z1: r.z1,
      z2: r.z2,
    });
  }
}, { immediate: true });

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
});
</script>

<template>
  <div class="gearbox-canvas3d">
    <div class="canvas-toolbar">
      <button type="button" @click="playing = !playing">{{ playing ? '⏸ 暂停' : '▶ 播放' }}</button>
      <button type="button" @click="resetView">↺ 重置视角</button>
      <label class="speed-ctrl">
        <span>速度</span>
        <input v-model.number="speed" type="range" min="0.2" max="3" step="0.1" />
        <span>{{ speed.toFixed(1) }}×</span>
      </label>
    </div>
    <div class="canvas-views">
      <div class="view-panel">
        <h3>整机装配（3D）</h3>
        <div ref="gearboxRef" class="canvas-container"></div>
      </div>
      <div class="view-panel">
        <h3>装配流水线（3D 数字孪生）</h3>
        <div ref="assemblyRef" class="canvas-container"></div>
      </div>
    </div>
  </div>
</template>
