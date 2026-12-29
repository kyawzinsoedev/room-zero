import { useEffect, useRef } from 'react';
import * as T from 'three';
import { createRoomRenderer, disposeRoom } from '../../../engine/scene/rendering';
import type { Quality } from '../../../storage/settings';
import type { Appearance } from '../../../engine/scene/characters/appearance';
import { makeSuspect, type Performance } from '../../../engine/scene/characters/suspectRig';

export function SuspectPortrait({ appearance, phase, quality }: { appearance: Appearance; phase: Performance; quality: Quality }) {
  const host = useRef<HTMLDivElement>(null);
  const current = useRef(phase);
  const refresh = useRef<() => void>(() => {});
  current.current = phase;
  useEffect(() => { refresh.current(); }, [phase]);
  useEffect(() => {
    const mount = host.current!;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const scene = new T.Scene();
    scene.background = new T.Color('#24303c');
    const rig = makeSuspect(appearance);
    scene.add(rig.root, new T.HemisphereLight('#dbe8f0', '#8e6c59', 2.28));
    const lamp = new T.DirectionalLight('#ffe4bc', 2.5);
    lamp.position.set(-3, 4, 3);
    const fill = new T.DirectionalLight('#83bade', 1.35);
    fill.position.set(1, 2, -1.8);
    scene.add(lamp, fill);
    let renderer: T.WebGLRenderer;
    try { renderer = createRoomRenderer(quality, scene); }
    catch { return; }
    renderer.shadowMap.enabled = false;
    renderer.setPixelRatio(Math.min(renderer.getPixelRatio(), 1));
    renderer.domElement.className = 'suspect-canvas';
    mount.appendChild(renderer.domElement);
    const camera = new T.PerspectiveCamera(30, 1, .05, 10);
    camera.position.set(.23, 1.55, 1.89);
    camera.lookAt(0, 1.45, 0);
    let frame = 0;
    let last = -Infinity;
    const schedule = () => {
      if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
    };
    function draw(timestamp: number) {
      frame = 0;
      if (document.hidden) return;
      if (timestamp - last >= 39 || motion.matches) {
        last = timestamp;
        rig.pose(timestamp / 1000, current.current, motion.matches);
        renderer.render(scene, camera);
      }
      if (!motion.matches) schedule();
    }
    const size = () => {
      if (!mount.clientWidth || !mount.clientHeight) return;
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight, false);
      refresh.current();
    };
    refresh.current = () => { last = -Infinity; schedule(); };
    const observer = new ResizeObserver(size);
    observer.observe(mount);
    motion.addEventListener('change', schedule);
    document.addEventListener('visibilitychange', schedule);
    size();
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', schedule);
      document.removeEventListener('visibilitychange', schedule);
      cancelAnimationFrame(frame);
      refresh.current = () => {};
      disposeRoom(scene, renderer);
    };
  }, [appearance, quality]);
  return <div className="suspect-portrait" ref={host} aria-hidden="true" />;
}
