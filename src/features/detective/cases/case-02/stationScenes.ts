import * as T from 'three';
import { roomGeometry, type RoomBuilder } from '../../../../engine/scene/roomGeometry';
import { stationSuspects } from './stationSuspects';
import { makeSuspect } from '../../../../engine/scene/characters/suspectRig';

function station(scene: T.Scene, archive: boolean) {
  const geo = roomGeometry(scene);
  const { box, cylinder, group, mapped, plane, target } = geo;
  const frame = '#4d4e54';
  const ink = '#252736';
  const brass = '#b68b53';
  const paper = '#d4c59d';
  const wall = archive ? '#455d69' : '#664b57';
  const panel = archive ? '#384c59' : '#493543';
  const led = new T.MeshStandardMaterial({ color: '#8bc9ba', emissive: '#70d5b1', emissiveIntensity: .38 });
  const red = new T.MeshStandardMaterial({ color: '#cc6f57', emissive: '#e95337', emissiveIntensity: .66 });
  const fabric = mapped((ctx, w, h) => {
    ctx.fillStyle = archive ? '#44505a' : '#493843';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3700; i++) {
      ctx.fillStyle = i % 3 ? '#12132130' : '#e1d0c122';
      ctx.fillRect(i * 8089 % w, (i * i * 17 + i * 53) % h, 1 + i % 3, 1);
    }
    ctx.strokeStyle = archive ? '#69778180' : '#81676a94';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += w / 12) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += h / 8) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
  }, 768, 512);
  box(10.7, .14, 7.7, 0, -.09, .45, ink);
  plane(10.7, 7.7, 0, -.014, .45, fabric).rotation.x = -Math.PI / 2;
  box(10.7, 4.65, .22, 0, 2.32, -3.55, wall);
  box(.22, 4.65, 7.72, -5.42, 2.32, .23, panel);
  box(.22, 4.65, 4.41, 5.42, 2.32, -1.25, panel);
  for (const [length, x, z, yaw] of [[10.72, 0, -3.43, 0], [7.65, -5.29, .39, Math.PI / 2], [4.36, 5.29, -1.24, -Math.PI / 2]]) {
    const wallSet = group(x, 0, z);
    wallSet.rotation.y = yaw;
    box(length, .77, .045, 0, .44, 0, ink, wallSet);
    box(length, .038, .06, 0, .84, .026, brass, wallSet);
    box(length, .13, .084, 0, 4.54, .024, ink, wallSet);
    for (let x = -length / 2 + 1; x < length / 2 - .3; x += 1.21) {
      box(.033, 3.66, .035, x, 2.68, .03, archive ? '#657880' : '#765969', wallSet);
    }
  }

  function sign(text: string, x: number, y: number, width: number, height: number, z = -3.402, alert = false) {
    const material = mapped((ctx, w, h) => {
      ctx.fillStyle = alert ? '#613b3a' : '#292d3b';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#a78366';
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = alert ? '#ffb790' : '#d9c5a4';
      ctx.font = 'bold 31px Consolas';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(text, w / 2, h / 2 + 1, w - 22);
    }, 288, 63);
    plane(width, height, x, y, z, material);
  }

  function door(x: number, text: string) {
    const shape = group(x, 0, -3.3);
    box(1.75, 3.06, .27, 0, 1.53, 0, ink, shape);
    box(1.49, 2.87, .17, 0, 1.435, .132, archive ? '#526575' : '#75605f', shape, true);
    box(.63, .75, .032, 0, 1.99, .228, ink, shape);
    box(.53, .64, .027, 0, 1.99, .25, '#344652', shape);
    for (let i = 0; i < 4; i++) box(.48, .024, .018, 0, 1.73 + i * .145, .27, '#466373', shape).rotation.z = -.04;
    box(.29, .047, .058, -.49, 1.32, .246, brass, shape);
    box(.09, .075, .03, -.51, 1.155, .243, ink, shape);
    sign(text, x, 3.36, 1.49, .223);
    target('archive-door', x, 1.52, -3.026, shape);
  }

  const monitorTraces: { mesh: T.Mesh; scale: number }[] = [];
  function console(x: number, y: number, z: number, scale: number, label: string, id: string) {
    const screen = group(x, y, z);
    box(.93 * scale, .62 * scale, .22, 0, 0, 0, ink, screen, true);
    box(.8 * scale, .47 * scale, .022, 0, .027 * scale, .124, archive ? '#243d49' : '#293b43', screen);
    for (let row = 0; row < 4; row++) box((.43 - row % 3 * .076) * scale, .017 * scale, .018, -.085 * scale, (.17 - row * .087) * scale, .145, '#7c9d8f', screen);
    box(.058, .025, .019, .329 * scale, -.25 * scale, .157, led, screen);
    const trace = box(.23 * scale, .012, .014, .17 * scale, .14 * scale, .145, led, screen);
    monitorTraces.push({ mesh: trace, scale });
    if (label) sign(label, x, y + .45 * scale, .86 * scale, .155 * scale, z + .169);
    target(id, x, y, z + .2, screen);
  }

  const performers: ReturnType<typeof makeSuspect>[] = [];
  function suspect(id: string, x: number, z: number, yaw: number) {
    const person = stationSuspects.find((entry) => entry.id === id)!;
    const rig = makeSuspect(person.appearance);
    rig.root.position.set(x, 0, z);
    rig.root.rotation.y = yaw;
    scene.add(rig.root);
    performers.push(rig);
    target(id, x, 1.39, z + .19, rig.root);
  }

  const lamp = new T.DirectionalLight(archive ? '#c1dbf0' : '#ffe4bb', 1.9);
  lamp.position.set(-4.1, 6, 3.3);
  lamp.castShadow = true;
  Object.assign(lamp.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, near: .1, far: 20 });
  lamp.shadow.normalBias = .025;
  const pool = new T.PointLight(archive ? '#9ecadc' : '#f9af79', 21, 6.3);
  pool.position.set(-1.05, 3.72, -.4);
  const rim = new T.DirectionalLight(archive ? '#9ac0ed' : '#9ba5d3', .68);
  rim.position.set(3.8, 3, -2.3);
  scene.add(lamp, pool, rim, new T.HemisphereLight('#bfd0e3', '#88756e', 1.52));
  for (const x of [-2.79, .82, 3.3]) {
    box(1.29, .12, .31, x, 4.26, -.5, ink);
    box(1.13, .044, .18, x, 4.184, -.5, archive ? led : '#e0bc84');
    for (const offset of [-.45, .45]) box(.041, .29, .042, x + offset, 4.43, -.5, frame);
  }
  const animate = (_step: number, time: number, snap: boolean, idle: boolean) => {
    led.emissiveIntensity = .38 + (idle ? Math.sin(time * 1.65) * .09 : 0);
    red.emissiveIntensity = .66 + (idle ? Math.sin(time * 1.2) * .07 : 0);
    monitorTraces.forEach(({ mesh, scale }, index) => {
      mesh.position.y = scale * (.06 + (idle ? Math.sin(time * 1.2 + index) * .1 : 0));
    });
    performers.forEach((rig, index) => rig.pose(time + index * 1.4, 'idle', snap || !idle));
    return idle && !snap;
  };
  return { ...geo, frame, ink, brass, paper, led, red, sign, door, console, suspect, animate };
}

