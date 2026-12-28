import { useEffect, useRef } from 'react';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRoomRenderer, disposeRoom, renderProfiles } from './rendering';
import { makeStudy } from './studyScene';
import { makeMuseum } from './detective/museumScene';
import type { Quality } from './save';
import type { RoomBuilder } from './roomGeometry';

function batchRoom(scene: T.Scene) {
  const groups = new Map<string, T.Mesh[]>();
  const replaced = new Set<T.BufferGeometry>();
  scene.updateMatrixWorld(true);
  scene.traverse((object) => {
    if (!(object instanceof T.Mesh) || Array.isArray(object.material)) return;
    const key = [object.material.uuid, object.castShadow, object.receiveShadow, Boolean(object.geometry.index)].join(':');
    const meshes = groups.get(key) ?? [];
    meshes.push(object);
    groups.set(key, meshes);
  });
  for (const meshes of groups.values()) {
    if (meshes.length < 2) continue;
    const copies = meshes.map((mesh) => mesh.geometry.clone().applyMatrix4(mesh.matrixWorld));
    const geometry = mergeGeometries(copies);
    copies.forEach((copy) => copy.dispose());
    if (!geometry) continue;
    const batch = new T.Mesh(geometry, meshes[0].material);
    batch.castShadow = meshes[0].castShadow;
    batch.receiveShadow = meshes[0].receiveShadow;
    scene.add(batch);
    for (const mesh of meshes) {
      replaced.add(mesh.geometry);
      mesh.removeFromParent();
    }
  }
  scene.traverse((object) => {
    if (object instanceof T.Mesh) replaced.delete(object.geometry);
  });
  replaced.forEach((geometry) => geometry.dispose());
}

