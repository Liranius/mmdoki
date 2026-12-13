import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { CreateLineSystem } from '@babylonjs/core/Meshes/Builders/linesBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import type { Scene } from '@babylonjs/core/scene';

// One half of the silhouette, from the notch to the tip. Every facet has a solid color.
const contour = [
  [0, 0.69],
  [0.38, 1],
  [0.88, 0.92],
  [1.22, 0.55],
  [1.22, 0.06],
  [0.94, -0.34],
  [0, -1.19],
] as const;
const outer = ['#dfbaff', '#eacfff', '#be9aff', '#8e80fa', '#5260ea', '#4341c8'];
const inner = ['#b476ff', '#c494ff', '#cfb1ff', '#a28cff', '#675cfa', '#527eff'];
const crown = ['#ce9bff', '#d4bcff', '#ac88ff', '#9176ff', '#7185ff', '#5c63ec'];

export function createGem(scene: Scene) {
  const positions: number[] = [];
  const colors: number[] = [];
  function facet(a: Vector3, b: Vector3, c: Vector3, color: string) {
    const { r, g, b: blue } = Color3.FromHexString(color);
    for (const point of [a, b, c]) {
      positions.push(point.x, point.y, point.z);
      colors.push(r, g, blue, 1);
    }
  }

  for (const side of [-1, 1]) {
    const rim = contour.map(([x, y]) => new Vector3(side * x, y, 0));
    for (const face of [-1, 1]) {
      const center = new Vector3(0, 0, face * 0.68);
      const bevel = rim.map(({ x, y }) => new Vector3(x * 0.62, y * 0.6, face * 0.46));
      for (let i = 0; i < rim.length - 1; i++) {
        const a = rim[i]!;
        const b = rim[i + 1]!;
        const c = bevel[i]!;
        const d = bevel[i + 1]!;
        facet(a, b, c, outer[i]!);
        facet(c, b, d, side < 0 ? crown[i]! : inner[i]!);
        facet(c, d, center, side < 0 ? inner[i]! : crown[i]!);
      }
    }
  }
  const data = new VertexData();
  data.positions = positions;
  data.colors = colors;
  data.indices = Array.from({ length: positions.length / 3 }, (_, index) => index);
  const normals: number[] = [];
  VertexData.ComputeNormals(positions, data.indices, normals);
  data.normals = normals;
  const gem = new Mesh('MMDoki', scene);
  data.applyToMesh(gem);
  return gem;
}

export function createGrid(scene: Scene) {
  const lines: Vector3[][] = [];
  const colors: Color4[][] = [];
  const y = -1.52;
  for (let i = -12; i <= 12; i++) {
    const points: Vector3[] = [];
    const shades: Color4[] = [];
    for (let j = -12; j <= 12; j++) {
      const fade = Math.max(0, 1 - Math.hypot(i, j) / 12);
      points.push(new Vector3(i / 2, y, j / 2));
      shades.push(new Color4(0.36, 0.42, 0.88, 0.36 * fade));
    }
    lines.push(
      points,
      points.map(({ x, z }) => new Vector3(z, y, x)),
    );
    colors.push(shades, shades);
  }
  return CreateLineSystem('grid', { lines, colors, useVertexAlpha: true }, scene);
}
