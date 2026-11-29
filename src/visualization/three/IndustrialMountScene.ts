import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createGearGeometry, createShaftGeometry } from './gearGeometry';

export interface IndustrialMountParams {
  d1: number;
  d2: number;
  m: number;
  a: number;
  b: number;
  z1: number;
  z2: number;
  u: number;
  zm: number;
  z3: number;
  m2: number;
  dMid: number;
  d3: number;
  a2: number;
  i2: number;
}

/** 单个爆炸零件：记录装配位与爆炸位 */
interface ExplodablePart {
  mesh: THREE.Object3D;
  assembledPos: THREE.Vector3;
  explodedPos: THREE.Vector3;
}

/**
 * 二级圆柱齿轮减速器：半剖视动力流 + 爆炸视图（A+B 综合）
 * - 半剖壳体（前后两端盖可隐藏 / 半透明）
 * - PBR 材质：发黑合金钢齿轮、抛光钢轴、哑光铸造壳体
 * - 动力流发光箭头（蓝色自发光）从输入轴→啮合区→输出轴
 * - 爆炸视图：零件沿 Z 轴分层散开，lerp 过渡
 * - 默认静止，自动旋转可选
 */
export class IndustrialMountScene {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;

  // 零件组（每根轴：轴、齿轮、轴承）
  private parts: ExplodablePart[] = [];
  private gear1: THREE.Mesh | null = null;
  private gear2: THREE.Mesh | null = null;
  private gearMid: THREE.Mesh | null = null;
  private gear3: THREE.Mesh | null = null;
  private shaft1: THREE.Mesh | null = null;
  private shaftMid: THREE.Mesh | null = null;
  private shaft3: THREE.Mesh | null = null;
  private keys: THREE.Mesh[] = [];
  private bearings: THREE.Mesh[] = [];
  private housingFront: THREE.Mesh | null = null;
  private housingBack: THREE.Mesh | null = null;
  private endCapFront: THREE.Mesh | null = null;
  private endCapBack: THREE.Mesh | null = null;

  // 动力流箭头（发光）
  private powerArrows: THREE.Mesh[] = [];

  // 状态
  private angle1 = 0;
  private playing = false; // 默认静止（静态页友好）
  private autoRotate = false;
  private speed = 1;
  private u1 = 1;
  private u2 = 1;
  /** 0 = 装配状态，1 = 爆炸状态 */
  private explodeT = 0;
  private explodeTarget = 0;
  private rafId = 0;
  private resizeObserver: ResizeObserver;

  // ===== 开场动画状态机（3.2s 单次）=====
  private introPhase: 'idle' | 'background' | 'assemble' | 'powerflow' | 'testspin' | 'done' = 'idle';
  private introStart = 0;
  /** 试转角度（半圈 = π） */
  private testSpinAngle = 0;

  constructor(private container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const initW = Math.max(container.clientWidth, 320);
    const initH = Math.max(container.clientHeight, 360);
    this.renderer.setSize(initW, initH);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0f172a');
    this.scene.fog = new THREE.Fog('#0f172a', 1000, 2500);

    this.camera = new THREE.PerspectiveCamera(45, initW / initH, 1, 5000);
    this.camera.position.set(250, 220, 450);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.target.set(0, 0, 0);

    // 工业质感灯光
    const ambient = new THREE.AmbientLight(0xffffff, 0.3);
    this.scene.add(ambient);

    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(200, 300, 250);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -500;
    key.shadow.camera.right = 500;
    key.shadow.camera.top = 500;
    key.shadow.camera.bottom = -500;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0x60a5fa, 0.7);
    rim.position.set(-250, 150, -250);
    this.scene.add(rim);

    const fill = new THREE.DirectionalLight(0xfbbf24, 0.3);
    fill.position.set(-200, 100, 200);
    this.scene.add(fill);

    // 地面
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(2000, 2000),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.9, metalness: 0.1 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -120;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const grid = new THREE.GridHelper(1200, 30, 0x334155, 0x1e293b);
    grid.position.y = -119.5;
    this.scene.add(grid);

    // ===== 背景剪影：辊道输送机（半透明，不抢主体）=====
    this.buildConveyorSilhouette();

    this.resizeObserver = new ResizeObserver(() => this.onResize());
    this.resizeObserver.observe(container);

