import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createGearGeometry, createHousingGeometry, createShaftGeometry } from './gearGeometry';

export interface GearboxSceneParams {
  d1: number;
  d2: number;
  m: number;
  a: number;
  b: number;
  z1: number;
  z2: number;
  u: number;
  // 第二级（中间轴小齿轮 z_m → 输出大齿轮 z3）
  zm: number;
  z3: number;
  m2: number;
  dMid: number;
  d3: number;
  a2: number;
  i2: number;
}

export class GearboxScene {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  /** 第一级：输入小齿轮 z1 */
  private gear1: THREE.Mesh | null = null;
  /** 第一级：中间轴大齿轮 z2（与 z_m 同轴固连） */
  private gear2: THREE.Mesh | null = null;
  /** 第二级：中间轴小齿轮 z_m（与 z2 同转速） */
  private gearMid: THREE.Mesh | null = null;
  /** 第二级：输出大齿轮 z3 */
  private gear3: THREE.Mesh | null = null;
  /** 输入轴 */
  private shaft1: THREE.Mesh | null = null;
  /** 中间轴（贯穿 z2 和 z_m） */
  private shaftMid: THREE.Mesh | null = null;
  /** 输出轴 */
  private shaft3: THREE.Mesh | null = null;
  private housing: THREE.Mesh | null = null;
  private angle1 = 0;
  private playing = true;
  private speed = 1;
  private u1 = 1;
  private u2 = 1;
  private rafId = 0;
  private resizeObserver: ResizeObserver;

  constructor(private container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const initW = Math.max(container.clientWidth, 320);
    const initH = Math.max(container.clientHeight, 360);
    this.renderer.setSize(initW, initH);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#f0f4f8');

    this.camera = new THREE.PerspectiveCamera(45, initW / initH, 1, 5000);
    this.camera.position.set(0, 60, 350);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;

    const ambient = new THREE.AmbientLight(0xffffff, 0.7);
    const dir = new THREE.DirectionalLight(0xffffff, 1.2);
    dir.position.set(100, 200, 150);
    this.scene.add(ambient, dir);

    const grid = new THREE.GridHelper(800, 20, 0xcccccc, 0xe2e8f0);
    grid.position.y = -120;
    this.scene.add(grid);

    this.resizeObserver = new ResizeObserver(() => {
      this.onResize();
    });
    this.resizeObserver.observe(container);

    this.animate();
  }

  private onResize(): void {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w === 0 || h === 0) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private disposeMesh(mesh: THREE.Mesh | null): void {
    if (!mesh) return;
    this.scene.remove(mesh);
    mesh.geometry.dispose();
    (mesh.material as THREE.Material).dispose();
  }

