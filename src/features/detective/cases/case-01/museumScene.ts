import * as T from 'three';
import { roomGeometry, type RoomBuilder } from '../../../../engine/scene/roomGeometry';

export const makeMuseum: RoomBuilder = (scene) => {
  const { box, cylinder, plane, mapped, group, target, targets, hitMeshes } = roomGeometry(scene);
  const stone = '#354151';
  const marble = '#596374';
  const night = '#202a39';
  const bronze = '#be9251';
  const paper = '#d8c998';
  const accent = '#553447';
  const led = new T.MeshStandardMaterial({ color: '#7fbcb7', emissive: '#479e99', emissiveIntensity: .58 });
  const warm = new T.MeshStandardMaterial({ color: '#edd1a1', emissive: '#e2a358', emissiveIntensity: .8 });
  const glass = new T.MeshStandardMaterial({
    color: '#b4d3de', roughness: .22, transparent: true, opacity: .14, depthWrite: false,
  });

  const terrazzo = mapped((ctx, w, h) => {
    ctx.fillStyle = '#283241';
    ctx.fillRect(0, 0, w, h);
    const shades = ['#394857', '#3c4853', '#414d57', '#354250'];
    for (let r = 0; r < 8; r++) for (let c = 0; c < 12; c++) {
      ctx.fillStyle = shades[(r * 7 + c * 11 + r * c) % shades.length];
      ctx.fillRect(w * c / 12 + 1, h * r / 8 + 1, w / 12 - 2, h / 8 - 2);
    }
    for (let i = 0; i < 3000; i++) {
      ctx.fillStyle = i % 3 ? '#b8c7d017' : '#151f292c';
      ctx.fillRect(i * 7219 % w, (i * i * 41 + 47 * i) % h, i % 3 + 1, 1);
    }
    ctx.strokeStyle = '#b58f5a88';
    ctx.lineWidth = 2;
    ctx.strokeRect(w * .18, h * .108, w * .64, h * .75);
  }, 768, 512);
  box(10.7, .13, 7.7, 0, -.09, .45, night);
  plane(10.7, 7.7, 0, -.014, .45, terrazzo).rotation.x = -Math.PI / 2;
  box(10.7, 4.67, .2, 0, 2.335, -3.55, stone);
  box(.22, 4.67, 7.7, -5.42, 2.335, .23, '#293b4e');
  box(.22, 4.67, 4.4, 5.42, 2.335, -1.26, '#29394b');

  for (const [width, x, z, yaw] of [[10.75, 0, -3.43, 0], [7.7, -5.29, .4, Math.PI / 2], [4.35, 5.29, -1.24, -Math.PI / 2]]) {
    const wall = group(x, 0, z);
    wall.rotation.y = yaw;
    box(width, .76, .032, 0, .43, 0, night, wall);
    box(width, .055, .057, 0, .83, .022, bronze, wall);
    box(width, .13, .062, 0, .11, .027, night, wall);
    box(width, .15, .068, 0, 4.56, .034, night, wall);
    for (let column = -width / 2 + 1.13; column < width / 2 - .3; column += 1.76) {
      box(.091, 3.69, .055, column, 2.68, .032, '#445466', wall);
      box(.012, 3.68, .015, column + .06, 2.68, .052, '#786c64', wall);
    }
  }

  function sign(text: string, subtitle: string, w: number, h: number, x: number, y: number, z: number) {
    const material = mapped((ctx, width, height) => {
      ctx.fillStyle = '#232b38';
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = '#b58e60';
      ctx.lineWidth = 2;
      ctx.strokeRect(8, 8, width - 16, height - 16);
      ctx.fillStyle = '#e1c89e';
      ctx.font = 'bold 30px Georgia';
      ctx.textAlign = 'center';
      ctx.fillText(text, width / 2, height * (subtitle ? .49 : .61), width - 26);
      if (subtitle) {
        ctx.font = '14px Consolas';
        ctx.fillText(subtitle, width / 2, height * .76, width - 26);
      }
    }, 448, 100);
    plane(w, h, x, y, z, material);
  }

  const frameArtwork = (x: number, y: number, seed: number) => {
    box(1.2, 1.56, .09, x, y, -3.355, bronze);
    box(1.07, 1.43, .07, x, y, -3.29, night);
    const picture = mapped((ctx, w, h) => {
      ctx.fillStyle = seed ? '#48596a' : '#543d53';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#c89964';
      ctx.beginPath();
      ctx.arc(w * .55, h * .32, w * .21, 0, 2 * Math.PI);
      ctx.fill();
      for (let layer = 0; layer < 3; layer++) {
        ctx.fillStyle = ['#546470', '#36465a', '#292e41'][layer];
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let point = 0; point < 13; point++) {
          ctx.lineTo(w * point / 12, h * (.47 + layer * .14 + Math.sin(point * .91 + seed + layer) * .062));
        }
        ctx.lineTo(w, h);
        ctx.fill();
      }
    }, 192, 256);
    plane(.95, 1.31, x, y, -3.25, picture);
    box(.48, .09, .08, x, y - .91, -3.365, paper);
  };
  frameArtwork(-2.76, 2.91, 0);
  frameArtwork(2.52, 2.96, 2);
  sign('THE ASTER DIAMOND', 'SPECIAL EXHIBITION', 2.84, .55, -.07, 3.77, -3.42);

  const display = group(0, 0, -.41);
  box(2.05, .16, 1.55, 0, .105, 0, night, display, true);
  box(1.86, 1.02, 1.38, 0, .68, 0, marble, display, true);
  box(1.92, .075, 1.43, 0, 1.22, 0, bronze, display);
  box(1.82, .088, 1.34, 0, 1.29, 0, night, display);
  box(.68, .11, .54, 0, 1.39, 0, accent, display);
  box(.27, .015, .22, 0, 1.452, 0, '#242633', display);
  for (const x of [-.88, .88]) {
    box(.022, .87, 1.25, x, 1.764, 0, glass, display);
    for (const z of [-.625, .625]) box(.037, .91, .037, x, 1.77, z, '#aeb8a9', display);
  }
  for (const z of [-.625, .625]) {
    box(1.74, .87, .022, 0, 1.764, z, glass, display);
    box(1.80, .026, .037, 0, 2.22, z, '#aeb8a9', display);
  }
  box(1.77, .022, 1.25, 0, 2.22, 0, glass, display);
  box(.66, .15, .034, 0, .86, .71, bronze, display);
  target('display', 0, 1.35, .34, display);

  for (const x of [-1.57, 1.57]) for (const z of [-1.38, .61]) {
    cylinder(.117, .05, x, .061, z, night);
    cylinder(.032, .79, x, .451, z, bronze);
    cylinder(.069, .068, x, .865, z, bronze);
  }
  for (const x of [-1.57, 1.57]) box(.04, .038, 1.99, x, .74, -.385, accent);

  const clock = group(-.11, 2.83, -3.33);
  box(1.21, .49, .16, 0, 0, 0, night, clock, true);
  box(1.09, .371, .043, 0, 0, .099, '#112e37', clock);
  const clockFace = mapped((ctx, w, h) => {
    ctx.fillStyle = '#112e37';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#b4e7d9';
    ctx.font = 'bold 53px Consolas';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('21:16', w / 2, h / 2);
  }, 288, 94);
  box(1.06, .34, .021, 0, 0, .131, clockFace, clock);
  target('clock', -.11, 2.84, -3.09, clock);

  function terminal(x: number, z: number, id: string, tint: string) {
    const stand = group(x, 0, z);
    box(.91, .105, .77, 0, .134, 0, night, stand);
    box(.56, .96, .54, 0, .64, 0, stone, stand, true);
    box(.86, .59, .19, 0, 1.42, 0, night, stand);
    box(.73, .431, .025, 0, 1.45, .109, tint, stand);
    for (let row = 0; row < 4; row++) box(.48 - row % 2 * .17, .022, .014, -.058, 1.33 + row * .07, .13, '#80b4ad', stand);
    box(.097, .022, .016, .26, 1.193, .136, led, stand);
    target(id, x, 1.50, z + .17, stand);
  }
  terminal(-3.68, -1.75, 'calibration', '#1d4647');
  terminal(3.32, -1.87, 'access', '#223c50');

  const desk = group(-2.32, 0, 1.28);
  box(1.81, .12, .92, 0, 1.04, 0, '#80665a', desk, true);
  box(1.59, .87, .73, 0, .555, 0, '#354657', desk, true);
  box(1.43, .57, .026, 0, .552, .386, '#273747', desk);
  box(.67, .027, .41, -.11, 1.118, .137, night, desk).rotation.y = .13;
  box(.54, .02, .3, -.12, 1.146, .13, paper, desk).rotation.y = .13;
  for (let i = 0; i < 5; i++) box(.31 - i % 2 * .05, .004, .01, -.14, 1.158, .04 + i * .038, '#78765f', desk);
  box(.31, .086, .29, .51, 1.119, -.24, night, desk);
  target('roster', -2.33, 1.17, 1.54, desk);

  const bench = group(2.74, 0, 1.4);
  box(1.61, .138, .59, 0, .51, 0, accent, bench, true);
  for (const x of [-.62, .62]) box(.09, .48, .47, x, .24, 0, bronze, bench);
  box(1.58, .053, .61, 0, .43, 0, night, bench);
  box(1.77, .13, .31, 0, 4.33, -.44, night);
  for (const x of [-.62, .62]) box(.058, .31, .054, x, 4.49, -.44, bronze);
  for (const x of [-.55, 0, .55]) cylinder(.107, .042, x, 4.245, -.44, warm);
  for (const x of [-4.29, 4.26]) {
    box(.11, .38, .13, x, 3.09, -3.33, bronze);
    box(.081, .25, .046, x, 3.09, -3.25, warm);
  }

  const ceiling = new T.DirectionalLight('#c7d8ff', 1.64);
  ceiling.position.set(-4, 6.8, 4);
  ceiling.castShadow = true;
  Object.assign(ceiling.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, near: .1, far: 20 });
  ceiling.shadow.normalBias = .022;
  const exhibit = new T.PointLight('#fed2a2', 23, 6.2);
  exhibit.position.set(0, 3.47, -.34);
  const rim = new T.PointLight('#84b7ee', 16, 6.1);
  rim.position.set(3.6, 3.4, -2.5);
  scene.add(new T.HemisphereLight('#aebfe8', '#8b7d70', 1.51), ceiling, exhibit, rim);

  return {
    targets, hitMeshes, smoothCamera: true, openExit: () => {},
    animate: (_step, time, snap, idle) => {
      led.emissiveIntensity = .58 + (idle ? Math.sin(time * 1.9) * .12 : 0);
      return idle && !snap;
    },
  };
};
