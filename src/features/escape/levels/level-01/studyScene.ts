import * as T from 'three';
import { roomGeometry } from '../../../../engine/scene/roomGeometry';

export const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
export const bookColors = ['#844a39', '#c29a58', '#3f6952', '#554665', '#9f6250', '#3f6952', '#9a793e', '#5d657a', '#3f6952', '#77433d'];

export function paintClock(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.save();
  ctx.scale(w / 512, h / 512);
  const center = 256;
  ctx.fillStyle = '#ead6a9';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#897049';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(center, center, 230, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#3b2519';
  ctx.font = '25px Georgia';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  numerals.forEach((n, i) => {
    const angle = i * Math.PI / 6;
    ctx.fillText(n, center + Math.sin(angle) * 192, center - Math.cos(angle) * 192);
  });
  function hand(hour: number, length: number, width: number) {
    const angle = hour * Math.PI / 6;
    ctx.strokeStyle = '#38231c';
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(center, center);
    ctx.lineTo(center + Math.sin(angle) * length, center - Math.cos(angle) * length);
    ctx.stroke();
  }
  hand(4 + 2 / 3, 101, 13);
  hand(8, 152, 8);
  ctx.beginPath();
  ctx.arc(center, center, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function paintPicture(ctx: CanvasRenderingContext2D, w: number, h: number, stars: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#202b42');
  sky.addColorStop(1, '#a57563');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#e8c082';
  const starPoints = [[.25, .19], [.68, .29], [.48, .11]];
  starPoints.slice(0, stars).forEach(([x, y]) => {
    ctx.beginPath();
    ctx.moveTo(x * w, (y - .03) * h);
    ctx.lineTo((x + .028) * w, y * h);
    ctx.lineTo(x * w, (y + .03) * h);
    ctx.lineTo((x - .028) * w, y * h);
    ctx.fill();
  });
  for (let layer = 0; layer < 3; layer++) {
    ctx.fillStyle = ['#716c73', '#495563', '#283b42'][layer];
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= 20; x++) {
      const ridge = (Math.sin(x * .66 + layer * 2 + stars) + Math.cos(x * 1.18 + layer)) * .055;
      ctx.lineTo(w * x / 20, h * (.51 + layer * .15 + ridge));
    }
    ctx.lineTo(w, h);
    ctx.fill();
  }
}

function rugPattern(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#622c30';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#432735';
  ctx.fillRect(w * .08, h * .1, w * .84, h * .8);
  ctx.fillStyle = '#773638';
  ctx.fillRect(w * .13, h * .16, w * .74, h * .68);
  ctx.strokeStyle = '#bd8050';
  ctx.lineWidth = 2;
  [.035, .06, .115, .135].forEach((inset) => {
    ctx.strokeRect(w * inset, h * inset * 1.25, w * (1 - 2 * inset), h * (1 - 2.5 * inset));
  });
  const diamond = (x: number, y: number, r: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r * 1.3, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r * 1.3, y);
    ctx.fill();
  };
  for (let x = 0; x < 27; x++) {
    for (const y of [.082, .918]) diamond(w * (.085 + x * .032), h * y, 3.5, '#d59c64');
  }
  for (let y = 0; y < 12; y++) {
    for (const x of [.09, .91]) diamond(w * x, h * (.135 + y * .066), 4, '#d59c64');
  }
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 11; col++) {
      const x = w * (.18 + col * .064);
      const y = h * (.23 + row * .135);
      diamond(x, y, 7, '#a05548');
      diamond(x, y, 2, '#ce925e');
    }
  }
  for (const [size, color] of [[.26, '#d09867'], [.247, '#462937'], [.21, '#92504a'], [.16, '#d09867'], [.145, '#492e3b'], [.08, '#ab6552']] as const) {
    diamond(w / 2, h / 2, h * size, color);
  }
}

