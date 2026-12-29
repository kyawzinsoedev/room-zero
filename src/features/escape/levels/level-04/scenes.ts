import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { roomGeometry, type RoomBuilder } from '../../../../engine/scene/roomGeometry';
import type { Quality } from '../../../../storage/settings';
import { casters, glyphs, mirrorDegrees, mirrors, rotateShape, type Glyph } from './mechanics';

const glyphCharacters: Record<Glyph, string> = { Crown: '♛', Wave: '≋', Eye: '◉', Flame: '♨' };

function chamber(scene: T.Scene, inner: boolean, apertureX: number, quality: Quality) {
  const g = roomGeometry(scene);
  const { box, group, mapped, plane, texture } = g;
  const stone = inner ? '#4f6966' : '#505362';
  const dark = inner ? '#253d40' : '#292738';
  const metal = inner ? '#b19a63' : '#b1845a';

  const tile = mapped((ctx, w, h) => {
    ctx.fillStyle = inner ? '#303f40' : '#393742';
    ctx.fillRect(0, 0, w, h);
    for (let row = 0; row < 9; row++) for (let col = 0; col < 13; col++) {
      const shade = (row * 17 + col * 7 + col * row) % 5;
      ctx.fillStyle = (inner ? ['#52615c', '#4c5c58', '#475955', '#566560', '#435653'] : ['#53515c', '#4c4a58', '#504b59', '#58535d', '#474755'])[shade];
      ctx.fillRect(col * w / 13 + 1, row * h / 9 + 1, w / 13 - 2, h / 9 - 2);
    }
    for (let i = 0; i < 4200; i++) {
      ctx.fillStyle = i % 3 ? '#24223222' : '#d6c5ab27';
      ctx.fillRect(i * 7867 % w, (i * i * 17 + i * 43) % h, 1 + i % 3, 1);
    }
    ctx.strokeStyle = inner ? '#c7ac7566' : '#a88b7477';
    ctx.strokeRect(w * .13, h * .09, w * .74, h * .81);
    ctx.strokeRect(w * .15, h * .114, w * .7, h * .763);
  }, 768, 576);
  box(10.7, .15, 7.7, 0, -.09, .45, dark);
  plane(10.7, 7.7, 0, -.011, .45, tile).rotation.x = -Math.PI / 2;

  const apertureWidth = 1.58;
  const left = apertureX - apertureWidth / 2;
  const right = apertureX + apertureWidth / 2;
  box(left + 5.36, 4.66, .22, (left - 5.36) / 2, 2.33, -3.55, stone);
  box(5.36 - right, 4.66, .22, (right + 5.36) / 2, 2.33, -3.55, stone);
  box(apertureWidth, 1.46, .22, apertureX, 3.93, -3.55, stone);
  box(.22, 4.66, 7.72, -5.42, 2.33, .23, stone);
  box(.22, 4.66, 4.42, 5.42, 2.33, -1.26, stone);

  function pilasters(width: number, x: number, z: number, yaw: number, back = false) {
    const segment = group(x, 0, z);
    segment.rotation.y = yaw;
    box(width, .126, .087, 0, 4.53, .026, dark, segment);
    for (let i = 0; i < 6; i++) {
      const y = .39 + i * .716;
      const start = -width / 2;
      const end = width / 2;
      if (back && y < 3.19) {
        box(left - start, .025, .018, (left + start) / 2, y, .022, dark, segment);
        box(end - right, .025, .018, (right + end) / 2, y, .022, dark, segment);
      } else box(width, .025, .018, 0, y, .022, dark, segment);
      for (let x = start + .6 + (i % 2) * .42; x < end - .12; x += 1.27) {
        if (back && y < 3.3 && x > left - .2 && x < right + .2) continue;
        box(.021, .68, .015, x, y + .343, .021, dark, segment);
      }
    }
    for (let i = -width / 2 + .36; i < width / 2 - .22; i += 2.44) {
      if (back && i > left - .23 && i < right + .23) continue;
      box(.126, 4.45, .092, i, 2.245, .052, inner ? '#5b716c' : '#626276', segment);
      box(.22, .17, .12, i, .18, .069, dark, segment);
      box(.22, .15, .12, i, 4.37, .068, dark, segment);
    }
  }
  pilasters(10.72, 0, -3.414, 0, true);
  pilasters(7.7, -5.29, .42, Math.PI / 2);
  pilasters(4.4, 5.28, -1.23, -Math.PI / 2);

  const candle = new T.MeshStandardMaterial({ color: '#efbd80', emissive: '#fbb16b', emissiveIntensity: .75 });
  for (const x of [-4.58, 3.22]) {
    box(.096, .34, .17, x, 2.83, -3.30, metal);
    box(.168, .067, .25, x, 2.76, -3.21, dark);
    box(.078, .142, .077, x, 2.88, -3.15, candle);
    const lamp = new T.PointLight('#e8a976', 7, 4.6);
    lamp.position.set(x, 3.03, -3.05);
    scene.add(lamp);
  }

  const fill = new T.HemisphereLight(inner ? '#cce8d9' : '#c6caed', '#ac8d77', 1.65);
  const light = new T.DirectionalLight(inner ? '#f1e3bd' : '#dadcf3', 1.63);
  light.position.set(-3.1, 6.2, 4.0);
  light.castShadow = true;
  Object.assign(light.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, near: .1, far: 20 });
  light.shadow.normalBias = .027;
  scene.add(fill, light);
  const rim = new T.DirectionalLight(inner ? '#84c2b6' : '#9aa0d8', .44);
  rim.position.set(4, 3, -1.9);
  scene.add(rim);

  let dust: T.Points | undefined;
  const count = quality === 'high' ? 56 : quality === 'medium' ? 30 : 0;
  if (count) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(count * 3), 3));
    const dot = texture((ctx, w, h) => {
      const glow = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      glow.addColorStop(0, '#fff5d8');
      glow.addColorStop(1, '#fff5d800');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
    }, 24);
    dust = new T.Points(geometry, new T.PointsMaterial({ color: '#e3c089', map: dot, size: .073, transparent: true, opacity: .33, depthWrite: false }));
    dust.frustumCulled = false;
    scene.add(dust);
  }
  function floatDust(time: number) {
    if (!dust) return;
    const position = dust.geometry.attributes.position;
    for (let i = 0; i < count; i++) {
      position.setXYZ(i, (i * .618 % 1) * 8.9 - 4.4 + Math.sin(time * .26 + i) * .16,
        .5 + (i * .357 % 1) * 3.48 + Math.cos(time * .2 + i) * .11,
        (i * .513 % 1) * 5.9 - 2.65 + Math.sin(time * .18 + i) * .22);
    }
    position.needsUpdate = true;
  }
  floatDust(0);

  function inscription(characters: string, color = '#e9c89a') {
    return mapped((ctx, w, h) => {
      ctx.fillStyle = dark;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = metal;
      ctx.lineWidth = 2;
      ctx.strokeRect(7, 7, w - 14, h - 14);
      ctx.fillStyle = color;
      ctx.font = 'bold 43px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(characters, w / 2, h / 2 + 2, w - 21);
    }, 288, 94);
  }

  function doorway(ornate: boolean) {
    const opening = group(apertureX, 0, -3.43);
    box(1.66, 3.2, .055, 0, 1.6, -.18, '#101a21', opening);
    box(1.63, .085, .43, 0, .033, -.006, dark, opening);
    const beyond = new T.MeshStandardMaterial({ color: '#957b55', emissive: '#d3a374', emissiveIntensity: .38 });
    box(1.24, 2.76, .062, 0, 1.4, -.41, beyond, opening);
    for (const x of [-.7, .7]) box(.08, 3.13, .066, x, 1.56, -.102, metal, opening);
    const slab = new T.Group();
    opening.add(slab);
    box(1.576, 3.202, .21, 0, 1.591, .055, ornate ? dark : stone, slab);
    for (let i = 0; i < 4; i++) {
      box(1.57, .026, .017, 0, .39 + i * .716, .169, stone, slab);
      box(.017, .684, .013, i % 2 ? -.27 : .23, .738 + i * .716, .169, stone, slab);
    }
    if (ornate) {
      g.cylinder(.39, .047, 0, 1.74, .187, metal, slab).rotation.x = Math.PI / 2;
      g.cylinder(.267, .042, 0, 1.74, .218, dark, slab).rotation.x = Math.PI / 2;
      box(.37, .028, .022, 0, 1.74, .246, metal, slab);
      box(.028, .37, .022, 0, 1.74, .246, metal, slab);
    }
    return { opening, slab };
  }

  function pedestal(glyph: Glyph, id: string, x: number, z: number) {
    const stand = group(x, 0, z);
    box(.51, .15, .55, 0, .08, 0, dark, stand, true);
    box(.36, .86, .38, 0, .57, 0, stone, stand, true);
    box(.51, .101, .52, 0, 1.033, 0, metal, stand);
    box(.42, .068, .45, 0, 1.093, 0, dark, stand);
    const token = new T.Group();
    token.position.y = 1.15;
    stand.add(token);
    g.cylinder(.139, .052, 0, .013, 0, metal, token);
    g.mesh(g.planeGeometry, inscription(glyphCharacters[glyph]), 0, .041, 0, token).scale.set(.218, .218, 1);
    const face = token.children[token.children.length - 1];
    face.rotation.x = -Math.PI / 2;
    g.target(id, x, 1.16, z + .16, stand);
    return token;
  }
  return { ...g, dark, stone, metal, floatDust, dust: Boolean(dust), inscription, doorway, pedestal };
}