    this.animate();
  }

  // 背景剪影：辊道输送机
  private conveyorGroup: THREE.Group | null = null;
  private rollerGroups: THREE.Group[] = [];
  private cargoBoxes: THREE.Mesh[] = [];

  /**
   * 辊道输送机剪影：减速器在驱动端（一端），输出轴与驱动辊同轴
   * 布局：减速器 → 驱动辊 → 从动辊 → ... → 从动辊（货物向右输送）
   */
  private buildConveyorSilhouette(): void {
    this.conveyorGroup = new THREE.Group();

    // 安装底板（减速器座在辊道驱动端左侧）
    const basePlate = new THREE.Mesh(
      new THREE.BoxGeometry(300, 14, 220),
      new THREE.MeshStandardMaterial({
        color: '#475569', metalness: 0.6, roughness: 0.5,
        transparent: true, opacity: 0.55,
      }),
    );
    basePlate.position.set(-350, -100, 0);
    basePlate.receiveShadow = true;
    this.conveyorGroup.add(basePlate);

    // 辊道底板（从驱动端向右延伸）
    const trackPlate = new THREE.Mesh(
      new THREE.BoxGeometry(900, 10, 200),
      new THREE.MeshStandardMaterial({
        color: '#334155', metalness: 0.5, roughness: 0.6,
        transparent: true, opacity: 0.5,
      }),
    );
    trackPlate.position.set(150, -95, 0);
    trackPlate.receiveShadow = true;
    this.conveyorGroup.add(trackPlate);

    // 两侧框架（沿 X 延伸，从驱动端向右）
    const frameMat = new THREE.MeshStandardMaterial({
      color: '#334155', metalness: 0.5, roughness: 0.6,
      transparent: true, opacity: 0.5,
    });
    const frameGeo = new THREE.BoxGeometry(900, 20, 8);
    const frameL = new THREE.Mesh(frameGeo, frameMat);
    frameL.position.set(150, -80, -95);
    const frameR = new THREE.Mesh(frameGeo, frameMat);
    frameR.position.set(150, -80, 95);
    this.conveyorGroup.add(frameL, frameR);

    // 辊子（沿 X 排列，轴线沿 Z，用 Group 包裹避免 rotation 覆盖）
    const rollerGeo = new THREE.CylinderGeometry(10, 10, 180, 14);
    const rollerMat = new THREE.MeshStandardMaterial({
      color: '#94a3b8', metalness: 0.7, roughness: 0.4,
      transparent: true, opacity: 0.75,
    });
    // 第一个辊子是驱动辊（与减速器输出轴同轴），其余是从动辊
    for (let i = 0; i <= 8; i++) {
      const rollerGroup = new THREE.Group();
      const roller = new THREE.Mesh(rollerGeo, rollerMat);
      roller.rotation.x = Math.PI / 2; // 横放：轴线从 Y 转到 Z
      roller.castShadow = true;
      rollerGroup.add(roller);
      rollerGroup.position.set(-200 + i * 100, -70, 0);
      this.conveyorGroup.add(rollerGroup);
      this.rollerGroups.push(rollerGroup);
    }

    // 货物箱子（放在辊子上方，沿 X 从驱动端向右移动）
    const cargoMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.3, roughness: 0.6 });
    const cargoGeo = new THREE.BoxGeometry(50, 40, 60);
    for (let i = 0; i < 3; i++) {
      const box = new THREE.Mesh(cargoGeo, cargoMat.clone());
      box.position.set(-150 + i * 350, -55, 0);
      box.castShadow = true;
      this.conveyorGroup.add(box);
      this.cargoBoxes.push(box);
    }

    this.scene.add(this.conveyorGroup);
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

  private addExplodable(mesh: THREE.Object3D, assembled: THREE.Vector3, explodedOffset: THREE.Vector3): void {
    this.parts.push({
      mesh,
      assembledPos: assembled.clone(),
      explodedPos: assembled.clone().add(explodedOffset),
    });
    this.scene.add(mesh);
  }

  /** 创建一个动力流箭头（蓝色自发光） */
  private makeArrow(dir: THREE.Vector3, length: number): THREE.Mesh {
    const geo = new THREE.ConeGeometry(length * 0.08, length * 0.25, 12);
    const mat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#38bdf8',
      emissiveIntensity: 1.5,
      metalness: 0.2,
      roughness: 0.3,
    });
    const arrow = new THREE.Mesh(geo, mat);
    // 锥尖指向 dir
    arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    return arrow;
  }

  update(params: IndustrialMountParams): void {
    // 清理旧零件
    this.parts = [];
    [this.gear1, this.gear2, this.gearMid, this.gear3,
     this.shaft1, this.shaftMid, this.shaft3,
     this.housingFront, this.housingBack,
     this.endCapFront, this.endCapBack].forEach((m) => this.disposeMesh(m));
    this.keys.forEach((m) => this.disposeMesh(m));
    this.bearings.forEach((m) => this.disposeMesh(m));
    this.powerArrows.forEach((m) => this.disposeMesh(m));
    this.keys = [];
    this.bearings = [];
    this.powerArrows = [];

    this.u1 = params.u;
    this.u2 = params.i2;

    const scale = 2;
    // 减速器整体置于底板上方（y=-80），输出轴（xOut）对齐驱动辊（x=-200）
    const baseY = -80;
    // 让输出轴位置 xOut ≈ -200（驱动辊位置），整体平移
    const xOut = -200;
    const xMid = xOut - params.a2 * scale;
    const xIn = xMid - params.a * scale;
    const layerZ = params.b * scale * 0.9;

    // 轴径 = bore 直径
    const bore1 = Math.max(params.d1 * scale * 0.15, 6);
    const boreMid = Math.max(params.dMid * scale * 0.15, 6);
    const bore3 = Math.max(params.d3 * scale * 0.12, 6);

    const faceW = params.b * scale * 0.35;
    const gearPackZ = layerZ + faceW;
    const shaftLen = gearPackZ + 80;
    const centerZ = gearPackZ / 2 - faceW / 2;

    // 爆炸沿 Z 轴散开的步长
    const explodeStep = 130;

    // ===== 齿轮（发黑合金钢 PBR）=====
    const gearMat = new THREE.MeshStandardMaterial({ color: '#1f2937', metalness: 0.85, roughness: 0.35 });
    const gearMat2 = new THREE.MeshStandardMaterial({ color: '#374151', metalness: 0.85, roughness: 0.35 });

    this.gear1 = new THREE.Mesh(
      createGearGeometry({ teeth: params.z1, module: params.m * scale, faceWidth: faceW, boreDiameter: bore1 }),
      gearMat,
    );
    this.gear1.castShadow = true;

    this.gear2 = new THREE.Mesh(
      createGearGeometry({ teeth: params.z2, module: params.m * scale, faceWidth: faceW, boreDiameter: boreMid }),
      gearMat2,
    );
    this.gear2.castShadow = true;

    this.gearMid = new THREE.Mesh(
      createGearGeometry({ teeth: params.zm, module: params.m2 * scale, faceWidth: faceW, boreDiameter: boreMid }),
      gearMat,
    );
    this.gearMid.castShadow = true;

    this.gear3 = new THREE.Mesh(
      createGearGeometry({ teeth: params.z3, module: params.m2 * scale, faceWidth: faceW, boreDiameter: bore3 }),
      gearMat2,
    );
    this.gear3.castShadow = true;

    // ===== 轴（抛光钢）=====
    const shaftMat = new THREE.MeshStandardMaterial({ color: '#e5e7eb', metalness: 0.95, roughness: 0.18 });
    const shaftMidMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.95, roughness: 0.18 });

    this.shaft1 = new THREE.Mesh(createShaftGeometry(bore1, shaftLen), shaftMat);
    this.shaft1.rotation.x = Math.PI / 2;
    this.shaft1.castShadow = true;

    this.shaftMid = new THREE.Mesh(createShaftGeometry(boreMid, shaftLen), shaftMidMat);
    this.shaftMid.rotation.x = Math.PI / 2;
    this.shaftMid.castShadow = true;

    this.shaft3 = new THREE.Mesh(createShaftGeometry(bore3, shaftLen), shaftMat);
    this.shaft3.rotation.x = Math.PI / 2;
    this.shaft3.castShadow = true;

    // ===== 平键（齿轮-轴之间的小长方体）=====
    const keyMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.7, roughness: 0.4 });
    const keyLen = faceW * 0.8;
    const keyH = bore1 * 0.18;
    const keysForShaft = (shaftX: number, shaftZ: number, bore: number): void => {
      const k = new THREE.Mesh(new THREE.BoxGeometry(keyLen, keyH, keyH), keyMat);
      k.position.set(shaftX, bore / 2 + keyH / 2, shaftZ);
      k.castShadow = true;
      this.keys.push(k);
    };
    keysForShaft(xIn, 0, bore1);
    keysForShaft(xMid, 0, boreMid);
    keysForShaft(xMid, layerZ, boreMid);
    keysForShaft(xOut, layerZ, bore3);

    // ===== 轴承（齿轮两侧的圆环）=====
    const bearingMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.8, roughness: 0.3 });
    const bearingsForGear = (gearX: number, gearZ: number, bore: number, outerR: number): void => {
      [-faceW * 0.6, faceW * 0.6].forEach((dz) => {
        const b = new THREE.Mesh(
          new THREE.TorusGeometry(bore / 2 + outerR * 0.3, outerR * 0.3, 10, 24),
          bearingMat,
        );
        b.position.set(gearX, 0, gearZ + dz);
        b.castShadow = true;
        this.bearings.push(b);
      });
    };
    bearingsForGear(xIn, 0, bore1, bore1);
    bearingsForGear(xMid, 0, boreMid, boreMid);
    bearingsForGear(xMid, layerZ, boreMid, boreMid);
    bearingsForGear(xOut, layerZ, bore3, bore3);

    // ===== 半剖壳体（前后两半）=====
    const totalW = (params.a + params.a2) * scale + 160;
    const housingH = params.d3 * scale + 60;
    const housingMat = new THREE.MeshStandardMaterial({
      color: '#64748b', metalness: 0.4, roughness: 0.7,
      transparent: true, opacity: 0.35,
    });
    // 前半壳体（Z 正方向那半）
    this.housingFront = new THREE.Mesh(
      new THREE.BoxGeometry(totalW, housingH, gearPackZ / 2 + 20),
      housingMat,
    );
    // 后半壳体
    this.housingBack = new THREE.Mesh(
      new THREE.BoxGeometry(totalW, housingH, gearPackZ / 2 + 20),
      housingMat.clone(),
    );

    // ===== 端盖（半透明）=====
    const capMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1', metalness: 0.3, roughness: 0.5,
      transparent: true, opacity: 0.5,
    });
    this.endCapFront = new THREE.Mesh(
      new THREE.BoxGeometry(totalW + 20, housingH + 10, 12),
      capMat,
    );
    this.endCapBack = new THREE.Mesh(
      new THREE.BoxGeometry(totalW + 20, housingH + 10, 12),
      capMat.clone(),
    );

    // ===== 注册爆炸零件（装配位 + 爆炸偏移）=====
    // 齿轮沿 Z 向各自散开：z1 在装配位，z2 向后偏移，z_m 向前偏移，z3 再向前
    this.addExplodable(this.gear1, new THREE.Vector3(xIn, baseY, 0), new THREE.Vector3(0, 0, -explodeStep * 0.5));
    this.addExplodable(this.gear2, new THREE.Vector3(xMid, baseY, 0), new THREE.Vector3(0, 0, -explodeStep * 1.5));
    this.addExplodable(this.gearMid, new THREE.Vector3(xMid, baseY, layerZ), new THREE.Vector3(0, 0, explodeStep * 0.5));
    this.addExplodable(this.gear3, new THREE.Vector3(xOut, baseY, layerZ), new THREE.Vector3(0, 0, explodeStep * 1.5));

    // 轴沿 Z 轴向两端拉开
    this.addExplodable(this.shaft1, new THREE.Vector3(xIn, baseY, centerZ), new THREE.Vector3(0, 0, -explodeStep * 0.8));
    this.addExplodable(this.shaftMid, new THREE.Vector3(xMid, baseY, centerZ), new THREE.Vector3(0, 0, 0));
    this.addExplodable(this.shaft3, new THREE.Vector3(xOut, baseY, centerZ), new THREE.Vector3(0, 0, explodeStep * 0.8));

    // 平键随齿轮走（同步位置）
    this.keys.forEach((k) => {
      const p = k.position.clone();
      p.y += baseY; // 平键原本 y=0，对齐到 baseY
      const dz = p.z === 0 ? -explodeStep : explodeStep;
      this.addExplodable(k, p, new THREE.Vector3(0, 0, dz * 0.5));
    });

    // 轴承随齿轮走
    this.bearings.forEach((b) => {
      const p = b.position.clone();
      p.y += baseY;
      const dz = p.z < centerZ ? -explodeStep : explodeStep;
      this.addExplodable(b, p, new THREE.Vector3(0, 0, dz * 0.3));
    });

    // 壳体两半分别向后/向前退
    this.addExplodable(this.housingBack, new THREE.Vector3((xIn + xOut) / 2, baseY, centerZ - gearPackZ / 4 - 10), new THREE.Vector3(0, 0, -explodeStep * 2.5));
    this.addExplodable(this.housingFront, new THREE.Vector3((xIn + xOut) / 2, baseY, centerZ + gearPackZ / 4 + 10), new THREE.Vector3(0, 0, explodeStep * 2.5));

    // 端盖进一步向外
    this.addExplodable(this.endCapBack, new THREE.Vector3((xIn + xOut) / 2, baseY, centerZ - shaftLen / 2 - 10), new THREE.Vector3(0, 0, -explodeStep * 3.5));
    this.addExplodable(this.endCapFront, new THREE.Vector3((xIn + xOut) / 2, baseY, centerZ + shaftLen / 2 + 10), new THREE.Vector3(0, 0, explodeStep * 3.5));

    // ===== 动力流发光箭头 =====
    // 输入轴 → 第一级啮合区 → 第二级啮合区 → 输出轴
    const arrowY = baseY + 40;
    const arrow1 = this.makeArrow(new THREE.Vector3(0, 0, 1), 60);
    arrow1.position.set(xIn, arrowY, -shaftLen / 2 - 30);
    this.powerArrows.push(arrow1);

    const arrow2 = this.makeArrow(new THREE.Vector3(1, 0, 0), 60);
    arrow2.position.set((xIn + xMid) / 2, arrowY, centerZ);
    this.powerArrows.push(arrow2);

    const arrow3 = this.makeArrow(new THREE.Vector3(1, 0, 0), 60);
    arrow3.position.set((xMid + xOut) / 2, arrowY, centerZ);
    this.powerArrows.push(arrow3);

    const arrow4 = this.makeArrow(new THREE.Vector3(0, 0, 1), 60);
    arrow4.position.set(xOut, arrowY, shaftLen / 2 + 30);
    this.powerArrows.push(arrow4);

    this.powerArrows.forEach((a) => this.scene.add(a));

    // 应用当前爆炸状态
    this.applyExplosion();

    // 相机
    const midX = (xIn + xOut) / 2;
    this.camera.position.set(midX + 300, 150, centerZ + 450);
    this.controls.target.set(midX, baseY, centerZ);
    this.controls.update();

    // ===== 触发开场动画（爆炸 → 装配 → 动力流 → 试转）=====
    this.startIntro();
  }

  /** 开始 3.2s 开场动画：从爆炸状态收拢到装配 */
  startIntro(): void {
    this.introPhase = 'background';
    this.introStart = performance.now();
    // 初始为爆炸状态
    this.explodeT = 1;
    this.explodeTarget = 0;
    this.testSpinAngle = 0;
    // 箭头初始隐藏
    this.powerArrows.forEach((a) => {
      (a.material as THREE.MeshStandardMaterial).opacity = 0;
      (a.material as THREE.MeshStandardMaterial).transparent = true;
    });
  }

  private applyExplosion(): void {
    this.parts.forEach((p) => {
      p.mesh.position.lerpVectors(p.assembledPos, p.explodedPos, this.explodeT);
    });
  }

  setPlaying(playing: boolean): void {
    this.playing = playing;
  }

  setSpeed(speed: number): void {
    this.speed = speed;
  }

  setAutoRotate(v: boolean): void {
    this.autoRotate = v;
  }

  setExploded(v: boolean): void {
    this.explodeTarget = v ? 1 : 0;
  }

  resetView(): void {
    this.camera.position.set(250, 220, 450);
    this.controls.target.set(0, 0, 0);
  }

  private animate = (): void => {
    this.rafId = requestAnimationFrame(this.animate);

    // ===== 开场动画状态机（3.2s 单次）=====
    const elapsed = performance.now() - this.introStart;
    if (this.introPhase !== 'idle' && this.introPhase !== 'done') {
      if (elapsed < 600) {
        // 0~0.6s：背景渐亮（环境光逐步增强）
        this.introPhase = 'background';
        const t = elapsed / 600;
        this.scene.traverse((o) => {
          if (o instanceof THREE.Mesh) {
            const mat = o.material as THREE.MeshStandardMaterial;
            if (mat && mat.emissive) mat.emissiveIntensity = t * 0.3;
          }
        });
      } else if (elapsed < 1400) {
        // 0.6~1.4s：爆炸收拢装配（带阻尼回弹）
        this.introPhase = 'assemble';
        const t = (elapsed - 600) / 800;
        // 缓动函数：easeOutBack 模拟"咔"的到位感
        const eased = 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);
        this.explodeT = 1 - eased;
        this.applyExplosion();
      } else if (elapsed < 2400) {
        // 1.4~2.4s：动力流点亮 + 齿轮半圈试转
        this.introPhase = 'powerflow';
        const t = (elapsed - 1400) / 1000;
        // 箭头依次点亮
        this.powerArrows.forEach((a, i) => {
          const perArrow = 1 / this.powerArrows.length;
          const aT = Math.max(0, Math.min(1, (t - i * perArrow) / perArrow));
          (a.material as THREE.MeshStandardMaterial).opacity = aT;
        });
        // 齿轮半圈试转（从 0 到 π）
        this.testSpinAngle = Math.PI * Math.min(1, t * 0.8);
        const angMid = -this.testSpinAngle / this.u1;
        const angOut = -angMid / this.u2;
        if (this.gear1) this.gear1.rotation.z = this.testSpinAngle;
        if (this.gear2) this.gear2.rotation.z = angMid;
        if (this.gearMid) this.gearMid.rotation.z = angMid;
        if (this.gear3) this.gear3.rotation.z = angOut;
      } else if (elapsed < 3200) {
        // 2.4~3.2s：停稳
        this.introPhase = 'testspin';
      } else {
        this.introPhase = 'done';
        // 动画结束，停止所有计算
        this.explodeT = 0;
        this.applyExplosion();
      }
    }

    // 爆炸过渡 lerp（用户交互爆炸视图时）
    if (this.introPhase === 'done' && Math.abs(this.explodeT - this.explodeTarget) > 0.001) {
      this.explodeT += (this.explodeTarget - this.explodeT) * 0.08;
      this.applyExplosion();
    }

    // 齿轮传动动画（用户点播放后）
    if (this.playing && this.introPhase === 'done') {
      this.angle1 += 0.02 * this.speed;
      const angMid = -this.angle1 / this.u1;
      const angOut = -angMid / this.u2;
      if (this.gear1) this.gear1.rotation.z = this.angle1;
      if (this.gear2) this.gear2.rotation.z = angMid;
      if (this.gearMid) this.gearMid.rotation.z = angMid;
      if (this.gear3) this.gear3.rotation.z = angOut;

      // 辊子随输出轴转动
      const rollerSpin = angOut * 0.5;
      this.rollerGroups.forEach((g) => { g.rotation.z = rollerSpin; });

      // 货物箱子沿辊道向右移动
      this.cargoBoxes.forEach((box) => {
        box.position.x += 0.8 * this.speed;
        if (box.position.x > 650) box.position.x = -250;
      });
    }

    // 自动旋转
    if (this.autoRotate) {
      this.controls.autoRotate = true;
      this.controls.autoRotateSpeed = 1.0;
    } else {
      this.controls.autoRotate = false;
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
    this.keys.forEach((m) => this.disposeMesh(m));
    this.bearings.forEach((m) => this.disposeMesh(m));
    this.disposeMesh(this.housingFront);
    this.disposeMesh(this.housingBack);
    this.disposeMesh(this.endCapFront);
    this.disposeMesh(this.endCapBack);
    this.powerArrows.forEach((m) => this.disposeMesh(m));
    this.controls.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
