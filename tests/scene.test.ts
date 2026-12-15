import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { GetRegisteredSceneLoaderPluginMetadata } from '@babylonjs/core/Loading/sceneLoader';
import { expect, test } from 'vitest';

import { createPreviewScene } from '../src/scene/viewer';

test('recreating a preview scene keeps one binary PMX loader and releases the meshes', () => {
  const engine = new NullEngine();
  try {
    for (let i = 0; i < 2; i++) {
      const { scene, gem, grid, camera } = createPreviewScene(engine);
      expect(scene.activeCamera).toBe(camera);
      expect(gem.getTotalVertices()).toBeGreaterThan(0);
      expect(grid.isEnabled()).toBe(true);
      scene.dispose();
      expect(gem.isDisposed()).toBe(true);
      expect(grid.isDisposed()).toBe(true);
      expect(engine.scenes).toHaveLength(1);
    }
    const loaders = GetRegisteredSceneLoaderPluginMetadata().filter(({ name }) => name === 'pmx');
    expect(loaders).toHaveLength(1);
    expect(loaders[0]?.extensions).toContainEqual(
      expect.objectContaining({ extension: '.pmx', isBinary: true }),
    );
  } finally {
    engine.dispose();
  }
});
