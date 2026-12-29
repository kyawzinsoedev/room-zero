import { useEffect, useRef } from 'react';
import * as T from 'three';
import type { Quality } from '../../../storage/settings';
import { createRoomRenderer, disposeRoom, renderProfiles } from '../rendering';
import { buildCorridor } from './corridor';

export const MENU_ENTRY_MS = 680;

export function MenuScene({ quality, launching }: { quality: Quality; launching: boolean }) {
  const mount = useRef<HTMLDivElement>(null);
  const start = useRef<() => void>(() => {});

  useEffect(() => {
    const host = mount.current!;
    const scene = new T.Scene();
    let renderer: T.WebGLRenderer;
    try {
      renderer = createRoomRenderer(quality);
    } catch {
      return;
    }
    const { door, threshold, drift } = buildCorridor(scene, quality);
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.className = 'menu-canvas';
    renderer.domElement.dataset.scene = 'corridor';
    renderer.shadowMap.needsUpdate = quality !== 'low';
    scene.traverse((child) => {
      if (child instanceof T.DirectionalLight && child.castShadow) {
        child.shadow.mapSize.setScalar(renderProfiles[quality].shadow);
      }
    });
    host.appendChild(renderer.domElement);

    const camera = new T.PerspectiveCamera(32, 1, .1, 45);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const pointer = new T.Vector2();
    let width = 0, height = 0, frame = 0;
    let last = -Infinity;
    let enteredAt: number | undefined;
    const origin = performance.now();
    const interval = 1000 / Math.min(renderProfiles[quality].fps, 36);

    function draw(time: number) {
      frame = 0;
      if (document.hidden || !width || !height) return;
      if (!motion.matches && time - last < interval - 2) {
        schedule();
        return;
      }
      last = time;
      const landscape = innerHeight <= 510 && innerWidth >= 480;
      const artOnly = innerWidth <= 770 && !landscape;
      const seconds = motion.matches ? 0 : (time - origin) / 1000;
      const travel = enteredAt === undefined || motion.matches ? 0 : T.MathUtils.clamp((time - enteredAt) / MENU_ENTRY_MS, 0, 1);
      const ease = travel * travel * (3 - 2 * travel);
      door.rotation.y = -ease * 1.23;
      threshold.intensity = 10 + ease * 38;
      if (drift) {
        drift.position.y = Math.sin(seconds * .37) * .22;
        drift.position.x = Math.sin(seconds * .22) * .25;
      }
      const sway = Math.sin(seconds * .31);
      camera.fov = artOnly ? 27 : 34;
      camera.aspect = width / height;
      const shift = artOnly ? 0 : landscape ? .48 : .43;
      camera.filmOffset = -shift * camera.getFilmWidth() * Math.tan(T.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
      camera.position.set(.34 + sway * .13 + pointer.x * .12, 2.46 + pointer.y * .07, (artOnly ? 5.6 : 8.3) - 1.6 * ease);
      camera.lookAt(.07, artOnly ? 2.25 : 2.79, -9.35);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      if (!motion.matches) schedule();
    }

    function schedule() {
      if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
    }
    function resize() {
      width = host.clientWidth;
      height = host.clientHeight;
      if (width && height) renderer.setSize(width, height, false);
      last = -Infinity;
      schedule();
    }
    function visibility() {
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else schedule();
    }
    function move(event: PointerEvent) {
      if (event.pointerType !== 'mouse' || motion.matches) return;
      pointer.set(event.clientX / innerWidth * 2 - 1, 1 - event.clientY / innerHeight * 2);
    }

    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();
    start.current = () => {
      enteredAt = performance.now();
      schedule();
    };
    motion.addEventListener('change', schedule);
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      start.current = () => {};
      observer.disconnect();
      cancelAnimationFrame(frame);
      motion.removeEventListener('change', schedule);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pointermove', move);
      disposeRoom(scene, renderer);
    };
  }, [quality]);

  useEffect(() => {
    if (launching) start.current();
  }, [launching, quality]);

  return <div className="menu-scene corridor-scene" ref={mount} aria-hidden="true" />;
}
