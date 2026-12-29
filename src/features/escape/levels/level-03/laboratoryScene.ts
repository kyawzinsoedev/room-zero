import * as T from 'three';
import { roomGeometry, type RoomBuilder } from '../../../../engine/scene/roomGeometry';

export const makeLaboratory: RoomBuilder = (scene) => {
  const { box, cylinder, mapped, plane, group, target, targets, hitMeshes } = roomGeometry(scene);
  const ink = '#23343f';
  const frame = '#486471';
  const metal = '#819498';
  const wall = '#627782';
  const paper = '#d4cda8';
  const orange = '#c79259';
  const light = new T.MeshStandardMaterial({ color: '#b7dceb', emissive: '#a8daee', emissiveIntensity: .6 });
  const off = new T.MeshStandardMaterial({ color: '#213735', emissive: '#7de3a8', emissiveIntensity: .04 });

  const floor = mapped((ctx, width, height) => {
    ctx.fillStyle = '#283d47';
    ctx.fillRect(0, 0, width, height);
    const tones = ['#3e515c', '#465c66', '#4e626b', '#374d57'];
    for (let y = 0; y < 8; y++) for (let x = 0; x < 12; x++) {
      ctx.fillStyle = tones[(x * 7 + y * 13 + x * y) % tones.length];
      ctx.fillRect(x * width / 12 + 1, y * height / 8 + 1, width / 12 - 2, height / 8 - 2);
    }
    for (let i = 0; i < 3300; i++) {
      ctx.fillStyle = i % 4 ? '#111a221f' : '#c2d3ce35';
      ctx.fillRect(i * 9391 % width, (i * i * 17 + i * 23) % height, 1 + i % 4, 1);
    }
    ctx.strokeStyle = '#a89961';
    ctx.lineWidth = 3;
    ctx.setLineDash([18, 10]);
    ctx.strokeRect(width * .22, height * .09, width * .67, height * .76);
  }, 768, 576);
  box(10.7, .13, 7.7, 0, -.09, .45, ink);
  plane(10.7, 7.7, 0, -.015, .45, floor).rotation.x = -Math.PI / 2;
  box(8.06, 4.64, .23, -1.34, 2.32, -3.55, wall);
  box(.59, 4.64, .23, 5.05, 2.32, -3.55, wall);
  box(2.08, 1.33, .23, 3.73, 3.98, -3.55, wall);
  box(.22, 4.64, 7.75, -5.42, 2.32, .21, '#536b79');
  box(.22, 4.64, 4.38, 5.43, 2.32, -1.22, '#536c77');
  for (const [w, x, z, yaw] of [[8.03, -1.34, -3.42, 0], [.59, 5.05, -3.42, 0], [7.69, -5.28, .42, Math.PI / 2], [4.34, 5.29, -1.23, -Math.PI / 2]]) {
    const segment = group(x, 0, z);
    segment.rotation.y = yaw;
    box(w, .96, .03, 0, .51, 0, frame, segment);
    box(w, .06, .065, 0, .99, .021, metal, segment);
    box(w, .14, .074, 0, .1, .02, ink, segment);
    box(w, .12, .085, 0, 4.54, .03, ink, segment);
    for (let pos = -w / 2 + 1.1; pos < w / 2; pos += 1.09) {
      box(.019, 3.53, .017, pos, 2.77, .011, '#73868b', segment);
    }
  }
  for (const x of [-3.36, .18, 2.87]) {
    box(1.55, .1, .32, x, 4.29, -.98, ink);
    box(1.33, .049, .21, x, 4.218, -.98, light);
    for (const end of [-.58, .58]) box(.055, .31, .055, x + end, 4.47, -.98, frame);
  }

  function decal(text: string, w: number, h: number, x: number, y: number, z: number) {
    const label = mapped((ctx, width, height) => {
      ctx.fillStyle = '#263b47';
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = '#85959a';
      ctx.strokeRect(4, 4, width - 8, height - 8);
      ctx.fillStyle = '#d6d8c9';
      ctx.font = 'bold 32px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, width / 2, height / 2 + 1, width - 22);
    }, 384, 64);
    plane(w, h, x, y, z, label);
  }

  const lockers = group(-4.03, 0, -2.83);
  for (const x of [-.43, .43]) {
    box(.81, 3.31, .73, x, 1.72, 0, frame, lockers, true);
    box(.73, 3.13, .051, x, 1.73, .39, '#5f7882', lockers);
    for (let i = 0; i < 4; i++) box(.42, .022, .012, x, 2.88 - i * .07, .429, ink, lockers);
    box(.13, .27, .036, x + .22, 1.51, .429, ink, lockers);
    box(.055, .16, .031, x + .23, 1.51, .453, metal, lockers);
    box(.19, .1, .018, x, 2.49, .423, paper, lockers);
  }
  box(.205, .27, .019, .25, 1.99, .426, paper, lockers).rotation.z = -.12;
  target('locker-note', -3.78, 2.09, -2.36, lockers);

  const circuit = group(-2.75, 2.14, -3.28);
  box(.65, .93, .23, 0, 0, 0, ink, circuit, true);
  box(.54, .7, .035, 0, .028, .14, '#25464b', circuit);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    box(.091, .102, .024, -.16 + i * .109, .29 - j * .124, .171, i % 2 === j % 2 ? '#688a8b' : '#4f6e77', circuit);
  }
  box(.28, .022, .027, 0, -.33, .161, off, circuit);
  box(.05, 1.27, .049, -.18, .84, -.04, metal, circuit);
  box(.05, .73, .049, .14, -.68, -.04, metal, circuit);
  target('circuit', -2.75, 2.14, -3.07, circuit);

  const vault = group(-1.3, 1.63, -3.22);
  box(2.09, 2.54, .29, 0, 0, 0, ink, vault, true);
  cylinder(1.095, .27, 0, 0, .105, frame, vault).rotation.x = Math.PI / 2;
  cylinder(.977, .29, 0, 0, .12, '#101e26', vault).rotation.x = Math.PI / 2;
  box(1.47, .082, .18, 0, -.41, .26, '#54727e', vault);
  const key = new T.Group();
  key.position.set(.16, -.33, .27);
  key.visible = false;
  vault.add(key);
  box(.31, .039, .037, 0, 0, 0, '#d0aa65', key);
  box(.069, .039, .095, .12, 0, .034, '#d0aa65', key);
  cylinder(.08, .038, -.18, 0, 0, '#b99355', key);

  const hinge = new T.Group();
  hinge.position.set(-.94, 0, .286);
  vault.add(hinge);
  const leaf = new T.Group();
  leaf.position.x = .94;
  hinge.add(leaf);
  cylinder(.965, .14, 0, 0, .022, '#778b92', leaf).rotation.x = Math.PI / 2;
  cylinder(.834, .077, 0, 0, .105, '#526d7d', leaf).rotation.x = Math.PI / 2;
  for (let n = 0; n < 10; n++) {
    const theta = n * Math.PI / 5;
    cylinder(.045, .052, Math.sin(theta) * .89, Math.cos(theta) * .89, .118, ink, leaf).rotation.x = Math.PI / 2;
  }
  cylinder(.245, .11, 0, 0, .148, '#9b8c6b', leaf).rotation.x = Math.PI / 2;
  cylinder(.167, .12, 0, 0, .171, frame, leaf).rotation.x = Math.PI / 2;
  for (const angle of [0, Math.PI / 3, 2 * Math.PI / 3]) box(.055, .56, .051, 0, 0, .229, orange, leaf).rotation.z = angle;
  for (const y of [-.62, .62]) box(.21, .153, .21, -.91, y, .114, '#81938f', leaf);
  target('vault', -1.3, 1.66, -2.78, vault);

  const keypad = group(.029, 1.53, -3.28);
  box(.37, .58, .17, 0, 0, 0, ink, keypad);
  box(.264, .109, .03, 0, .158, .097, off, keypad);
  for (let i = 0; i < 9; i++) box(.062, .048, .027, (i % 3 - 1) * .075, .065 - Math.floor(i / 3) * .083, .112, metal, keypad);
  box(.09, .039, .02, 0, -.179, .11, orange, keypad);
  target('vault-panel', .029, 1.53, -3.07, keypad);

  const board = group(.83, 3.35, -3.35);
  box(1.84, .91, .09, 0, 0, 0, ink, board);
  box(1.72, .79, .035, 0, 0, .058, '#aab6a6', board);
  for (let i = 0; i < 5; i++) box(.46 - i % 3 * .07, .019, .013, -.39, -.22 + i * .097, .082, '#4d716c', board);
  box(.31, .37, .021, .39, .02, .088, paper, board).rotation.z = .12;
  box(.064, .045, .013, .364, .19, .11, orange, board);
  target('board-note', 1.01, 3.38, -3.16, board);

  const monitors = group(1.53, 0, -2.64);
  box(1.64, .118, .71, 0, 1.24, 0, frame, monitors, true);
  for (const x of [-.7, .7]) box(.08, 1.22, .62, x, .61, 0, ink, monitors, true);
  for (const x of [-.35, .4]) {
    box(.086, .27, .13, x, 1.39, -.02, ink, monitors);
    box(.69, .43, .143, x, 1.72, -.04, ink, monitors);
    box(.594, .332, .029, x, 1.74, .043, '#173d45', monitors);
    for (let line = 0; line < 4; line++) {
      box(.24 - line % 3 * .045, .016, .01, x - .085, 1.64 + line * .054, .063, '#6bad91', monitors);
    }
  }
  box(.31, .019, .226, .16, 1.313, .23, paper, monitors).rotation.y = -.14;
  target('monitor-note', 1.83, 2.01, -2.48, monitors);

  const bench = group(-1.01, 0, .65);
  box(2.71, .13, 1.14, 0, 1.23, 0, '#7b8d8b', bench, true);
  box(2.56, .086, 1, 0, 1.13, 0, ink, bench);
  for (const x of [-1.23, 1.23]) for (const z of [-.45, .45]) box(.093, 1.13, .09, x, .565, z, frame, bench, true);
  box(.7, .035, .44, -.14, 1.315, .25, '#415e66', bench).rotation.y = .07;
  box(.55, .031, .33, -.13, 1.345, .24, paper, bench).rotation.y = .07;
  for (let i = 0; i < 4; i++) box(.32 - i % 3 * .05, .005, .008, -.14, 1.364, .17 + i * .044, '#687468', bench);
  box(.51, .094, .4, -.85, 1.345, -.2, ink, bench);
  box(.094, .45, .1, -.89, 1.61, -.32, frame, bench);
  box(.34, .1, .15, -.75, 1.851, -.3, '#4e707e', bench).rotation.z = -.14;
  box(.1, .2, .1, -.6, 1.727, -.3, metal, bench);
  box(.46, .068, .27, .8, 1.335, -.21, ink, bench);
  for (let i = 0; i < 5; i++) {
    cylinder(.044, .19 + (i % 2) * .03, .62 + .09 * i, 1.476, -.22, ['#708d71', '#507f81', '#a8884f'][i % 3], bench);
    cylinder(.05, .025, .62 + .09 * i, 1.583 + (i % 2) * .015, -.22, ink, bench);
  }
  target('bench-note', -.99, 1.45, .92, bench);

  const cart = group(2.42, 0, 1.52);
  cart.rotation.y = .16;
  for (const y of [.28, .66, 1.04]) {
    box(.93, .051, .64, 0, y, 0, y > 1 ? metal : frame, cart, true);
    box(.95, .05, .041, 0, y + .031, .308, frame, cart);
  }
  for (const x of [-.435, .435]) for (const z of [-.27, .27]) {
    box(.043, .94, .045, x, .58, z, metal, cart);
    cylinder(.097, .055, x, .1, z, ink, cart).rotation.x = Math.PI / 2;
  }
  box(.35, .023, .25, .18, 1.08, .096, paper, cart).rotation.y = -.14;
  box(.25, .14, .28, -.25, .755, .03, '#6f807b', cart);
  target('cart-note', 2.47, 1.17, 1.71, cart);

  const exit = group(3.73, 0, -3.32);
  for (const x of [-1.04, 1.04]) box(.216, 3.42, .25, x, 1.7, .02, ink, exit);
  box(2.23, .16, .27, 0, 3.4, .039, ink, exit);
  box(1.88, 3.3, .05, 0, 1.65, -.19, '#101a20', exit);
  const exitLeaf = new T.Group();
  exit.add(exitLeaf);
  box(1.87, 3.31, .155, 0, 1.655, .029, '#547a84', exitLeaf, true);
  box(1.62, 2.71, .036, 0, 1.57, .13, frame, exitLeaf);
  box(.64, .47, .048, 0, 2.38, .161, ink, exitLeaf);
  box(.5, .32, .021, 0, 2.38, .189, '#698891', exitLeaf);
  box(.31, .045, .09, -.57, 1.48, .183, metal, exitLeaf);
  cylinder(.044, .03, -.61, 1.315, .173, ink, exitLeaf).rotation.x = Math.PI / 2;
  for (let i = 0; i < 7; i++) box(.105, .04, .018, -.65 + i * .215, .352, .163, orange, exitLeaf).rotation.z = .48;
  target('exit', 3.71, 1.6, -3.07, exit);

  decal('CIRCUIT', .73, .16, -2.76, 2.81, -3.386);
  decal('VAULT', 1.24, .24, -1.3, 3.2, -3.385);
  decal('EMERGENCY EXIT', 1.66, .26, 3.73, 3.77, -3.385);
  decal('LAB 03', 1.31, .25, -3.99, 3.97, -3.385);

  const fill = new T.HemisphereLight('#c2dcf5', '#7c867c', 1.72);
  const ceiling = new T.DirectionalLight('#d1e9fa', 2.15);
  ceiling.position.set(-3, 6, 4);
  ceiling.castShadow = true;
  ceiling.shadow.mapSize.set(1024, 1024);
  Object.assign(ceiling.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, near: .1, far: 20 });
  ceiling.shadow.normalBias = .025;
  const side = new T.DirectionalLight('#8ac1cf', .46);
  side.position.set(4, 3, -1);
  const workLamp = new T.PointLight('#f3b574', 9, 3.7);
  workLamp.position.set(-1.61, 1.8, .37);
  scene.add(fill, ceiling, side, workLamp);

  let powered = false;
  let vaultOpen = false;
  return {
    targets,
    hitMeshes,
    smoothCamera: true,
    openExit: () => { exitLeaf.position.x = 1.27; },
    update: (flags) => {
      powered = flags.has('lab-power');
      vaultOpen = flags.has('vault-open');
      key.visible = vaultOpen && !flags.has('exit-key');
    },
    animate: (step, time, snap, idle) => {
      const angle = vaultOpen ? -1.53 : 0;
      hinge.rotation.y = snap ? angle : T.MathUtils.damp(hinge.rotation.y, angle, 5.4, step);
      off.emissiveIntensity = powered ? .61 + (idle ? Math.sin(time * 2.1) * .08 : 0) : .03;
      return (powered && idle) || Math.abs(hinge.rotation.y - angle) > .005;
    },
  };
};


