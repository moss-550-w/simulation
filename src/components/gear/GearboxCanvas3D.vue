<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { IndustrialMountScene } from '../../visualization/three/IndustrialMountScene';
import { GearboxScene } from '../../visualization/three/GearboxScene';
import type { GearDesignResult } from '../../domain/gear/types';

const props = withDefaults(defineProps<{
  result: GearDesignResult | null;
  /** 'sim' 显示整机装配（齿轮传动）；'line' 显示工业应用挂载场景（半剖视+爆炸） */
  mode?: 'sim' | 'line';
}>(), { mode: 'sim' });

const gearboxRef = ref<HTMLElement | null>(null);
const industrialRef = ref<HTMLElement | null>(null);
let gearboxScene: GearboxScene | null = null;
let industrialScene: IndustrialMountScene | null = null;
const playing = ref(false);
const speed = ref(1);
const autoRotate = ref(false);
const exploded = ref(false);

function applyGearboxUpdate(r: GearDesignResult): void {
  gearboxScene?.update({
    d1: r.d1, d2: r.d2, m: r.m, a: r.a, b: r.b2,
    z1: r.z1, z2: r.z2, u: r.u,
    zm: r.zm, z3: r.z3, m2: r.m2, dMid: r.dMid, d3: r.d3, a2: r.a2, i2: r.i2,
  });
}

function applyIndustrialUpdate(r: GearDesignResult): void {
  const params = {
    d1: r.d1, d2: r.d2, m: r.m, a: r.a, b: r.b2,
    z1: r.z1, z2: r.z2, u: r.u,
    zm: r.zm, z3: r.z3, m2: r.m2, dMid: r.dMid, d3: r.d3, a2: r.a2, i2: r.i2,
  };
  if (industrialScene) {
    industrialScene.update(params);
  } else if (industrialRef.value) {
    industrialScene = new IndustrialMountScene(industrialRef.value);
    industrialScene.update(params);
  }
}

onMounted(() => {
  if (props.mode === 'sim' && gearboxRef.value) {
    gearboxScene = new GearboxScene(gearboxRef.value);
    if (props.result) applyGearboxUpdate(props.result);
  }
  if (props.mode === 'line' && industrialRef.value && props.result) {
    applyIndustrialUpdate(props.result);
  }
});

watch(() => props.result, (r) => {
  if (!r) return;
  if (props.mode === 'sim') applyGearboxUpdate(r);
  else applyIndustrialUpdate(r);
});

watch(playing, (v) => {
  gearboxScene?.setPlaying(v);
  industrialScene?.setPlaying(v);
});

watch(speed, (v) => {
  gearboxScene?.setSpeed(v);
  industrialScene?.setSpeed(v);
});

watch(autoRotate, (v) => {
  industrialScene?.setAutoRotate(v);
});

watch(exploded, (v) => {
  industrialScene?.setExploded(v);
});

function resetView(): void {
  gearboxScene?.resetView();
  industrialScene?.resetView();
}

onUnmounted(() => {
  gearboxScene?.dispose();
  industrialScene?.dispose();
  gearboxScene = null;
  industrialScene = null;
});
</script>

<template>
  <div class="gearbox-canvas3d">
    <div class="canvas-toolbar">
      <button type="button" @click="playing = !playing">{{ playing ? '⏸ 暂停' : '▶ 播放传动' }}</button>
      <button v-if="mode === 'line'" type="button" @click="exploded = !exploded">
        {{ exploded ? '📦 装配视图' : '💥 爆炸视图' }}
      </button>
      <button v-if="mode === 'line'" type="button" @click="autoRotate = !autoRotate">
        {{ autoRotate ? '🛑 停止旋转' : '🔄 自动旋转' }}
      </button>
      <button type="button" @click="resetView">↺ 重置视角</button>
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
      <div v-else class="view-panel industrial-view">
        <h3>半剖视动力流 · 爆炸视图（二级圆柱齿轮减速器）</h3>
        <div ref="industrialRef" class="canvas-container"></div>
        <div class="industry-info">
          <h4>应用场景：辊道输送机驱动装置</h4>
          <p>本减速器作为 <strong>辊道输送机</strong> 的驱动单元，安装在辊道头部（驱动端）。</p>
          <ul>
            <li><strong>动力流</strong>：电机 → 输入轴（z₁ 小齿轮）→ 中间轴（z₂ 大齿轮 + z_m 小齿轮）→ 输出轴（z₃ 大齿轮）→ 驱动辊</li>
            <li><strong>减速增扭</strong>：总传动比 i = u₁ × u₂，输出转速 n₃ = n₁ / i，输出转矩 T₃ ≈ T₁ × i × η²</li>
            <li><strong>典型用途</strong>：物流分拣线、汽车焊装线、仓储出入库辊道输送</li>
          </ul>
          <p class="industry-hint">💡 点击「▶ 播放传动」：齿轮联动 + 辊子转动 + 货物沿辊道输送。</p>
        </div>
      </div>
    </div>
  </div>
</template>
