import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera';
import { Engine } from '@babylonjs/core/Engines/engine';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Scene } from '@babylonjs/core/scene';
import { RegisterPmxLoader } from 'babylon-mmd/esm/Loader/pmxLoader.pure';

import { createDiagnostics, mebibytes } from './diagnostics';
import { createGem, createGrid } from './geometry';
import type { ModelFile } from './localFiles';
import type { loadPmx } from './pmx';

function createStage(engine: Engine) {
  RegisterPmxLoader();
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0, 0, 0, 0);
  const camera = new ArcRotateCamera('orbit', -1.2, 1.27, 7, Vector3.Zero(), scene);
  camera.lowerRadiusLimit = 3;
  camera.upperRadiusLimit = 14;
  camera.upperBetaLimit = Math.PI / 2;
  camera.panningSensibility = 0;
  camera.wheelDeltaPercentage = 0.01;
  // Match zoom to the ratio of finger distances, even for short pinches.
  camera.useNaturalPinchZoom = true;

  const light = new HemisphericLight('studio', Vector3.Up(), scene);
  light.groundColor = Color3.White();
  return { scene, camera, grid: createGrid(scene) };
}

export function createPreviewScene(engine: Engine) {
  const stage = createStage(engine);
  const { scene } = stage;
  const material = new StandardMaterial('facets', scene);
  material.backFaceCulling = false;
  material.specularColor = Color3.Black();
  const gem = createGem(scene);
  gem.material = material;
  stage.grid.position.y = -1.52;
  return { ...stage, gem, material, materials: [material] };
}

type Model = Awaited<ReturnType<typeof loadPmx>>;
type Stage = ReturnType<typeof createStage> &
  Pick<Model, 'materials'> &
  Partial<Pick<Model, 'bounds' | 'resetPhysics' | 'modelStats' | 'memory'>>;

function fitRadius({ camera, grid, bounds }: Stage, aspect: number) {
  if (!bounds) return Math.max(6.8, 4.9 / aspect);
  const { size, center } = bounds;
  const span = Math.max(size.x, size.y, size.z);
  // The tools have their own layout space. Fit only the mesh, ignoring drifting bodies.
  const radius =
    size.z / 2 +
    Math.max(size.y / 0.78, size.x / (aspect * 0.8), span / 2) / (2 * Math.tan(camera.fov / 2));
  camera.lowerRadiusLimit = span * 0.04;
  camera.upperRadiusLimit = radius * 4;
  camera.minZ = span / 1000;
  camera.maxZ = radius * 6;
  const scale = span / 3;
  grid.scaling.setAll(scale);
  grid.position.set(center.x, center.y - size.y / 2, center.z);
  return radius;
}

export function mountViewer(canvas: HTMLCanvasElement) {
  const engine = new Engine(canvas, true, { alpha: true, canvasTabIndex: 0 });
  try {
    engine.setHardwareScalingLevel(1 / Math.min(window.devicePixelRatio, 2));
    let active: Stage = createPreviewScene(engine);
    let rotating = false;
    let wireframe = false;
    let gridVisible = true;
    let generation = 0;
    // The single-threaded WASM instance is shared across model replacements.
    let memory: WebAssembly.Memory | undefined;
    const diagnostics = createDiagnostics(() => {
      const heap = (performance as Performance & { memory?: { usedJSHeapSize?: number } }).memory;
      return {
        viewport: [window.innerWidth, window.innerHeight],
        buffer: [engine.getRenderWidth(), engine.getRenderHeight()],
        webGL: engine.webGLVersion,
        scenes: engine.scenes.length,
        meshes: active.scene.meshes.length,
        textures: engine.getLoadedTexturesCache().length,
        wasmMiB: mebibytes(memory?.buffer.byteLength),
        jsHeapMiB: mebibytes(heap?.usedJSHeapSize),
        model: active.modelStats?.() ?? null,
      };
    });
    const aspect = () => Math.max(canvas.clientWidth, 1) / Math.max(canvas.clientHeight, 1);
    let radius = fitRadius(active, aspect());
    const frame = (shot: 'full' | 'half' | 'close' = 'full') => {
      const { camera, bounds } = active;
      const target = bounds?.center.clone() ?? Vector3.Zero();
      const scale = shot === 'close' ? 0.32 : shot === 'half' ? 0.58 : 1;
      if (bounds) target.y += (bounds.size.y * (1 - scale)) / 2;
      camera.setTarget(target);
      camera.alpha = bounds ? -Math.PI / 2 : -1.2;
      camera.beta = bounds ? Math.PI / 2 : 1.27;
      camera.radius = radius * scale;
      camera.inertialAlphaOffset = camera.inertialBetaOffset = camera.inertialRadiusOffset = 0;
    };
    const replace = (next: Stage, started?: number) => {
      active.scene.dispose();
      active = next;
      memory = next.memory ?? memory;
      diagnostics.changed(started);
      active.camera.attachControl(canvas, false);
      active.grid.setEnabled(gridVisible);
      for (const material of active.materials) material.wireframe = wireframe;
      radius = fitRadius(active, aspect());
      frame();
      active.resetPhysics?.();
    };
    active.camera.attachControl(canvas, false);
    frame();
    const observer = new ResizeObserver(() => {
      engine.resize();
      const nextRadius = fitRadius(active, aspect());
      // Keep the user's zoom level when the aspect ratio changes.
      active.camera.radius *= nextRadius / radius;
      radius = nextRadius;
    });
    observer.observe(canvas);
    document.addEventListener('visibilitychange', diagnostics.interrupt);
    engine.runRenderLoop(() => {
      if (rotating) active.camera.alpha += Math.min(engine.getDeltaTime(), 50) * 0.0007;
      active.scene.render();
      if (diagnostics.running && !document.hidden) diagnostics.render(performance.now());
    });

    return {
      frame,
      resetPhysics() {
        active.resetPhysics?.();
      },
      diagnostics,
      async importModel(file: ModelFile, files: readonly ModelFile[]) {
        const request = ++generation;
        const started = diagnostics.running && !document.hidden ? performance.now() : undefined;
        const { loadPmx } = await import('./pmx');
        if (request !== generation) return;
        // Stage in a separate scene so failed imports never alter the current view.
        const next = createStage(engine);
        try {
          const model = await loadPmx(next.scene, file, files);
          if (request !== generation) return;
          replace({ ...next, ...model }, started);
          return model.info;
        } finally {
          if (active.scene !== next.scene) next.scene.dispose();
        }
      },
      cancelImport() {
        generation++;
      },
      showPreview() {
        generation++;
        replace(createPreviewScene(engine));
      },
      setRotating(value: boolean) {
        rotating = value;
      },
      setWireframe(value: boolean) {
        wireframe = value;
        for (const material of active.materials) material.wireframe = value;
      },
      setGrid(value: boolean) {
        gridVisible = value;
        active.grid.setEnabled(value);
      },
      dispose() {
        generation++;
        document.removeEventListener('visibilitychange', diagnostics.interrupt);
        diagnostics.clear();
        observer.disconnect();
        engine.dispose();
      },
    };
  } catch (error) {
    engine.dispose();
    throw error;
  }
}
