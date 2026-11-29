import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createGearGeometry, createShaftGeometry, createHousingGeometry } from './gearGeometry';

export interface AssemblyLineParams {
  d1: number;
  d2: number;
  m: number;
  a: number;
  b: number;
  z1: number;
  z2: number;
}

interface Workpiece {
  group: THREE.Group;
  stationIndex: number;
  progress: number;
}

export class AssemblyLine {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private conveyor: THREE.Mesh;
  private workpieces: Workpiece[] = [];
  private stations: THREE.Group[] = [];
  private speed = 1;
  private playing = true;
  private rafId = 0;
  private resizeObserver: ResizeObserver;
  private params: AssemblyLineParams;

  constructor(private container: HTMLElement, params: AssemblyLineParams) {
    this.params = params;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const initW = Math.max(container.clientWidth, 320);
    const initH = Math.max(container.clientHeight, 360);
    this.renderer.setSize(initW, initH);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#f8fafc');

    this.camera = new THREE.PerspectiveCamera(45, initW / initH, 1, 5000);
    this.camera.position.set(0, 120, 320);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;

    const ambient = new THREE.AmbientLight(0xffffff, 0.7);
    const dir = new THREE.DirectionalLight(0xffffff, 1.1);
    dir.position.set(100, 200, 120);
    this.scene.add(ambient, dir);

    this.conveyor = new THREE.Mesh(
      new THREE.BoxGeometry(700, 8, 30),
      new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.8 }),
    );
    this.conveyor.position.y = -20;
    this.scene.add(this.conveyor);

    this.buildStations();
    this.spawnWorkpiece();

    this.resizeObserver = new ResizeObserver(() => this.onResize());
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

  private buildStations(): void {
    const names = ['上料', '齿轮装配', '轴系装配', '箱体合盖', '跑合试验', '喷漆', '检测出厂'];
    names.forEach((_name, i) => {
      const g = new THREE.Group();
      const light = new THREE.Mesh(
        new THREE.BoxGeometry(8, 8, 8),
        new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#22c55e', emissiveIntensity: 0.5 }),
      );
      light.position.y = 20;
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(1, 1, 30, 8),
        new THREE.MeshStandardMaterial({ color: '#64748b' }),
      );
      post.position.y = 0;
      g.add(light, post);
      g.position.x = -300 + i * 100;
      g.position.y = -15;
      this.stations.push(g);
      this.scene.add(g);
    });
  }

  private spawnWorkpiece(): void {
    const scale = 1.5;
    const g = new THREE.Group();
    const gear = new THREE.Mesh(
      createGearGeometry({ teeth: this.params.z1, module: this.params.m * scale, faceWidth: this.params.b * scale * 0.3 }),
      new THREE.MeshStandardMaterial({ color: '#3b82f6' }),
    );
    gear.rotation.x = Math.PI / 2;
    const shaft = new THREE.Mesh(
      createShaftGeometry(this.params.d1 * scale * 0.1, this.params.a * scale * 0.8),
      new THREE.MeshStandardMaterial({ color: '#64748b' }),
    );
    shaft.rotation.z = Math.PI / 2;
    const housing = new THREE.Mesh(
      createHousingGeometry(this.params.a * scale, this.params.d2 * scale * 0.6, this.params.b * scale * 0.6),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', transparent: true, opacity: 0.4 }),
    );
    housing.position.y = 10;
    g.add(gear, shaft, housing);
    g.position.x = -300;
    g.position.y = -10;
    this.scene.add(g);
    this.workpieces.push({ group: g, stationIndex: 0, progress: 0 });
  }

  update(params: AssemblyLineParams): void {
    this.params = params;
    // 简化：只更新工件尺寸，不重建整个产线
  }

  setPlaying(playing: boolean): void {
    this.playing = playing;
  }

  setSpeed(speed: number): void {
    this.speed = speed;
  }

  private animate = (): void => {
    this.rafId = requestAnimationFrame(this.animate);
    if (this.playing) {
      this.workpieces.forEach((w) => {
        w.progress += 0.002 * this.speed;
        if (w.progress >= 1) {
          w.progress = 0;
          w.stationIndex++;
          if (w.stationIndex >= 7) {
            this.scene.remove(w.group);
            w.group.traverse((o: THREE.Object3D) => {
              if (o instanceof THREE.Mesh) {
                o.geometry.dispose();
              }
            });
            this.workpieces.splice(this.workpieces.indexOf(w), 1);
          }
        }
        const targetX = -300 + w.stationIndex * 100 + w.progress * 100;
        w.group.position.x = targetX;
      });
      if (this.workpieces.length < 4 && Math.random() < 0.005 * this.speed) {
        this.spawnWorkpiece();
      }
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.workpieces.forEach((w) => {
      this.scene.remove(w.group);
      w.group.traverse((o: THREE.Object3D) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
    });
    this.stations.forEach((s) => this.scene.remove(s));
    this.controls.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
