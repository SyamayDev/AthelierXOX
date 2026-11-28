import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { BoardThemeId, SurroundThemeId } from '../game/themes';
import {
  DEFAULT_BOARD_THEME,
  DEFAULT_SURROUND_THEME,
  getBoardThemeSpec,
  getSurroundThemeSpec,
} from '../game/themes';
import type { BoardState, GameScreenState, PlayerMark } from '../game/types';
import {
  BOARD_SURFACE_Y,
  buildBoardAssembly,
  buildOPiece,
  buildXPiece,
  createMaterialLibrary,
  createSharedGeometries,
  getCellWorldPosition,
} from './pieces';
import { buildSurroundEnvironmentProps, type SurroundPropGroup } from './surroundings';
import {
  createBoardThemeTextures,
  createContactShadowTexture,
  createSurroundThemeTextures,
  type BoardThemeTextureSet,
  type SurroundThemeTextureSet,
} from './textures';

export type CameraPreset = 'isometric' | 'top' | 'hero';

export interface SceneCallbacks {
  onCellClick: (cellIndex: number) => void;
  onCellHover?: (cellIndex: number | null) => void;
  initialBoardTheme?: BoardThemeId;
  initialSurroundTheme?: SurroundThemeId;
}

interface PieceAnimEntry {
  cellIndex: number;
  mark: PlayerMark;
  ghost: boolean;
  group: THREE.Group;
  dropProgress: number;
  isWinner: boolean;
}