export const makeBroadcastStudio: RoomBuilder = (scene) => {
  const s = station(scene, false);
  const { box, cylinder, group, target, ink, brass, frame, paper } = s;
  for (let n = 0; n < 4; n++) {
    const x = -4.65 + n * .54;
    box(.47, 1.53, .06, x, 1.69, -3.376, n % 2 ? '#553e4b' : '#604752');
    for (let i = 0; i < 7; i++) box(.39, .043, .011, x, 1.1 + i * .179, -3.34, '#3c3443');
  }
  const schedule = group(-3.54, 3.22, -3.36);
  box(1.4, .82, .076, 0, 0, 0, ink, schedule);
  box(1.27, .68, .035, 0, 0, .047, '#a7a293', schedule);
  for (let row = 0; row < 5; row++) box(.73 - row % 2 * .19, .018, .011, -.12, .19 - row * .112, .072, '#6b6974', schedule);
  box(.27, .3, .018, .376, -.065, .08, paper, schedule).rotation.z = -.13;
  target('schedule', -3.58, 3.25, -3.18, schedule);

  s.sign('ON AIR', -.12, 4.015, 1.06, .27, -3.39, true);
  box(.64, .04, .07, -.12, 3.815, -3.35, s.red);
  s.console(-1.32, 2.82, -3.3, 1.18, 'PLAYBACK', 'playback');
  s.console(1.52, 2.94, -3.3, 1.12, 'STUDIO CCTV', 'studio-cctv');

  const desk = group(-.57, 0, -.49);
  box(3.02, .14, 1.23, 0, 1.068, 0, '#886d5e', desk, true);
  box(2.76, .085, 1.11, 0, .956, 0, ink, desk);
  for (const x of [-1.31, 1.31]) for (const z of [-.44, .44]) box(.12, .93, .11, x, .475, z, frame, desk, true);
  box(1.85, .113, .76, .09, 1.189, .084, '#383943', desk);
  for (let i = 0; i < 12; i++) {
    const x = -.68 + i * .137;
    box(.018, .008, .26, x, 1.25, .201, ink, desk);
    box(.058, .022, .037, x, 1.266, .094 + i % 4 * .058, i % 3 ? '#a8a48e' : brass, desk);
    cylinder(.031, .024, x, 1.266, -.15, i % 4 ? '#686771' : s.red, desk);
  }
  for (const x of [-1.16, 1.19]) {
    cylinder(.112, .026, x, 1.161, -.26, ink, desk);
    box(.042, .54, .043, x, 1.435, -.27, frame, desk).rotation.z = x > 0 ? -.22 : .22;
    cylinder(.061, .19, x + (x > 0 ? .115 : -.115), 1.73, -.27, ink, desk).rotation.x = Math.PI / 2;
  }

  const lobby = group(1.27, 0, 1.53);
  box(1.24, .09, .72, 0, .89, 0, '#806757', lobby, true);
  box(1.119, .77, .64, 0, .442, -.02, ink, lobby, true);
  box(.53, .038, .33, .07, .958, .086, paper, lobby).rotation.y = -.15;
  box(.24, .1, .22, -.32, .99, -.114, frame, lobby);
  target('departure', 1.32, .93, 1.73, lobby);
  s.suspect('min', -3.6, .47, .18);
  s.suspect('aye', 2.29, -.4, -.18);
  s.door(4.08, 'ARCHIVE');
  return { targets: s.targets, hitMeshes: s.hitMeshes, smoothCamera: true, openExit: () => {}, animate: s.animate };
};