  update(params: GearboxSceneParams): void {
    this.disposeMesh(this.gear1);
    this.disposeMesh(this.gear2);
    this.disposeMesh(this.gearMid);
    this.disposeMesh(this.gear3);
    this.disposeMesh(this.shaft1);
    this.disposeMesh(this.shaftMid);
    this.disposeMesh(this.shaft3);
    this.disposeMesh(this.housing);

    this.u1 = params.u;
    this.u2 = params.i2;

    // 单一缩放单位源：所有几何尺寸统一乘以 scale
    const scale = 2;

    // 三轴沿 X 布置：
    //   输入轴（z1）  → x = -a1 （z1 与 z2 中心距 a）
    //   中间轴（z2+z_m）→ x = 0
    //   输出轴（z3）  → x = +a2 （z_m 与 z3 中心距 a2）
    const xIn = -params.a * scale;
    const xMid = 0;
    const xOut = params.a2 * scale;

    // 沿 Z 方向分层：第一级啮合面（z1+z2）在 z=0，第二级啮合面（z_m+z3）在 z=+层厚
    // 这样两级在空间上不重叠，相机俯视 3/4 视角可同时看到两层
    const layerZ = params.b * scale * 0.9;

    // 轴径（轮毂 bore 直径）
    const bore1 = Math.max(params.d1 * scale * 0.15, 6);
    const boreMid = Math.max(params.dMid * scale * 0.15, 6);
    const bore3 = Math.max(params.d3 * scale * 0.12, 6);

    // 第一级小齿轮 z1（输入，蓝色）——在第一层
    const faceW1 = params.b * scale * 0.35;
    const g1Geo = createGearGeometry({ teeth: params.z1, module: params.m * scale, faceWidth: faceW1, boreDiameter: bore1 });
    this.gear1 = new THREE.Mesh(g1Geo, new THREE.MeshStandardMaterial({ color: '#3b82f6', metalness: 0.3, roughness: 0.6 }));
    this.gear1.position.set(xIn, 0, 0);

    // 第一级大齿轮 z2（中间轴，橙色）——在第一层，与 z1 啮合
    const g2Geo = createGearGeometry({ teeth: params.z2, module: params.m * scale, faceWidth: faceW1, boreDiameter: boreMid });
    this.gear2 = new THREE.Mesh(g2Geo, new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.3, roughness: 0.6 }));
    this.gear2.position.set(xMid, 0, 0);

    // 第二级小齿轮 z_m（中间轴，绿色）——在第二图层，与 z2 同轴固连
    const faceW2 = params.b * scale * 0.35;
    const gMidGeo = createGearGeometry({ teeth: params.zm, module: params.m2 * scale, faceWidth: faceW2, boreDiameter: boreMid });
    this.gearMid = new THREE.Mesh(gMidGeo, new THREE.MeshStandardMaterial({ color: '#22c55e', metalness: 0.3, roughness: 0.6 }));
    this.gearMid.position.set(xMid, 0, layerZ);

    // 第二级大齿轮 z3（输出，紫色）——在第二图层，与 z_m 啮合
    const g3Geo = createGearGeometry({ teeth: params.z3, module: params.m2 * scale, faceWidth: faceW2, boreDiameter: bore3 });
    this.gear3 = new THREE.Mesh(g3Geo, new THREE.MeshStandardMaterial({ color: '#a855f7', metalness: 0.3, roughness: 0.6 }));
    this.gear3.position.set(xOut, 0, layerZ);

    // 三根轴：从齿轮轮毂中心穿过，只在壳体两端留出伸出端
    const gearPackZ = layerZ + faceW1;
    const shaftLen = gearPackZ + 80; // 两端各伸出 40
    const centerZ = gearPackZ / 2 - faceW1 / 2;
    this.shaft1 = new THREE.Mesh(
      createShaftGeometry(bore1, shaftLen),
      new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.6, roughness: 0.4 }),
    );
    this.shaft1.rotation.x = Math.PI / 2;
    this.shaft1.position.set(xIn, 0, centerZ);

    this.shaftMid = new THREE.Mesh(
      createShaftGeometry(boreMid, shaftLen),
      new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.6, roughness: 0.4 }),
    );
    this.shaftMid.rotation.x = Math.PI / 2;
    this.shaftMid.position.set(xMid, 0, centerZ);

    this.shaft3 = new THREE.Mesh(
      createShaftGeometry(bore3, shaftLen),
      new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.6, roughness: 0.4 }),
    );
    this.shaft3.rotation.x = Math.PI / 2;
    this.shaft3.position.set(xOut, 0, centerZ);

    // 箱体：覆盖三轴 + 两层 Z 厚度
    const totalW = (params.a + params.a2) * scale + 200;
    const totalZ = shaftLen + 40;
    this.housing = new THREE.Mesh(
      createHousingGeometry(totalW, params.d3 * scale + 80, totalZ),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', transparent: true, opacity: 0.15, roughness: 0.8 }),
    );
    this.housing.position.set((xIn + xOut) / 2, 0, centerZ);

    this.scene.add(this.gear1, this.gear2, this.gearMid, this.gear3, this.shaft1, this.shaftMid, this.shaft3, this.housing);

    // 相机 3/4 俯视视角：能同时看到第一层（z1+z2）和第二层（z_m+z3）
    const midX = (xIn + xOut) / 2;
    this.camera.position.set(midX, params.d3 * scale * 1.4, centerZ + (params.a + params.a2) * scale * 1.5);
    this.controls.target.set(midX, 0, centerZ);
    this.controls.update();
  }

  setPlaying(playing: boolean): void {
    this.playing = playing;
  }

  setSpeed(speed: number): void {
    this.speed = speed;
  }

  resetView(): void {
    this.camera.position.set(0, 60, 350);
    this.controls.target.set(0, 0, 0);
  }

  private animate = (): void => {
    this.rafId = requestAnimationFrame(this.animate);
    if (this.playing) {
      // 传动链角速度递推：
      //   ω1 = base（输入）
      //   ω2 = -ω1/u1     （z1 外啮合 z2，反向）
      //   ω_m = ω2        （z2 与 z_m 同轴固连，同速同向）
      //   ω3 = -ω_m/u2    （z_m 外啮合 z3，反向）
      this.angle1 += 0.02 * this.speed;
      const angMid = -this.angle1 / this.u1;
      const angOut = -angMid / this.u2;
      if (this.gear1) this.gear1.rotation.z = this.angle1;
      if (this.gear2) this.gear2.rotation.z = angMid;
      if (this.gearMid) this.gearMid.rotation.z = angMid;
      if (this.gear3) this.gear3.rotation.z = angOut;
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.disposeMesh(this.gear1);
    this.disposeMesh(this.gear2);
    this.disposeMesh(this.gearMid);
    this.disposeMesh(this.gear3);
    this.disposeMesh(this.shaft1);
    this.disposeMesh(this.shaftMid);
    this.disposeMesh(this.shaft3);
    this.disposeMesh(this.housing);
    this.controls.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
