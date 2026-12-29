import * as T from 'three';
import { roomGeometry, type RoomBuilder } from '../../../../engine/scene/roomGeometry';

export const makeArchive: RoomBuilder = (scene) => {
  const { box, cylinder, plane, mapped, group, target, targets, hitMeshes } = roomGeometry(scene);
  const steel = '#435259';
  const dark = '#253137';
  const edge = '#788486';
  const concrete = '#6b7470';
  const ochre = '#b88e4a';
  const paper = '#cfbf93';

  const floor = mapped((ctx, w, h) => {
    const tiles = ['#4f5758', '#535b5c', '#5d6360', '#566061', '#495455'];
    for (let y = 0; y < 10; y++) {
      for (let x = 0; x < 14; x++) {
        ctx.fillStyle = tiles[(x * 7 + y * 3 + x * y) % tiles.length];
        ctx.fillRect(x * w / 14, y * h / 10, w / 14 - 1.1, h / 10 - 1.1);
      }
    }
    for (let i = 0; i < 4200; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#dadcc111' : '#16141422';
      ctx.fillRect(i * 7919 % w, (i * i * 47 + i * 13) % h, i % 4 + 1, 1);
    }
    ctx.strokeStyle = '#b79653a0';
    ctx.lineWidth = 4;
    ctx.setLineDash([24, 8]);
    ctx.strokeRect(w * .66, h * .085, w * .258, h * .79);
  }, 1024, 768);
  box(10.7, .15, 7.7, 0, -.095, .45, dark);
  plane(10.7, 7.7, 0, -.011, .45, floor).rotation.x = -Math.PI / 2;
  box(7.67, 4.65, .22, -1.55, 2.325, -3.55, concrete);
  box(.97, 4.65, .22, 4.87, 2.325, -3.55, concrete);
  box(2.55, 1.48, .22, 3.42, 3.91, -3.55, concrete);
  box(.22, 4.65, 7.74, -5.42, 2.325, .23, '#606e6a');
  box(.22, 4.65, 4.42, 5.44, 2.325, -1.27, '#566460');
  for (const [length, x, z, rotation] of [[7.61, -1.55, -3.42, 0], [.94, 4.87, -3.42, 0], [7.7, -5.29, .42, Math.PI / 2], [4.36, 5.31, -1.25, -Math.PI / 2]]) {
    const wall = group(x, 0, z);
    wall.rotation.y = rotation;
    box(length, 1.12, .025, 0, .56, 0, '#424f4f', wall);
    box(length, .055, .035, 0, 1.1, .015, '#8d906f', wall);
    box(length, .12, .055, 0, .085, .026, dark, wall);
    box(length, .1, .09, 0, 4.59, .002, steel, wall);
    for (let x = -length / 2 + .85; x < length / 2; x += 1.22) {
      box(.012, 3.39, .012, x, 2.83, .014, '#58625f', wall);
    }
  }

  function sign(text: string, x: number, y: number, w: number, h: number, background = '#25383e', ink = '#ddcfab', z = -3.39) {
    const material = mapped((ctx, width, height) => {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.strokeRect(7, 7, width - 14, height - 14);
      ctx.fillStyle = ink;
      ctx.font = 'bold 48px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, width / 2, height / 2 + 1, width - 34);
    }, 512, 96);
    return plane(w, h, x, y, z, material);
  }

  sign('RECORDS  /  B', -2.73, 3.88, 2.35, .32);
  sign('EXIT', 3.43, 4.00, 1.07, .34, '#755632', '#f4ddb0');

  const shelf = group(-3.58, 0, -2.69);
  for (const x of [-1.07, 1.07]) {
    for (const z of [-.37, .37]) box(.075, 3.72, .075, x, 1.86, z, steel, shelf, true);
  }
  for (let row = 0; row < 5; row++) {
    const y = .19 + row * .84;
    box(2.23, .092, .83, 0, y, 0, steel, shelf, true);
    box(2.25, .055, .038, 0, y, .425, edge, shelf);
    if (row === 4) break;
    for (let i = 0; i < (row % 2 === 0 ? 3 : 2); i++) {
      const w = row % 2 === 0 ? .58 : .77;
      const x = row % 2 === 0 ? -.68 + i * .68 : -.56 + i * .88;
      const height = .39 + (row * 3 + i) % 3 * .075;
      const color = ['#a38253', '#a29470', '#656e60', '#8d684b'][(row + i) % 4];
      box(w, height, .63, x, y + .05 + height / 2, .027, color, shelf);
      box(w + .025, .081, .655, x, y + .062 + height, .026, color, shelf);
      box(.17, .072, .012, x, y + height * .55, .352, paper, shelf);
      box(.09, .018, .012, x, y + height * .55, .362, dark, shelf);
    }
    if (row % 2) {
      for (let i = 0; i < 3; i++) {
        box(.116, .58 - i * .035, .5, .59 + i * .133, y + .34 - i * .017, .097, ['#526e70', '#92794d', '#785852'][i], shelf);
        box(.072, .15, .012, .59 + i * .133, y + .31, .353, paper, shelf);
      }
    }
  }
  box(.21, .13, .025, -.06, 2.1, .44, paper, shelf).rotation.z = -.15;
  target('index', -3.54, 2.36, -2.2, shelf);

  const cabinet = group(.44, 0, -2.91);
  for (const x of [-.46, .46]) {
    box(.87, 2.64, .67, x, 1.36, 0, steel, cabinet, true);
    box(.9, .068, .71, x, 2.69, 0, edge, cabinet);
    for (let row = 0; row < 5; row++) {
      const y = .35 + row * .49;
      box(.771, .45, .035, x, y, .348, '#52636a', cabinet);
      box(.19, .073, .021, x, y + .105, .373, dark, cabinet);
      box(.155, .043, .018, x, y + .105, .385, paper, cabinet);
      box(.162, .032, .054, x, y - .034, .383, edge, cabinet);
    }
  }
  const memo = box(.235, .31, .025, .55, 1.66, .414, '#e2d3a8', cabinet);
  memo.rotation.z = -.16;
  box(.115, .034, .024, .53, 1.805, .438, dark, cabinet);
  box(.78, .26, .48, -.41, 2.85, 0, '#8d6d4d', cabinet);
  box(.24, .091, .016, -.41, 2.83, .25, paper, cabinet);
  target('memo', .64, 2, -2.44, cabinet);

  const desk = group(-1.15, 0, -1.06);
  box(2.46, .123, 1.15, 0, 1.26, 0, '#947758', desk, true);
  box(2.4, .074, 1.11, 0, 1.169, 0, dark, desk);
  for (const x of [-1.1, 1.1]) for (const z of [-.43, .43]) box(.087, 1.18, .087, x, .59, z, steel, desk, true);
  box(.64, .86, .81, .74, .52, 0, steel, desk, true);
  for (let row = 0; row < 3; row++) {
    box(.575, .22, .035, .74, .27 + row * .23, .419, '#647478', desk);
    box(.17, .024, .043, .74, .31 + row * .23, .448, dark, desk);
  }
  box(.68, .019, .44, -.33, 1.333, .21, '#364b4d', desk).rotation.y = .1;
  box(.49, .024, .29, -.31, 1.35, .217, '#d6c690', desk).rotation.y = .07;
  for (let i = 0; i < 5; i++) box(.31 - i % 3 * .05, .003, .008, -.33, 1.365, .14 + i * .037, '#7d7457', desk).rotation.y = .07;
  box(.66, .043, .39, .68, 1.343, -.17, '#746247', desk).rotation.y = -.2;
  box(.52, .039, .34, .68, 1.382, -.16, '#8d8b6d', desk).rotation.y = .13;
  cylinder(.197, .058, -.83, 1.35, -.25, dark, desk);
  const lampArm = box(.049, .59, .049, -.73, 1.65, -.25, steel, desk);
  lampArm.rotation.z = -.33;
  box(.28, .11, .22, -.62, 1.94, -.24, '#576b62', desk).rotation.z = -.1;
  const lampGlow = new T.MeshStandardMaterial({ color: '#e9cc92', emissive: '#edbb71', emissiveIntensity: .75 });
  box(.24, .024, .167, -.626, 1.875, -.24, lampGlow, desk);
  const lamp = new T.PointLight('#f6c78c', 10, 4.2);
  lamp.position.set(-1.77, 1.83, -1.23);
  scene.add(lamp);
  target('log', -1.4, 1.39, -.72, desk);

  const crate = group(-3.05, 0, 1.34);
  crate.rotation.y = -.15;
  box(1.21, .15, .74, 0, .089, 0, '#6f5637', crate);
  for (const x of [-.58, .58]) box(.074, .41, .75, x, .227, 0, '#907247', crate, true);
  for (const z of [-.34, .34]) box(1.18, .32, .067, 0, .195, z, '#886d44', crate, true);
  box(1.06, .044, .62, 0, .19, 0, '#464439', crate);
  for (const x of [-.48, .48]) box(.095, .29, .037, x, .205, .39, '#4e4d40', crate);
  box(.3, .085, .018, .033, .23, .385, paper, crate);
  const fuse = new T.Group();
  crate.add(fuse);
  cylinder(.06, .34, 0, .27, -.025, '#ebdfc7', fuse).rotation.z = Math.PI / 2;
  for (const x of [-.153, .153]) cylinder(.071, .075, x, .27, -.025, '#a79771', fuse).rotation.z = Math.PI / 2;
  target('crate', -3.06, .37, 1.41, crate);

  const breaker = group(1.67, 2.52, -3.3);
  box(.47, .65, .16, 0, 0, 0, dark, breaker, true);
  box(.39, .56, .061, 0, 0, .1, steel, breaker);
  box(.27, .126, .015, 0, .142, .145, ochre, breaker);
  box(.17, .061, .025, 0, -.102, .151, dark, breaker);
  box(.063, .073, .032, .08, -.084, .16, '#98916a', breaker);
  box(.046, 1.67, .045, 0, .88, -.072, edge, breaker);
  box(.046, .48, .045, 0, -.46, -.072, edge, breaker);
  box(.43, .045, .051, .2, -.68, -.075, edge, breaker);
  target('breaker', 1.67, 2.6, -3.1, breaker);

  const door = group(3.43, 0, -3.33);
  for (const x of [-1.23, 1.23]) box(.18, 3.52, .28, x, 1.76, .04, dark, door);
  box(2.61, .22, .31, 0, 3.49, .075, dark, door);
  box(2.31, 3.34, .07, 0, 1.67, -.18, '#1a2326', door);
  const leaf = new T.Group();
  door.add(leaf);
  box(2.28, 3.32, .18, 0, 1.66, .043, '#4d6369', leaf, true);
  for (const y of [.42, 1.02, 1.65, 2.22, 2.82]) box(2.19, .037, .022, 0, y, .144, dark, leaf);
  box(.077, 3.29, .046, -.99, 1.665, .152, edge, leaf);
  box(.077, 3.29, .046, .99, 1.665, .152, edge, leaf);
  box(.35, .069, .054, -.65, 1.48, .18, edge, leaf);
  for (let i = 0; i < 10; i++) {
    const stripe = box(.117, .076, .014, -.81 + i * .18, .21, .147, ochre, leaf);
    stripe.rotation.z = .41;
  }

  const controls = group(2.03, 1.53, -3.26);
  box(.36, .55, .18, 0, 0, 0, dark, controls);
  const screen = new T.MeshStandardMaterial({ color: '#293532', emissive: '#65d3a3', emissiveIntensity: 0 });
  box(.261, .127, .015, 0, .154, .097, screen, controls);
  for (const x of [-.077, .077]) for (const y of [-.005, -.13]) box(.093, .078, .023, x, y, .102, '#85908a', controls);
  target('exit', 2.03, 1.56, -3.1, controls);
  door.traverse((part) => {
    if (part instanceof T.Mesh) {
      part.userData.hotspot = 'exit';
      hitMeshes.push(part);
    }
  });

  const ceilingLight = new T.MeshStandardMaterial({ color: '#c2d7cd', emissive: '#c7f5ee', emissiveIntensity: .65 });
  for (const x of [-2.7, 1.52]) {
    box(.055, .39, .055, x - .58, 4.39, -.89, steel);
    box(.055, .39, .055, x + .58, 4.39, -.89, steel);
    box(1.65, .10, .28, x, 4.17, -.89, dark);
    box(1.5, .046, .192, x, 4.114, -.89, ceilingLight);
  }
  const fill = new T.HemisphereLight('#c4e4e4', '#7c7460', 1.8);
  const key = new T.DirectionalLight('#dfebde', 2.25);
  key.position.set(-3, 6, 4.3);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, near: .1, far: 20 });
  key.shadow.normalBias = .024;
  key.shadow.bias = -.00014;
  const rim = new T.DirectionalLight('#a1bdcc', .55);
  rim.position.set(5, 3, -2);
  scene.add(fill, key, rim);

  return {
    targets,
    hitMeshes,
    openExit: () => { leaf.position.x = 1.52; },
    update: (flags) => {
      fuse.visible = !flags.has('found-fuse');
      screen.emissiveIntensity = flags.has('power') ? .83 : 0;
    },
  };
};

