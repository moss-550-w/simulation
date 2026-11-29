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
}

export class GearboxScene {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private gear1: THREE.Mesh | null = null;
  private gear2: THREE.Mesh | null = null;
  private shaft1: THREE.Mesh | null = null;
  private shaft2: THREE.Mesh | null = null;
  private housing: THREE.Mesh | null = null;
  private angle1 = 0;
  private playing = true;
  private speed = 1;
  private u = 1;
  private rafId = 0;
  private resizeObserver: ResizeObserver;

  constructor(private container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#f0f4f8');

    this.camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 1, 5000);
    this.camera.position.set(0, 150, 350);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;

    const ambient = new THREE.AmbientLight(0xffffff, 0.7);
    const dir = new THREE.DirectionalLight(0xffffff, 1.2);
    dir.position.set(100, 200, 150);
    this.scene.add(ambient, dir);

    const grid = new THREE.GridHelper(600, 20, 0xcccccc, 0xe2e8f0);
    grid.position.y = -60;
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
    this.disposeMesh(this.shaft1);
    this.disposeMesh(this.shaft2);
    this.disposeMesh(this.housing);

    this.u = params.u;

    const scale = 2;
    const g1Geo = createGearGeometry({ teeth: params.z1, module: params.m * scale, faceWidth: params.b * scale * 0.4 });
    this.gear1 = new THREE.Mesh(g1Geo, new THREE.MeshStandardMaterial({ color: '#3b82f6', metalness: 0.3, roughness: 0.6 }));
    this.gear1.rotation.x = Math.PI / 2;
    this.gear1.position.x = -params.a * scale / 2;

    const g2Geo = createGearGeometry({ teeth: params.z2, module: params.m * scale, faceWidth: params.b * scale * 0.4 });
    this.gear2 = new THREE.Mesh(g2Geo, new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.3, roughness: 0.6 }));
    this.gear2.rotation.x = Math.PI / 2;
    this.gear2.position.x = params.a * scale / 2;

    const shaftLen = params.a * scale + 100;
    this.shaft1 = new THREE.Mesh(createShaftGeometry(params.d1 * scale * 0.15, shaftLen), new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.6, roughness: 0.4 }));
    this.shaft1.rotation.z = Math.PI / 2;
    this.shaft1.position.x = -params.a * scale / 2;

    this.shaft2 = new THREE.Mesh(createShaftGeometry(params.d2 * scale * 0.12, shaftLen), new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.6, roughness: 0.4 }));
    this.shaft2.rotation.z = Math.PI / 2;
    this.shaft2.position.x = params.a * scale / 2;

    this.housing = new THREE.Mesh(
      createHousingGeometry(params.a * scale + 120, params.d2 * scale + 80, params.b * scale + 40),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', transparent: true, opacity: 0.25, roughness: 0.8 }),
    );
    this.housing.position.y = 0;

    this.scene.add(this.gear1, this.gear2, this.shaft1, this.shaft2, this.housing);

    this.camera.position.set(0, params.d2 * scale * 1.2, params.a * scale * 2.2);
    this.controls.target.set(0, 0, 0);
  }

  setPlaying(playing: boolean): void {
    this.playing = playing;
  }

  setSpeed(speed: number): void {
    this.speed = speed;
  }

  resetView(): void {
    this.camera.position.set(0, 150, 350);
    this.controls.target.set(0, 0, 0);
  }

  private animate = (): void => {
    this.rafId = requestAnimationFrame(this.animate);
    if (this.playing) {
      this.angle1 += 0.01 * this.speed;
      if (this.gear1) this.gear1.rotation.y = this.angle1;
      if (this.gear2) this.gear2.rotation.y = -this.angle1 / this.u;
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.disposeMesh(this.gear1);
    this.disposeMesh(this.gear2);
    this.disposeMesh(this.shaft1);
    this.disposeMesh(this.shaft2);
    this.disposeMesh(this.housing);
    this.controls.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