const _mouseNdc = new THREE.Vector2();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class BoardSceneManager {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private envRT: THREE.WebGLRenderTarget;

  private maxAniso: number;
  private boardThemeId: BoardThemeId;
  private surroundThemeId: SurroundThemeId;
  private contactShadowTex: THREE.CanvasTexture;
  private boardTexCache = new Map<BoardThemeId, BoardThemeTextureSet>();
  private surroundTexCache = new Map<SurroundThemeId, SurroundThemeTextureSet>();
  private surroundPropCache = new Map<SurroundThemeId, SurroundPropGroup>();
  private surroundPropsMount = new THREE.Group();

  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;

  private materials: ReturnType<typeof createMaterialLibrary>;
  private sharedGeos: ReturnType<typeof createSharedGeometries>;
  private boardAssembly: ReturnType<typeof buildBoardAssembly>;

  private piecesRoot = new THREE.Group();
  private activePieces = new Map<string, PieceAnimEntry>();
  private raycaster = new THREE.Raycaster();

  private screenState: GameScreenState = 'title';
  private cameraPreset: CameraPreset = 'isometric';
  private camGlideActive = true;
  private hoveredCell: number | null = null;
  private winningLine: [number, number, number] | null = null;
  private winBeamProgress = 0;

  private pointerDownPos = { x: 0, y: 0 };
  private lastHoverCheck = 0;

  private frameId = 0;
  private renderBusy = false;
  private renderDirty = false;
  private lastTickTime = performance.now();
  private disposed = false;
  private resizeObserver: ResizeObserver;

  private boundPointerDown: (e: PointerEvent) => void;
  private boundPointerMove: (e: PointerEvent) => void;
  private boundPointerUp: (e: PointerEvent) => void;
  private boundPointerLeave: () => void;
  private boundContextLost: (e: Event) => void;

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();
    this.boardThemeId = callbacks.initialBoardTheme ?? DEFAULT_BOARD_THEME;
    this.surroundThemeId = callbacks.initialSurroundTheme ?? DEFAULT_SURROUND_THEME;

    const initialBoardSpec = getBoardThemeSpec(this.boardThemeId);
    const initialSurroundSpec = getSurroundThemeSpec(this.surroundThemeId);

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = initialSurroundSpec.exposure;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.setAttribute('data-testid', 'board-canvas');

    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(initialSurroundSpec.bgHex);
    this.scene.fog = new THREE.FogExp2(initialSurroundSpec.fogHex, initialSurroundSpec.fogDensity);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmremGenerator.dispose();

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    this.camera.position.set(5.4, 5.1, 5.8);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = false;
    this.controls.minDistance = 4.2;
    this.controls.maxDistance = 12.5;
    this.controls.minPolarAngle = 0.18;
    this.controls.maxPolarAngle = Math.PI * 0.44;
    this.controls.target.set(-1.1, 0.1, 0);

    this.controls.addEventListener('start', () => {
      this.camGlideActive = false;
    });
    this.controls.addEventListener('change', () => {
      this.requestRender();
    });

    // Studio 3-point + Hemisphere lighting
    this.hemiLight = new THREE.HemisphereLight(
      initialSurroundSpec.hemiSky,
      initialSurroundSpec.hemiGround,
      initialSurroundSpec.hemiIntensity,
    );
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(
      initialSurroundSpec.keyColor,
      initialSurroundSpec.keyIntensity,
    );
    this.keyLight.position.set(5.5, 8.5, 4.5);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 22;
    this.keyLight.shadow.camera.left = -7.5;
    this.keyLight.shadow.camera.right = 7.5;
    this.keyLight.shadow.camera.top = 7.5;
    this.keyLight.shadow.camera.bottom = -7.5;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(
      initialSurroundSpec.rimColor,
      initialSurroundSpec.rimIntensity,
    );
    this.rimLight.position.set(-5, 4.5, -5.5);
    this.scene.add(this.rimLight);

    this.maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.contactShadowTex = createContactShadowTexture();
    const initialBoardTex = this.getOrCreateBoardTextures(this.boardThemeId);
    const initialSurroundTex = this.getOrCreateSurroundTextures(this.surroundThemeId);

    this.materials = createMaterialLibrary(
      initialBoardTex,
      initialSurroundTex,
      this.contactShadowTex,
      initialBoardSpec,
    );
    this.sharedGeos = createSharedGeometries();
    this.boardAssembly = buildBoardAssembly(this.materials);

    this.scene.add(this.boardAssembly.root);
    this.scene.add(this.piecesRoot);
    this.scene.add(this.surroundPropsMount);

    const initialProps = this.getOrCreateSurroundProps(this.surroundThemeId);
    this.surroundPropsMount.add(initialProps.group);

    // Raycaster strictly checks layer 1 simplified hit boxes
    this.raycaster.layers.set(1);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind pointer events
    this.boundPointerDown = (e: PointerEvent) => {
      this.pointerDownPos.x = e.clientX;
      this.pointerDownPos.y = e.clientY;
    };
    this.boundPointerMove = (e: PointerEvent) => this.handlePointerMove(e);
    this.boundPointerUp = (e: PointerEvent) => this.handlePointerUp(e);
    this.boundPointerLeave = () => {
      if (this.hoveredCell !== null) {
        this.hoveredCell = null;
        this.boardAssembly.hoverRingMesh.visible = false;
        this.renderer.domElement.style.cursor = 'grab';
        this.callbacks.onCellHover?.(null);
        this.requestRender();
      }
    };
    this.boundContextLost = (e: Event) => {
      e.preventDefault();
    };

    const dom = this.renderer.domElement;
    dom.style.cursor = 'grab';
    dom.addEventListener('pointerdown', this.boundPointerDown);
    dom.addEventListener('pointermove', this.boundPointerMove);
    dom.addEventListener('pointerup', this.boundPointerUp);
    dom.addEventListener('pointerleave', this.boundPointerLeave);
    dom.addEventListener('webglcontextlost', this.boundContextLost);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.computeCameraTargets();
    this.camera.position.copy(_targetCamPos);
    this.controls.target.copy(_targetLookAt);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.requestRender();
  }

  private getOrCreateBoardTextures(id: BoardThemeId): BoardThemeTextureSet {
    let cached = this.boardTexCache.get(id);
    if (!cached) {
      cached = createBoardThemeTextures(id, this.maxAniso);
      this.boardTexCache.set(id, cached);
    }
    return cached;
  }

  private getOrCreateSurroundTextures(id: SurroundThemeId): SurroundThemeTextureSet {
    let cached = this.surroundTexCache.get(id);
    if (!cached) {
      cached = createSurroundThemeTextures(id, this.maxAniso);
      this.surroundTexCache.set(id, cached);
    }
    return cached;
  }

  private getOrCreateSurroundProps(id: SurroundThemeId): SurroundPropGroup {
    let cached = this.surroundPropCache.get(id);
    if (!cached) {
      cached = buildSurroundEnvironmentProps(id, this.materials.shadowPlane);
      this.surroundPropCache.set(id, cached);
    }
    return cached;
  }

  public setThemes(boardThemeId: BoardThemeId, surroundThemeId: SurroundThemeId): void {
    let changed = false;

    if (this.boardThemeId !== boardThemeId) {
      this.boardThemeId = boardThemeId;
      const boardSpec = getBoardThemeSpec(boardThemeId);
      const boardTex = this.getOrCreateBoardTextures(boardThemeId);
      this.materials.applyBoardTheme(boardSpec, boardTex);
      changed = true;
    }

    if (this.surroundThemeId !== surroundThemeId) {
      this.surroundThemeId = surroundThemeId;
      const surSpec = getSurroundThemeSpec(surroundThemeId);
      const surTex = this.getOrCreateSurroundTextures(surroundThemeId);
      this.materials.applySurroundTheme(surTex);

      (this.scene.background as THREE.Color).set(surSpec.bgHex);
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.set(surSpec.fogHex);
        this.scene.fog.density = surSpec.fogDensity;
      }
      this.renderer.toneMappingExposure = surSpec.exposure;
      this.hemiLight.color.setHex(surSpec.hemiSky);
      this.hemiLight.groundColor.setHex(surSpec.hemiGround);
      this.hemiLight.intensity = surSpec.hemiIntensity;
      this.keyLight.color.setHex(surSpec.keyColor);
      this.keyLight.intensity = surSpec.keyIntensity;
      this.rimLight.color.setHex(surSpec.rimColor);
      this.rimLight.intensity = surSpec.rimIntensity;

      this.surroundPropsMount.clear();
      const nextProps = this.getOrCreateSurroundProps(surroundThemeId);
      this.surroundPropsMount.add(nextProps.group);
      changed = true;
    }

    if (changed) {
      this.requestRender();
    }
  }

  public setCallbacks(callbacks: SceneCallbacks): void {
    this.callbacks = callbacks;
  }

  public setScreenState(next: GameScreenState): void {
    if (this.screenState !== next) {
      this.screenState = next;
      this.camGlideActive = true;
      this.computeCameraTargets();
      this.requestRender();
    }
  }

  public setCameraPreset(preset: CameraPreset): void {
    this.cameraPreset = preset;
    this.camGlideActive = true;
    this.computeCameraTargets();
    this.requestRender();
  }

  public setBoardState(params: {
    board: BoardState;
    winningLine: [number, number, number] | null;
    ghostBoard?: BoardState | null;
  }): void {
    const { board, winningLine, ghostBoard } = params;
    this.winningLine = winningLine;
    const winSet = new Set(winningLine ?? []);

    // Determine desired keys
    const desired = new Map<string, { cellIndex: number; mark: PlayerMark; ghost: boolean }>();
    for (let i = 0; i < 9; i++) {
      const m = board[i];
      if (m) {
        desired.set(`${i}_${m}_solid`, { cellIndex: i, mark: m, ghost: false });
      } else if (ghostBoard && ghostBoard[i]) {
        const gm = ghostBoard[i]!;
        desired.set(`${i}_${gm}_ghost`, { cellIndex: i, mark: gm, ghost: true });
      }
    }

    // Remove obsolete pieces
    for (const [key, entry] of this.activePieces.entries()) {
      if (!desired.has(key)) {
        this.piecesRoot.remove(entry.group);
        this.activePieces.delete(key);
      }
    }

    // Add missing pieces and update winner flag
    for (const [key, spec] of desired.entries()) {
      const existing = this.activePieces.get(key);
      if (existing) {
        existing.isWinner = !spec.ghost && winSet.has(spec.cellIndex);
        continue;
      }

      const group =
        spec.mark === 'X'
          ? buildXPiece(this.sharedGeos, this.materials, spec.ghost)
          : buildOPiece(this.sharedGeos, this.materials, spec.ghost);

      const { x, z } = getCellWorldPosition(spec.cellIndex);
      group.position.set(
        x,
        spec.ghost ? BOARD_SURFACE_Y + 0.005 : BOARD_SURFACE_Y + 0.72,
        z,
      );
      if (!spec.ghost) {
        group.scale.set(0.85, 1.15, 0.85);
      }
      this.piecesRoot.add(group);
      this.activePieces.set(key, {
        cellIndex: spec.cellIndex,
        mark: spec.mark,
        ghost: spec.ghost,
        group,
        dropProgress: spec.ghost ? 1 : 0,
        isWinner: !spec.ghost && winSet.has(spec.cellIndex),
      });
    }

    if (winningLine) {
      const start = getCellWorldPosition(winningLine[0]);
      const end = getCellWorldPosition(winningLine[2]);
      _vecA.set(start.x, 0.42, start.z);
      _vecB.set(end.x, 0.42, end.z);
      const midX = (_vecA.x + _vecB.x) / 2;
      const midZ = (_vecA.z + _vecB.z) / 2;
      const dist = _vecA.distanceTo(_vecB) + 0.72;
      const angle = Math.atan2(_vecB.z - _vecA.z, _vecB.x - _vecA.x);
      this.boardAssembly.winBeamMesh.position.set(midX, 0.43, midZ);
      this.boardAssembly.winBeamMesh.rotation.set(0, -angle, 0);
      this.boardAssembly.winBeamMesh.userData.targetLength = dist;
      this.boardAssembly.winBeamMesh.visible = true;
      this.winBeamProgress = 0;
    } else {
      this.boardAssembly.winBeamMesh.visible = false;
      this.winBeamProgress = 0;
    }

    this.requestRender();
  }

  private computeCameraTargets(): void {
    if (this.screenState === 'title') {
      const isNarrow = this.container.clientWidth < 768;
      if (isNarrow) {
        _targetCamPos.set(3.8, 5.4, 6.2);
        _targetLookAt.set(0, -0.35, 0.25);
      } else {
        // Frame centerpiece cleanly to the right so left 38% is calm negative space
        _targetCamPos.set(4.1, 4.1, 4.9);
        _targetLookAt.set(-1.15, 0.05, 0.15);
      }
      return;
    }

    if (this.cameraPreset === 'top') {
      _targetCamPos.set(0, 7.6, 1.35);
      _targetLookAt.set(0, 0, 0.18);
    } else if (this.cameraPreset === 'hero') {
      _targetCamPos.set(4.5, 2.75, 5.4);
      _targetLookAt.set(0, 0.15, 0.15);
    } else {
      // isometric default
      _targetCamPos.set(4.1, 5.6, 5.2);
      _targetLookAt.set(0, 0.1, 0.25);
    }
  }

  private pickCellFromEvent(e: PointerEvent): number | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    _mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(_mouseNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.boardAssembly.hitMeshes, false);
    if (hits.length === 0) return null;
    const idx = hits[0].object.userData.cellIndex;
    return typeof idx === 'number' ? idx : null;
  }

  private handlePointerMove(e: PointerEvent): void {
    if (this.screenState !== 'playing') {
      if (this.hoveredCell !== null) {
        this.hoveredCell = null;
        this.boardAssembly.hoverRingMesh.visible = false;
        this.requestRender();
      }
      return;
    }

    const now = performance.now();
    if (now - this.lastHoverCheck < 35) return;
    this.lastHoverCheck = now;

    const hit = this.pickCellFromEvent(e);
    if (hit !== this.hoveredCell) {
      this.hoveredCell = hit;
      if (hit !== null) {
        const { x, z } = getCellWorldPosition(hit);
        this.boardAssembly.hoverRingMesh.position.set(x, 0.038, z);
        this.boardAssembly.hoverRingMesh.visible = true;
        this.renderer.domElement.style.cursor = 'pointer';
      } else {
        this.boardAssembly.hoverRingMesh.visible = false;
        this.renderer.domElement.style.cursor = 'grab';
      }
      this.callbacks.onCellHover?.(hit);
      this.requestRender();
    }
  }

  private handlePointerUp(e: PointerEvent): void {
    if (this.screenState !== 'playing') return;
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (dx * dx + dy * dy > 36) return; // Dragging camera, not clicking tile

    const hit = this.pickCellFromEvent(e);
    if (hit !== null) {
      this.callbacks.onCellClick(hit);
    }
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    if (this.screenState === 'title') {
      this.computeCameraTargets();
      this.camera.position.copy(_targetCamPos);
      this.controls.target.copy(_targetLookAt);
      this.controls.update();
    }
    this.renderer.render(this.scene, this.camera);
    this.requestRender();
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private requestRender(): void {
    if (this.disposed) return;
    if (this.renderBusy) {
      this.renderDirty = true;
      return;
    }
    this.renderBusy = true;
    this.frameId = requestAnimationFrame(() => {
      if (this.disposed) return;
      this.renderDirty = false;
      const now = performance.now();
      const dt = Math.min((now - this.lastTickTime) / 1000, 0.05);
      this.lastTickTime = now;

      let needsMoreFrames = false;

      // Damped camera glide
      if (this.camGlideActive) {
        const k = 7.5;
        const alpha = 1 - Math.exp(-k * dt);
        this.camera.position.lerp(_targetCamPos, alpha);
        this.controls.target.lerp(_targetLookAt, alpha);
        if (
          this.camera.position.distanceToSquared(_targetCamPos) < 0.0004 &&
          this.controls.target.distanceToSquared(_targetLookAt) < 0.0004
        ) {
          this.camera.position.copy(_targetCamPos);
          this.controls.target.copy(_targetLookAt);
          this.camGlideActive = false;
        } else {
          needsMoreFrames = true;
        }
      }

      // Piece drop & squash-and-stretch settle animations
      for (const entry of this.activePieces.values()) {
        const restY = BOARD_SURFACE_Y + 0.005 + (entry.isWinner ? 0.09 : 0);
        if (entry.dropProgress < 1) {
          entry.dropProgress = Math.min(1, entry.dropProgress + dt * 4.5);
          const p = entry.dropProgress;
          const eased = 1 - Math.pow(1 - p, 3);
          entry.group.position.y = (1 - eased) * 0.72 + restY;
          const sx = THREE.MathUtils.lerp(0.86, 1, eased);
          const sy = THREE.MathUtils.lerp(1.16, 1, eased);
          entry.group.scale.set(sx, sy, sx);
          if (p < 1) needsMoreFrames = true;
        } else {
          const nextY = THREE.MathUtils.damp(entry.group.position.y, restY, 9, dt);
          if (Math.abs(nextY - restY) > 0.002) {
            entry.group.position.y = nextY;
            needsMoreFrames = true;
          } else {
            entry.group.position.y = restY;
          }
          entry.group.scale.set(1, 1, 1);
        }
      }

      // Winning beam extension
      if (this.boardAssembly.winBeamMesh.visible && this.winBeamProgress < 1) {
        this.winBeamProgress = Math.min(1, this.winBeamProgress + dt * 3.8);
        const targetLen = Number(this.boardAssembly.winBeamMesh.userData.targetLength ?? 3);
        const eased = 1 - Math.pow(1 - this.winBeamProgress, 3);
        this.boardAssembly.winBeamMesh.scale.set(Math.max(0.01, targetLen * eased), 1, 1);
        if (this.winBeamProgress < 1) needsMoreFrames = true;
      }

      const controlsChanged = this.controls.update();
      if (controlsChanged && this.controls.enableDamping) {
        needsMoreFrames = true;
      }

      this.renderer.render(this.scene, this.camera);

      const done = () => {
        this.renderBusy = false;
        if (this.renderDirty || needsMoreFrames) {
          this.requestRender();
        }
      };

      if (this.isSoftwareGl) {
        this.afterDraw(done);
      } else {
        done();
      }
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.boundPointerDown);
    dom.removeEventListener('pointermove', this.boundPointerMove);
    dom.removeEventListener('pointerup', this.boundPointerUp);
    dom.removeEventListener('pointerleave', this.boundPointerLeave);
    dom.removeEventListener('webglcontextlost', this.boundContextLost);

    this.controls.dispose();
    this.boardAssembly.dispose();
    this.sharedGeos.dispose();
    this.materials.dispose();
    this.boardTexCache.forEach((t) => t.dispose());
    this.surroundTexCache.forEach((t) => t.dispose());
    this.surroundPropCache.forEach((p) => p.dispose());
    this.contactShadowTex.dispose();
    this.envRT.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