export const makeMirrorHall: RoomBuilder = (scene, quality = 'low') => {
  const apertureX = 4.14;
  const c = chamber(scene, false, apertureX, quality);
  const { box, cylinder, mesh, group, plane, target, metal, stone, dark } = c;
  const passage = c.doorway(false);
  target('passage', apertureX, 1.47, -3.18, passage.opening);

  const metalGlass = new T.MeshStandardMaterial({ color: '#6f8191', roughness: .24, metalness: .64 });
  const washedEdge = new T.MeshStandardMaterial({ color: '#76859d', emissive: '#91a9bd', emissiveIntensity: .18 });
  const ring = new T.TorusGeometry(.609, .032, 10, 48);
  const face = new T.CircleGeometry(.591, 48);
  const pins = new T.SphereGeometry(.025, 8, 6);
  const frames: T.Group[] = [];
  const inscriptions: T.Mesh[] = [];
  let reflector: Reflector | undefined;
  for (const [index, x] of [-3.32, -.71, 1.96].entries()) {
    const frame = group(x, 3.53, -3.23);
    frames.push(frame);
    box(.086, 1.29, .12, -.67, 0, -.064, dark, frame);
    box(.086, 1.29, .12, .67, 0, -.064, dark, frame);
    cylinder(.105, .13, 0, .689, .012, metal, frame);
    mesh(ring, ['#b88558', '#aaa8aa', '#786d82'][index], 0, 0, .062, frame).scale.set(1, 1.16, 1);
    mesh(face, metalGlass, 0, 0, .058, frame).scale.set(1, 1.16, 1);
    const inscription = mesh(c.planeGeometry, c.inscription(mirrors[index].icons.map((glyph) => glyphCharacters[glyph]).join('  ')), 0, 0, .088, frame);
    inscription.scale.set(.78, .29, 1);
    inscription.visible = false;
    inscriptions.push(inscription);
    if (index === 1 && quality !== 'low') {
      const size = quality === 'high' ? 384 : 256;
      reflector = new Reflector(new T.CircleGeometry(.585, 48), { color: 0xaab4bd, textureWidth: size, textureHeight: size, multisample: 0, clipBias: .003 });
      reflector.scale.y = 1.16;
      reflector.position.z = .063;
      const draw = reflector.onBeforeRender.bind(reflector);
      let last = -Infinity;
      let bearing = NaN;
      reflector.onBeforeRender = (...args) => {
        const now = performance.now();
        if (frame.rotation.y === bearing && now - last < 115) return;
        bearing = frame.rotation.y;
        last = now;
        draw(...args);
      };
      frame.add(reflector);
    } else {
      const glint = box(.055, .88, .011, -.235, .06, .066, washedEdge, frame);
      glint.rotation.z = -.40;
    }
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5;
      mesh(pins, metal, .61 * Math.cos(a), .704 * Math.sin(a), .098, frame);
    }
    target(mirrors[index].id, x, 3.56, -3.024, frame);
  }

  if (reflector) {
    const reverse = new T.MeshBasicMaterial({ color: '#4e536b' });
    const trim = new T.MeshBasicMaterial({ color: '#957154' });
    for (let x = -5; x <= 5; x += 2) {
      plane(1.98, 4.7, x, 2.34, 4.23, reverse).rotation.y = Math.PI;
      plane(.09, 4.7, x + .95, 2.34, 4.22, trim).rotation.y = Math.PI;
      plane(1.9, .08, x, 3.84, 4.21, trim).rotation.y = Math.PI;
    }
  }

  const frieze = group(-2.97, .95, -3.29);
  box(1.41, .58, .13, 0, 0, 0, dark, frieze);
  for (let i = 0; i < 4; i++) {
    box(.223, .269, .035, -.465 + i * .31, 0, .096, metal, frieze);
    box(.158, .19, .024, -.465 + i * .31, 0, .119, stone, frieze);
  }
  target('reader', -2.97, .96, -3.06, frieze);

  const scenePlane = -3.36;
  const lampPosition = new T.Vector3(.23, 2.83, 2.6);
  const pointLight = new T.PointLight('#efb28a', 0, 6.8, 2);
  pointLight.position.copy(lampPosition);
  scene.add(pointLight);
  const spotlight = group(lampPosition.x, 0, lampPosition.z);
  cylinder(.18, .09, 0, .055, 0, dark, spotlight);
  cylinder(.052, 2.6, 0, 1.37, 0, metal, spotlight);
  cylinder(.175, .27, 0, 2.79, 0, dark, spotlight).rotation.x = Math.PI / 2;
  const glow = new T.MeshStandardMaterial({ color: '#d7aa80', emissive: '#f1b48b', emissiveIntensity: 0 });
  cylinder(.135, .025, 0, 2.805, -.137, glow, spotlight).rotation.x = Math.PI / 2;

  const mechanisms: { object: T.Group; projected: T.Mesh; targetArt: T.Mesh }[] = [];
  const projection = group(0, 0, scenePlane);
  box(6.21, 1.66, .025, -.045, 2.08, -.012, '#393448', projection);
  const wall = box(1.05, .21, .046, -.05, 1.095, .021, metal, projection);
  target('wall', -.05, 1.12, scenePlane + .15, wall);
  for (const [index, x] of [-1.6, .02, 1.64].entries()) {
    const spec = casters[index];
    const worldY = 2.36;
    const worldZ = -1.39;
    const holder = group(x, 0, worldZ);
    cylinder(.146, .092, 0, .06, 0, dark, holder);
    cylinder(.029, 2.12, 0, 1.128, 0, metal, holder);
    cylinder(.075, .07, 0, 2.18, 0, metal, holder);
    const rotating = new T.Group();
    rotating.position.y = worldY;
    holder.add(rotating);
    const shape = new T.Shape();
    spec.points.forEach(([a, b], i) => i === 0 ? shape.moveTo(a, b) : shape.lineTo(a, b));
    shape.closePath();
    const relief = new T.ExtrudeGeometry(shape, { depth: .11, bevelEnabled: false, steps: 1 });
    mesh(relief, ['#a38b61', '#7e8a96', '#9c7768'][index], 0, 0, -.019, rotating).scale.set(.40, .40, .45);

    // Straight rays from the spotlight project the same spinning polygon onto the back wall.
    const scale = (scenePlane - lampPosition.z) / (worldZ - lampPosition.z);
    const centerX = lampPosition.x + (x - lampPosition.x) * scale;
    const centerY = lampPosition.y + (worldY - lampPosition.y) * scale;
    const projectedSize = scale * .40;
    const targetMaterial = c.mapped((ctx, w, h) => {
      ctx.fillStyle = '#be8f76';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#5a5260';
      ctx.lineWidth = 3;
      ctx.strokeRect(6, 6, w - 12, h - 12);
      ctx.strokeStyle = '#f8d9a6';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      rotateShape(spec.points, spec.target).forEach(([a, b], i) => {
        const px = w / 2 + a * projectedSize * w / 1.52;
        const py = h / 2 - b * projectedSize * h / 1.43;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.stroke();
    }, 256, 240);
    const targetArt = plane(1.52, 1.43, centerX, centerY, scenePlane + .018, targetMaterial);
    const projected = mesh(new T.ShapeGeometry(shape), new T.MeshBasicMaterial({
      color: '#29283b', transparent: true, opacity: .74, depthWrite: false,
    }), centerX, centerY, scenePlane + .032, scene);
    projected.scale.set(projectedSize, projectedSize, 1);
    targetArt.visible = projected.visible = false;
    mechanisms.push({ object: rotating, projected, targetArt });
    target(spec.id, x, worldY - .095, worldZ + .18, holder);
  }

  const desk = group(-2.32, 0, .93);
  box(1.25, .115, .88, 0, 1.111, 0, metal, desk, true);
  box(1.11, .94, .73, 0, .54, -.01, dark, desk, true);
  box(.49, .028, .37, -.02, 1.184, .126, '#cdb98d', desk).rotation.y = -.19;
  for (let row = 0; row < 4; row++) box(.32 - row % 2 * .07, .006, .012, -.04, 1.204, .035 + row * .06, '#656474', desk);
  target('survey', -2.38, 1.21, 1.31, desk);
  const floorMarks = group(-.79, 0, 2.05);
  for (const x of [-.28, 0, .28]) {
    cylinder(.089, .019, x, .013, 0, metal, floorMarks);
    box(.047, .011, .24, x, .031, .029, '#dfbe83', floorMarks).rotation.y = -.3;
  }
  target('marks', -.79, .115, 2.12, floorMarks);
  const stand = group(1.31, 0, 1.36);
  box(.72, .082, .49, 0, .72, 0, metal, stand, true);
  for (const x of [-.28, .28]) box(.071, .68, .09, x, .37, 0, dark, stand);
  box(.34, .022, .238, 0, .777, .064, '#d8ac79', stand);
  target('foil', 1.3, .87, 1.61, stand);
  const crown = c.pedestal('Crown', 'crown', -4.34, -2.44);
  const eye = c.pedestal('Eye', 'eye', 2.81, .97);

  const degrees = [0, 0, 10];
  const shadows = [0, 0, 0];
  let opening = false;
  return {
    targets: c.targets, hitMeshes: c.hitMeshes, smoothCamera: true, openExit: () => {},
    release: () => reflector?.dispose(),
    update: (flags) => {
      opening = flags.has('shadow-solved');
      const powered = flags.has('reflection-solved');
      pointLight.intensity = powered ? 21 : 0;
      glow.emissiveIntensity = powered ? 1.4 : 0;
      mechanisms.forEach(({ projected, targetArt }) => { projected.visible = targetArt.visible = powered; });
      crown.visible = !flags.has('sign-crown');
      eye.visible = !flags.has('sign-eye');
    },
    rotations: (positions) => {
      mirrors.forEach(({ id }, index) => {
        degrees[index] = mirrorDegrees[positions[id] ?? 4];
        inscriptions[index].visible = positions['read-' + id] === 1;
      });
      casters.forEach(({ id }, index) => { shadows[index] = positions[id] ?? 0; });
    },
    animate: (step, time, snap, idle) => {
      const end = opening ? 1.52 : 0;
      const move = Math.abs(passage.slab.position.x - end) > .004;
      passage.slab.position.x = snap || !move ? end : T.MathUtils.damp(passage.slab.position.x, end, 4.8, step);
      passage.slab.position.z = -.18 * Math.min(1, passage.slab.position.x / .35);
      frames.forEach((frame, index) => { frame.rotation.y = T.MathUtils.degToRad(degrees[index]); });
      mechanisms.forEach(({ object, projected }, index) => {
        object.rotation.z = projected.rotation.z = -shadows[index] * Math.PI / 4;
      });
      if (idle) c.floatDust(time);
      return !snap && (move || (idle && c.dust));
    },
  };
};

export const makeMirrorInner: RoomBuilder = (scene, quality = 'low') => {
  const exitX = 3.92;
  const c = chamber(scene, true, exitX, quality);
  const { box, cylinder, plane, mesh, group, target, metal, stone, dark } = c;
  const finalDoor = c.doorway(true);
  target('exit', exitX, 1.56, -3.11, finalDoor.opening);
  const entry = group(-4.02, 0, -2.93);
  box(1.66, 3.08, .45, 0, 1.54, -.1, dark, entry, true);
  box(1.29, 2.76, .36, 0, 1.39, .018, '#182c33', entry);
  box(1.17, 2.63, .025, 0, 1.335, .213, '#202735', entry);
  for (const x of [-.64, .64]) box(.08, 2.81, .075, x, 1.425, .197, metal, entry);
  box(1.45, .117, .08, 0, 2.85, .232, metal, entry);
  target('return', -4.02, 1.52, -2.64, entry);
  const tablet = group(-1.47, 0, -2.64);
  box(.83, .14, .77, 0, .09, 0, dark, tablet, true);
  box(.69, 1.35, .66, 0, .84, 0, stone, tablet, true);
  const tabletFace = mesh(c.planeGeometry, c.inscription('N · E · S · W'), 0, 1.62, .077, tablet);
  tabletFace.scale.set(.81, .544, 1);
  tabletFace.rotation.x = -.38;
  box(.48, .054, .025, 0, 1.17, .344, metal, tablet);
  target('tablet', -1.47, 1.62, -2.26, tablet);

  const table = group(.29, 0, .15);
  cylinder(.82, .147, 0, .086, 0, dark, table);
  cylinder(.49, .915, 0, .562, 0, stone, table);
  cylinder(.945, .164, 0, 1.073, 0, metal, table);
  cylinder(.872, .06, 0, 1.177, 0, dark, table);
  const compass = c.mapped((ctx, w, h) => {
    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#bba46a';
    ctx.lineWidth = 4;
    for (const r of [.42, .31, .095]) {
      ctx.beginPath(); ctx.arc(w / 2, h / 2, w * r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(w / 2, h * .09); ctx.lineTo(w / 2, h * .91); ctx.moveTo(w * .09, h / 2); ctx.lineTo(w * .91, h / 2); ctx.stroke();
    ctx.font = '700 38px Consolas'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#dbc99b';
    for (const [mark, x, y] of [['N', .5, .12], ['E', .88, .5], ['S', .5, .88], ['W', .12, .5]] as const) ctx.fillText(mark, w * x, h * y);
  }, 320, 320);
  const compassDisk = mesh(new T.CircleGeometry(.864, 48), compass, 0, 1.21, 0, table);
  compassDisk.rotation.x = -Math.PI / 2;
  target('compass', .29, 1.26, .39, table);

  const faces = glyphs.map((glyph) => c.inscription(glyphCharacters[glyph]));
  const slots = [[0, -.46], [.46, 0], [0, .46], [-.46, 0]].map(([x, z]) => {
    cylinder(.129, .03, x, 1.225, z, metal, table);
    cylinder(.102, .017, x, 1.24, z, '#1e3237', table);
    const face = mesh(c.planeGeometry, faces[0], x, 1.253, z, table);
    face.scale.set(.19, .19, 1);
    face.rotation.x = -Math.PI / 2;
    face.visible = false;
    return face;
  });
  const wave = c.pedestal('Wave', 'wave', -2.58, 1.19);
  const flame = c.pedestal('Flame', 'flame', 2.03, -2.35);
  plane(1.55, .41, .49, 3.62, -3.394, c.inscription('✧  N  ✧', '#d8dfc6'));
  for (const x of [-2.22, 2.15]) {
    box(.28, 2.29, .31, x, 1.14, -3.24, stone, scene, true);
    box(.36, .10, .37, x, 2.324, -3.22, metal);
  }

  let opening = false;
  return {
    targets: c.targets, hitMeshes: c.hitMeshes, smoothCamera: true,
    openExit: () => { opening = true; },
    release: () => faces.forEach((face) => { face.map?.dispose(); face.dispose(); }),
    update: (flags) => { wave.visible = !flags.has('sign-wave'); flame.visible = !flags.has('sign-flame'); },
    rotations: (positions) => {
      slots.forEach((slot, index) => {
        const value = positions['socket-' + index] ?? -1;
        slot.visible = value >= 0;
        if (value >= 0) slot.material = faces[value];
      });
    },
    animate: (step, time, snap, idle) => {
      const end = opening ? 1.57 : 0;
      const move = Math.abs(finalDoor.slab.position.x - end) > .004;
      finalDoor.slab.position.x = snap || !move ? end : T.MathUtils.damp(finalDoor.slab.position.x, end, 4.6, step);
      finalDoor.slab.position.z = -.18 * Math.min(1, finalDoor.slab.position.x / .35);
      if (idle && !opening) c.floatDust(time);
      return !snap && (move || (idle && !opening && c.dust));
    },
  };
};