export const makeArchiveRoom: RoomBuilder = (scene) => {
  const s = station(scene, true);
  const { box, group, target, ink, brass, frame, paper } = s;
  s.door(-4.11, 'STUDIO');
  const rack = group(3.45, 0, -2.88);
  for (const x of [-.88, .88]) for (const z of [-.33, .33]) box(.065, 3.3, .065, x, 1.65, z, frame, rack, true);
  for (let row = 0; row < 5; row++) {
    const y = .27 + row * .69;
    box(1.84, .062, .75, 0, y, 0, '#647883', rack, true);
    if (row === 4) continue;
    for (let col = 0; col < 3; col++) {
      const x = -.59 + col * .58;
      box(.51, .34, .57, x, y + .201, .03, ['#796c5c', '#678396', '#998367'][(row + col) % 3], rack);
      box(.14, .064, .014, x, y + .21, .322, paper, rack);
    }
  }
  s.sign('RECORDINGS', .27, 3.84, 1.64, .28);
  s.console(-2.09, 2.84, -3.27, 1.14, 'SENSOR', 'sensor');
  s.console(-2.94, 1.54, -3.24, .87, 'ACCESS', 'access');

  const cabinet = group(.18, 0, -2.85);
  box(1.81, 2.79, .77, 0, 1.415, 0, '#466171', cabinet, true);
  box(1.62, .75, .06, 0, 1.75, .413, '#263d48', cabinet);
  box(1.49, .53, .039, 0, 1.775, .452, '#172933', cabinet);
  for (const y of [.47, .94, 2.47]) {
    box(1.59, .39, .052, 0, y, .416, '#5d7480', cabinet);
    box(.31, .035, .051, 0, y, .465, brass, cabinet);
  }
  box(.25, .018, .32, .52, .022, .668, '#99978b', cabinet).rotation.y = -.32;
  box(.177, .021, .248, .52, .04, .668, '#d7c5a2', cabinet).rotation.y = -.32;
  box(.092, .025, .022, .464, .056, .557, '#777b82', cabinet).rotation.y = -.32;
  box(.079, .008, .128, .548, .046, .65, '#678b8e', cabinet).rotation.y = -.32;
  target('card', .2, 1.73, -2.35, cabinet);

  const photos = group(1.61, 2.89, -3.34);
  box(1.12, .78, .1, 0, 0, 0, ink, photos);
  box(1.04, .69, .029, 0, 0, .062, '#887f76', photos);
  for (const x of [-.23, .23]) {
    const photo = box(.36, .42, .021, x, -.027, .084, paper, photos);
    photo.rotation.z = x * .38;
    box(.292, .29, .012, x, -.014, .101, '#597583', photos).rotation.z = x * .38;
  }
  target('photo', 1.62, 2.91, -3.14, photos);

  const cart = group(1.18, 0, 1.51);
  for (const x of [-.46, .46]) for (const z of [-.28, .28]) box(.061, .86, .06, x, .49, z, frame, cart);
  box(.98, .071, .65, 0, .88, 0, '#73858b', cart, true);
  box(.98, .06, .65, 0, .29, 0, frame, cart);
  box(.3, .05, .41, -.21, .956, -.08, '#4d5464', cart);
  box(.47, .029, .34, .14, .943, .095, paper, cart).rotation.y = .11;
  for (let row = 0; row < 5; row++) box(.31 - row % 3 * .04, .007, .009, .116, .961, .005 + row * .04, '#78765f', cart);
  target('transcript', 1.21, .99, 1.7, cart);
  s.suspect('thura', -2.38, .715, .16);
  s.suspect('su', 3.38, .52, -.32);
  return { targets: s.targets, hitMeshes: s.hitMeshes, smoothCamera: true, openExit: () => {}, animate: s.animate };
};