export function makeStudy(scene: T.Scene) {
  const { targets, hitMeshes, texture, mapped, mesh, planeGeometry, box, cylinder, plane, group, target } = roomGeometry(scene);

  const darkWood = '#362119';
  const wood = '#5d3728';
  const trim = '#795035';
  const brass = '#ba8551';
  const wall = '#354754';
  const panel = '#2d3337';
  const molding = '#41494a';

  const woodTiles = Array.from({ length: 5 }, (_, i) => mapped((ctx, w, h) => {
    ctx.fillStyle = ['#664232', '#70503d', '#77533e', '#60402f', '#6f4936'][i];
    ctx.fillRect(0, 0, w, h);
    for (let n = 0; n < 50; n++) {
      const y = h * ((n * .618 + i * .19) % 1);
      ctx.strokeStyle = n % 3 ? '#2d17201b' : '#ffcc871d';
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * .3, y + Math.sin(n) * 5, w * .7, y - Math.cos(n) * 7, w, y);
      ctx.stroke();
    }
  }, 256, 64));

  box(10.7, .15, 7.7, 0, -.09, .45, '#301d18');
  for (let row = 0; row < 18; row++) {
    let start = -5.34;
    for (let col = 0; start < 5.32; col++) {
      const end = Math.min(5.34, start + (col === 0 ? .7 + row % 4 * .48 : 2.62));
      const board = mesh(planeGeometry, woodTiles[(row * 7 + col * 3) % 5], (start + end) / 2, -.009, -3.2 + row * .414, scene);
      board.scale.set(end - start - .012, .402, 1);
      board.rotation.x = -Math.PI / 2;
      start = end;
    }
  }
  box(10.75, 4.65, .22, 0, 2.325, -3.56, wall);
  box(.22, 4.65, 7.75, -5.4, 2.325, .23, '#344551');
  box(.22, 4.65, 4.4, 5.42, 2.325, -1.27, '#2d3d49');
  for (let i = 0; i < 35; i++) box(.013, 3.22, .012, -5.24 + i * .305, 2.92, -3.44, '#3b4e5a');

  function wainscot(length: number, x: number, z: number, angle: number) {
    const base = group(x, 0, z);
    base.rotation.y = angle;
    box(length, 1.1, .06, 0, .55, 0, panel, base);
    for (let x = -length / 2 + .46; x < length / 2 - .3; x += .92) {
      box(.75, .71, .025, x, .56, .044, molding, base);
      box(.66, .61, .029, x, .56, .06, panel, base);
    }
    for (const [y, h] of [[.1, .12], [1.1, .09], [4.56, .15]]) {
      box(length, h, .105, 0, y, .045, molding, base);
      box(length, .026, .12, 0, y + h / 2, .06, '#525450', base);
    }
  }
  wainscot(10.7, 0, -3.42, 0);
  wainscot(7.7, -5.27, .4, Math.PI / 2);
  wainscot(4.4, 5.28, -1.26, -Math.PI / 2);

  // Recessed window and mullions.
  const window = group(-5.2, 2.63, -.63);
  window.rotation.y = Math.PI / 2;
  box(2.18, 2.2, .14, 0, 0, 0, darkWood, window);
  const glass = new T.MeshStandardMaterial({ color: '#6b8d9c', emissive: '#3b5368', emissiveIntensity: .53 });
  box(1.92, 1.95, .17, 0, 0, .023, glass, window);
  for (const x of [-1, 0, 1]) box(.09, 2.07, .12, x, 0, .15, trim, window);
  for (const y of [-1, -.34, .34, 1]) box(2.08, .075, .12, 0, y, .15, trim, window);
  box(2.31, .11, .34, 0, -1.07, .21, wood, window);

  const shelf = group(-3.55, 0, -2.83);
  box(1.95, 3.49, .12, 0, 1.78, -.31, darkWood, shelf);
  for (const x of [-.94, .94]) box(.16, 3.55, .76, x, 1.78, 0, wood, shelf, true);
  for (const y of [.14, .75, 1.48, 2.21, 2.94, 3.53]) {
    box(1.98, .1, .78, 0, y, 0, wood, shelf, true);
    box(2.01, .04, .075, 0, y + .025, .414, trim, shelf);
  }
  box(2.11, .12, .86, 0, 3.6, 0, trim, shelf);
  for (let row = 0; row < 4; row++) {
    const count = [8, 9, 9, 7][row];
    let x = -.79;
    for (let i = 0; i < count; i++) {
      const width = .115 + ((i * 3 + row) % 5) * .016;
      const height = .28 + ((i * 7 + row * 5) % 7) * .038 + (i % 3) * .046;
      const color = row === 2 && [1, 4, 7].includes(i) ? '#3f6952' : bookColors.filter((tone) => tone !== '#3f6952')[(row * 2 + i) % 7];
      const bottom = [.8, 1.53, 2.26, 2.99][row];
      box(width, height, .36, x + width / 2, bottom + height / 2, .13, color, shelf);
      box(width * .8, .015, .01, x + width / 2, bottom + height - .055, .317, '#b98858', shelf);
      x += width + .021;
    }
  }
  for (const x of [-.47, .44]) {
    box(.76, .44, .065, x, .44, .398, wood, shelf);
    box(.65, .34, .028, x, .44, .443, trim, shelf);
    cylinder(.04, .045, x, .45, .47, brass, shelf).rotation.x = Math.PI / 2;
  }
  target('books', -3.55, 2.48, -2.39, shelf);

  const desk = group(-1.18, 0, -1.59);
  box(2.63, .15, 1.22, 0, 1.29, 0, trim, desk, true);
  box(2.55, .095, 1.16, 0, 1.19, 0, wood, desk, true);
  box(2.38, .31, 1.02, 0, 1.00, 0, darkWood, desk, true);
  for (const x of [-1.1, 1.1]) for (const z of [-.43, .43]) box(.16, .92, .16, x, .46, z, wood, desk, true);
  for (const x of [-.78, 0, .78]) {
    box(.72, .238, .063, x, 1.01, .533, wood, desk);
    box(.65, .167, .018, x, 1.01, .572, trim, desk);
    box(.14, .038, .055, x, 1.04, .602, brass, desk);
  }
  cylinder(.026, .009, 0, .971, .585, '#31221b', desk).rotation.x = Math.PI / 2;
  box(.77, .012, .49, -.17, 1.372, .04, '#382c30', desk).rotation.y = -.06;
  box(.31, .038, .4, .4, 1.387, -.23, '#824938', desk).rotation.y = -.17;
  box(.13, .12, .13, .98, 1.4, -.31, '#303437', desk);
  for (let i = 0; i < 3; i++) box(.016, .24, .016, .94 + i * .033, 1.51, -.31, '#b1824b', desk).rotation.z = (i - 1) * .15;
  target('drawer', -1.18, 1.06, -.95, desk);

  const lampX = -2.01;
  cylinder(.25, .065, lampX, 1.392, -1.8, darkWood);
  cylinder(.19, .04, lampX, 1.438, -1.8, brass);
  cylinder(.032, .57, lampX, 1.72, -1.8, brass);
  const lampshade = new T.MeshStandardMaterial({ color: '#e3af62', emissive: '#a75525', emissiveIntensity: .55, side: T.DoubleSide });
  mesh(new T.CylinderGeometry(.15, .35, .32, 32, 1, true), lampshade, lampX, 2.03, -1.8, scene);
  cylinder(.354, .019, lampX, 1.87, -1.8, '#926040');
  cylinder(.151, .017, lampX, 2.19, -1.8, '#a9713e');
  const lamp = new T.PointLight('#ffbd73', 14, 5.4, 2);
  lamp.position.set(lampX, 1.89, -1.67);
  scene.add(lamp);

  const chair = group(-2.09, 0, -.13);
  chair.rotation.y = -.38;
  for (const x of [-.31, .31]) {
    for (const z of [-.29, .29]) box(.074, z > 0 ? 1.33 : .59, .078, x, z > 0 ? .665 : .295, z, wood, chair, true);
  }
  box(.73, .108, .67, 0, .60, 0, wood, chair, true);
  box(.64, .071, .58, 0, .677, -.012, '#3f514b', chair);
  box(.73, .14, .084, 0, 1.26, .29, trim, chair, true);
  for (const x of [-.17, 0, .17]) box(.042, .48, .055, x, .98, .29, wood, chair, true);

  const clock = group(-.92, 3.08, -3.32);
  cylinder(.565, .11, 0, 0, 0, darkWood, clock).rotation.x = Math.PI / 2;
  cylinder(.529, .1, 0, 0, .045, brass, clock).rotation.x = Math.PI / 2;
  cylinder(.476, .024, 0, 0, .101, '#d0ad78', clock).rotation.x = Math.PI / 2;
  const faceMap = texture(paintClock);
  const face = new T.Mesh(new T.CircleGeometry(.475, 64), new T.MeshStandardMaterial({ map: faceMap }));
  face.position.z = .117;
  clock.add(face);
  target('clock', -.92, 3.08, -3.16, clock);

  const pictures = group(.85, 2.77, -3.34);
  for (const [index, x, y, w, h] of [[0, -.42, .17, .76, .92], [1, .49, -.06, .83, .69]]) {
    box(w + .11, h + .11, .09, x, y, 0, darkWood, pictures);
    box(w + .04, h + .04, .05, x, y, .047, brass, pictures);
    box(w, h, .046, x, y, .059, '#bfa785', pictures);
    const art = mesh(planeGeometry, mapped((ctx, width, height) => paintPicture(ctx, width, height, index + 2), 256), x, y, .086, pictures);
    art.scale.set(w - .10, h - .10, 1);
  }
  target('pictures', .87, 2.84, -3.2, pictures);

  const door = group(3.35, 0, -3.28);
  box(2.14, 3.62, .2, 0, 1.81, 0, darkWood, door);
  const hinge = new T.Group();
  hinge.position.set(.925, 0, .085);
  door.add(hinge);
  const leaf = new T.Group();
  leaf.position.set(-.925, 0, -.085);
  hinge.add(leaf);
  box(1.85, 3.45, .21, 0, 1.725, .085, wood, leaf, true);
  for (const x of [-1.02, 1.02]) {
    box(.16, 3.58, .22, x, 1.79, .155, trim, door);
    box(.039, 3.58, .037, x + (x > 0 ? -.023 : .023), 1.79, .285, brass, door);
  }
  box(2.22, .14, .25, 0, 3.58, .16, trim, door);
  box(2.05, .055, .24, 0, 3.455, .169, wood, door);
  for (const [y, h] of [[.68, .94], [2.38, 1.58]]) {
    for (const x of [-.418, .418]) {
      box(.733, h, .046, x, y, .195, darkWood, leaf);
      box(.676, h - .058, .035, x, y, .221, trim, leaf);
      box(.596, h - .137, .04, x, y, .247, wood, leaf);
    }
  }
  box(.13, .39, .046, -.73, 1.52, .237, brass, leaf);
  cylinder(.071, .07, -.73, 1.57, .301, '#d2a365', leaf).rotation.x = Math.PI / 2;
  const keypad = group(1.98, 1.53, -3.3);
  box(.335, .505, .137, 0, 0, 0, '#35373b', keypad);
  box(.258, .114, .018, 0, .146, .077, '#1e2627', keypad);
  const display = new T.MeshStandardMaterial({ color: '#9e5c36', emissive: '#e37d3d', emissiveIntensity: .72 });
  box(.144, .022, .013, 0, .145, .09, display, keypad);
  for (let i = 0; i < 12; i++) box(.051, .044, .019, (i % 3 - 1) * .076, .039 - Math.floor(i / 3) * .068, .083, '#9d8d77', keypad);
  target('exit', 1.99, 1.57, -3.14, keypad);
  door.traverse((part) => {
    if (part instanceof T.Mesh) {
      part.userData.hotspot = 'exit';
      hitMeshes.push(part);
    }
  });

  const rug = plane(5.12, 2.85, .11, .018, 1.12, mapped(rugPattern, 768, 512));
  rug.rotation.x = -Math.PI / 2;
  const curl = box(.3, .025, .26, 2.53, .052, 2.41, '#845544');
  curl.rotation.z = .24;
  for (let i = 0; i < 65; i++) {
    const x = -2.39 + i * .078;
    for (const z of [-.34, 2.58]) box(.024, .008, .102 + i % 3 * .023, x, .014, z, i % 3 ? '#a57b57' : '#795038');
  }
  target('rug', .65, .06, 1.78, rug);
  curl.userData.hotspot = 'rug';
  hitMeshes.push(curl);

  const fill = new T.HemisphereLight('#dfebff', '#a67b5e', 1.85);
  const key = new T.DirectionalLight('#ffe0b5', 2.0);
  key.position.set(-3, 6, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, near: .1, far: 20 });
  key.shadow.normalBias = .024;
  key.shadow.bias = -.00014;
  const bounce = new T.DirectionalLight('#9fbcfa', .48);
  bounce.position.set(5, 4, -2);
  scene.add(fill, key, bounce);

  return { targets, hitMeshes, openExit: () => { hinge.rotation.y = .92; } };
}