export function MenuRoom({ quality, preview, buildRoom }: { quality: Quality; preview?: 'study' | 'museum'; buildRoom?: RoomBuilder }) {
  const mount = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = mount.current!;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const mobile = matchMedia('(pointer: coarse)').matches;
    const profile = renderProfiles[quality];
    const scene = new T.Scene();
    scene.background = new T.Color('#14171c');
    scene.fog = new T.FogExp2('#292326', .027);
    const museum = preview === 'museum';
    if (buildRoom) buildRoom(scene);
    else if (museum) makeMuseum(scene);
    else makeStudy(scene);
    batchRoom(scene);

    let renderer: T.WebGLRenderer;
    try { renderer = createRoomRenderer(quality, scene); }
    catch { return; }
    renderer.toneMappingExposure = museum ? .98 : .91;
    renderer.domElement.className = 'menu-canvas';
    if (preview) renderer.domElement.dataset.preview = preview;
    host.appendChild(renderer.domElement);

    const windowLight = new T.DirectionalLight('#9ba9c4', .34);
    windowLight.position.set(-5, 3, 1);
    const lampGlow = new T.PointLight('#ffb46b', 10, 4.6);
    lampGlow.position.set(-1.98, 1.88, -1.58);
    if (!museum) scene.add(windowLight, lampGlow);

    const dustCount = Math.round(profile.dust * (preview ? .3 : mobile ? .62 : 1));
    const positions = new Float32Array(dustCount * 3);
    const dustGeometry = new T.BufferGeometry();
    dustGeometry.setAttribute('position', new T.BufferAttribute(positions, 3));
    const dustCanvas = document.createElement('canvas');
    dustCanvas.width = dustCanvas.height = 32;
    const ctx = dustCanvas.getContext('2d')!;
    const glow = ctx.createRadialGradient(16, 16, 0, 16, 16, 15);
    glow.addColorStop(0, '#fff0c9f0');
    glow.addColorStop(.28, '#ffe3b08c');
    glow.addColorStop(1, '#ffcf8700');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 32, 32);
    const dustMap = new T.CanvasTexture(dustCanvas);
    const dust = new T.Points(dustGeometry, new T.PointsMaterial({
      map: dustMap, size: .072, depthWrite: false, transparent: true, opacity: .47, blending: T.AdditiveBlending,
    }));
    dust.frustumCulled = false;
    scene.add(dust);

    const camera = new T.PerspectiveCamera(34, 1, .1, 38);
    const target = new T.Vector3();
    const pointer = new T.Vector2();
    const parallax = new T.Vector2();
    let frame = 0;
    let renderedAt = -Infinity;
    let origin = performance.now();
    let width = 0;
    let height = 0;
    let onscreen = !preview;

    function render(timestamp: number) {
      frame = 0;
      if (!width || !height || document.hidden || !onscreen) return;
      const fps = preview ? Math.min(mobile ? 15 : 22, profile.fps) : mobile ? Math.min(24, profile.fps) : profile.fps;
      if (timestamp - renderedAt >= 1000 / fps - 2 || motion.matches) {
        renderedAt = timestamp;
        const elapsed = motion.matches ? 0 : (timestamp - origin) / 1000;
        const portrait = width / height < 1;
        if (motion.matches) parallax.set(0, 0);
        else parallax.lerp(pointer, .055);
        camera.fov = preview ? 43 : portrait ? 51 : 37;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        const drift = Math.sin(elapsed * .19) * .34;
        camera.position.set(
          (museum ? -1.35 : 2.0) + (museum ? -drift : drift) + parallax.x * .22,
          (museum ? 3.03 : portrait ? 3.55 : 3.4) + Math.sin(elapsed * .12) * .18 + parallax.y * .15,
          (preview ? 8.65 : portrait ? 9.3 : 9.7) + (Math.cos(elapsed * .16) - 1) * .28,
        );
        target.set(preview ? (museum ? .22 : -.24) : portrait ? -.18 : -2.62, preview ? 1.63 : portrait ? 1.14 : 1.71, -.9);
        camera.lookAt(target);
        for (let index = 0; index < dustCount; index++) {
          const offset = index * 3;
          const phase = index * 1.618;
          positions[offset] = -3.9 + (index * .619 % 1) * 8.5 + Math.sin(elapsed * .21 + phase) * .18;
          positions[offset + 1] = .65 + (index * .367 % 1) * 3.6 + Math.cos(elapsed * .29 + phase) * .16;
          positions[offset + 2] = -2.7 + (index * .513 % 1) * 6.1 + Math.sin(elapsed * .13 + phase) * .24;
        }
        dustGeometry.attributes.position.needsUpdate = true;
        renderer.render(scene, camera);
      }
      if (!motion.matches) schedule();
    }

    function schedule() {
      if (!frame && !document.hidden && onscreen) frame = requestAnimationFrame(render);
    }
    function resize() {
      width = host.clientWidth;
      height = host.clientHeight;
      if (width && height) renderer.setSize(width, height, false);
      renderedAt = -Infinity;
      schedule();
    }
    function visibility() {
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else schedule();
    }
    function motionChanged() {
      origin = performance.now();
      schedule();
    }
    function move(event: PointerEvent) {
      if (event.pointerType !== 'mouse') return;
      pointer.set(event.clientX / window.innerWidth * 2 - 1, 1 - event.clientY / window.innerHeight * 2);
    }

    const intersection = preview ? new IntersectionObserver(([entry]) => {
      onscreen = entry.isIntersecting;
      if (onscreen) schedule();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    }) : undefined;
    intersection?.observe(host);
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();
    if (!mobile) window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('visibilitychange', visibility);
    motion.addEventListener('change', motionChanged);
    return () => {
      observer.disconnect();
      intersection?.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', move);
      document.removeEventListener('visibilitychange', visibility);
      motion.removeEventListener('change', motionChanged);
      disposeRoom(scene, renderer);
    };
  }, [quality, preview, buildRoom]);

  return <div className="menu-scene" ref={mount} aria-hidden="true" />;
}



