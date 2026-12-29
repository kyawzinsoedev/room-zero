import * as T from 'three';
import type { Appearance } from './appearance';

export type Performance = 'idle' | 'talk' | 'thinking';

export function makeSuspect(look: Appearance) {
  const root = new T.Group();
  const head = new T.Group();
  const torso = new T.Group();
  root.add(torso, head);
  head.position.y = 1.67;
  const box = new T.BoxGeometry();
  const bulb = new T.IcosahedronGeometry(1, 1);
  const tube = new T.CylinderGeometry(1, 1, 1, 7);
  const materials = new Map<string, T.MeshStandardMaterial>();
  function part(geometry: T.BufferGeometry, color: string, position: [number, number, number], scale: [number, number, number], parent = root) {
    let material = materials.get(color);
    if (!material) {
      material = new T.MeshStandardMaterial({ color, roughness: .86, flatShading: true });
      materials.set(color, material);
    }
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    parent.add(mesh);
    return mesh;
  }
  const build = look.build ?? 1;
  for (const side of [-1, 1]) {
    part(box, '#2d3342', [side * .105, .42, 0], [.157, .74, .189], torso).rotation.z = side * .035;
    part(box, '#282932', [side * .13, .058, .058], [.18, .105, .276], torso);
    part(bulb, look.jacket, [side * .252 * build, 1.20, -.005], [.11, .39, .115], torso).rotation.z = -side * .18;
    part(bulb, look.skin, [side * .316 * build, .85, .025], [.068, .099, .067], torso);
  }
  part(bulb, look.jacket, [0, 1.145, 0], [.278 * build, .43, .164], torso).castShadow = true;
  part(box, look.shirt, [0, 1.23, .13], [.134, .34, .045], torso);
  for (const side of [-1, 1]) {
    part(box, look.jacket, [side * .091, 1.362, .15], [.09, .2, .034], torso).rotation.z = -side * .28;
    part(box, '#c6b38f', [side * .12, 1.12, .155], [.07, .012, .014], torso);
  }
  part(tube, look.skin, [0, 1.493, 0], [.072, .15, .071]);
  part(bulb, look.skin, [0, .005, 0], [.174, .203, .165], head);
  part(bulb, look.skin, [0, -.025, .149], [.037, .052, .034], head);
  for (const side of [-1, 1]) {
    part(bulb, look.skin, [side * .167, -.023, -.01], [.041, .064, .037], head);
    part(box, '#272733', [side * .064, .022, .153], [.031, .019, .015], head);
    part(box, look.hair, [side * .065, .061, .149], [.054, .012, .015], head).rotation.z = side * .07;
  }
  const mouth = part(box, '#66434b', [0, -.084, .145], [.059, .013, .011], head);
  part(bulb, look.hair, [0, .114, -.041], [.178, .122, .152], head);
  if (look.hairStyle === 'bob') {
    for (const side of [-1, 1]) part(bulb, look.hair, [side * .153, -.03, -.047], [.055, .151, .132], head);
    part(box, look.hair, [-.04, .094, .128], [.205, .067, .04], head).rotation.z = -.12;
  } else if (look.hairStyle === 'swept') {
    part(bulb, look.hair, [.035, .139, .058], [.14, .084, .104], head).rotation.z = -.36;
  } else if (look.hairStyle === 'bun') {
    part(bulb, look.hair, [0, .152, -.161], [.09, .089, .088], head);
    part(bulb, look.hair, [-.076, .121, .085], [.085, .055, .082], head);
  }
  if (look.accessory === 'glasses') {
    for (const side of [-1, 1]) {
      const x = side * .066;
      for (const y of [0, .046]) part(box, '#b7ac92', [x, y, .165], [.084, .009, .012], head);
      for (const edge of [-.039, .039]) part(box, '#b7ac92', [x + edge, .023, .166], [.008, .043, .011], head);
    }
    part(box, '#b7ac92', [0, .03, .168], [.056, .009, .011], head);
  } else if (look.accessory === 'headphones') {
    for (const side of [-1, 1]) {
      part(bulb, '#313744', [side * .188, -.022, -.017], [.055, .08, .069], head);
      part(box, '#374051', [side * .157, .104, -.024], [.039, .177, .039], head).rotation.z = side * .23;
    }
    part(box, '#374051', [0, .219, -.023], [.258, .026, .039], head);
  }

  function pose(time: number, phase: Performance, snap = false) {
    const moment = snap ? 0 : time;
    torso.position.y = Math.sin(moment * 1.6) * .009;
    head.position.y = 1.67 + torso.position.y;
    head.rotation.y = Math.sin(moment * .8) * .068;
    head.rotation.z = phase === 'thinking' ? -.095 : Math.sin(moment * 1.2) * .028;
    head.rotation.x = phase === 'thinking' ? -.06 : Math.sin(moment * 1.55) * .019;
    mouth.scale.y = phase === 'talk' && !snap ? .011 + Math.abs(Math.sin(moment * 12) * Math.sin(moment * 3.7)) * .028 : .013;
  }
  return { root, pose };
}
