import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera';
import { Engine } from '@babylonjs/core/Engines/engine';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Scene } from '@babylonjs/core/scene';
import { RegisterPmxLoader } from 'babylon-mmd/esm/Loader/pmxLoader.pure';

import { createGem, createGrid } from './geometry';

export function createPreviewScene(engine: Engine) {
  RegisterPmxLoader();
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0, 0, 0, 0);
  const camera = new ArcRotateCamera('orbit', -1.2, 1.27, 7, Vector3.Zero(), scene);
  camera.lowerRadiusLimit = 3;
  camera.upperRadiusLimit = 14;
  camera.upperBetaLimit = Math.PI / 2;
  camera.panningSensibility = 0;
  camera.wheelDeltaPercentage = 0.01;
  camera.pinchDeltaPercentage = 0.005;

  const light = new HemisphericLight('studio', Vector3.Up(), scene);
  light.groundColor = Color3.White();
  const material = new StandardMaterial('facets', scene);
  material.backFaceCulling = false;
  material.specularColor = Color3.Black();
  const gem = createGem(scene);
  gem.material = material;
  const grid = createGrid(scene);
  return { scene, camera, gem, grid, material };
}

export function mountViewer(canvas: HTMLCanvasElement) {
  // Keep the canvas in document order, after the help button.
  const engine = new Engine(canvas, true, { alpha: true, canvasTabIndex: 0 });
  try {
    engine.setHardwareScalingLevel(1 / Math.min(window.devicePixelRatio, 2));
    const { scene, camera, gem, grid, material } = createPreviewScene(engine);
    camera.attachControl(canvas, false);

    const fitRadius = () =>
      Math.max(6.8, (4.9 * canvas.clientHeight) / Math.max(canvas.clientWidth, 1));
    let radius = fitRadius();
    const reset = () => {
      camera.alpha = -1.2;
      camera.beta = 1.27;
      camera.radius = radius;
      camera.inertialAlphaOffset = camera.inertialBetaOffset = camera.inertialRadiusOffset = 0;
      gem.rotation.y = 0;
    };
    reset();
    const observer = new ResizeObserver(() => {
      engine.resize();
      const nextRadius = fitRadius();
      // Keep the user's zoom level when the aspect ratio changes.
      camera.radius *= nextRadius / radius;
      radius = nextRadius;
    });
    observer.observe(canvas);
    let rotating = false;
    engine.runRenderLoop(() => {
      if (rotating) gem.rotation.y += Math.min(engine.getDeltaTime(), 50) * 0.0007;
      scene.render();
    });

    return {
      reset,
      setRotating(value: boolean) {
        rotating = value;
      },
      setWireframe(value: boolean) {
        material.wireframe = value;
      },
      setGrid(value: boolean) {
        grid.setEnabled(value);
      },
      dispose() {
        observer.disconnect();
        engine.dispose();
      },
    };
  } catch (error) {
    engine.dispose();
    throw error;
  }
}
