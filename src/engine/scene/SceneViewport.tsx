import { useEffect, useRef, useState } from 'react';
import { Crosshair, Hand, Mouse, RotateCcw, TriangleAlert } from 'lucide-react';
import * as T from 'three';
import { InteractionPrompt } from '../../shared/ui/InteractionPrompt';
import { easeOrbit, enterOrbit, positionOrbit, roomOrbit } from '../camera/orbit';
import type { SceneObject } from '../interaction/SceneObject';
import type { RoomBuilder, RoomPositions } from './roomGeometry';
import { createRoomRenderer, disposeRoom } from './rendering';
import { useText } from '../../i18n/index';
import type { Quality } from '../../storage/settings';

type Props = {
  objects: SceneObject[];
  flags: ReadonlySet<string>;
  roomName: string;
  onInspect: (id: string) => void;
  buildRoom: RoomBuilder;
  quality: Quality;
  sensitivity: number;
  activeAnimation: boolean;
  entrance?: 'left' | 'right';
  positions?: RoomPositions;
  markers: boolean;
};

export function SceneViewport({ objects, onInspect, buildRoom, flags, roomName, quality, sensitivity, activeAnimation, entrance, positions, markers: showMarkers }: Props) {
  const t = useText();
  const sensitivityRef = useRef(sensitivity);
  const animationRef = useRef(activeAnimation);
  animationRef.current = activeAnimation;
  const redraw = useRef<() => void>(() => {});
  sensitivityRef.current = sensitivity;
  const cameraLabel = t('3D room camera. Use arrow keys to look around and plus or minus to zoom.');
  const viewport = useRef<HTMLDivElement>(null);
  const markers = useRef(new Map<string, HTMLButtonElement>());
  const reset = useRef<() => void>(() => {});
  const inspect = useRef(onInspect);
  const updatePositions = useRef<(positions: RoomPositions) => void>(() => {});
  const updateRoom = useRef<(flags: ReadonlySet<string>) => void>(() => {});
  inspect.current = onInspect;
  const [fallback, setFallback] = useState(false);
  const [pointed, setPointed] = useState<string>();
  const [focused, setFocused] = useState<string>();
  const prompt = objects.find(({ id }) => id === (focused ?? pointed));

  useEffect(() => {
    const container = viewport.current!;
    const scene = new T.Scene();
    scene.background = new T.Color('#1e2029');
    const { targets, hitMeshes, openExit, update, smoothCamera, animate, rotations, release } = buildRoom(scene, quality);
    let renderer: T.WebGLRenderer;
    try {
      renderer = createRoomRenderer(quality, scene);
      setFallback(false);
    } catch {
      release?.();
      disposeRoom(scene);
      setFallback(true);
      return;
    }
    const canvas = renderer.domElement;
    canvas.className = 'room-canvas';
    canvas.tabIndex = 0;
    container.prepend(canvas);
    if (entrance) canvas.focus({ preventScroll: true });

    const camera = new T.PerspectiveCamera(35, 1, .1, 45);
    updateRoom.current = (roomFlags) => {
      update?.(roomFlags);
      if (roomFlags.has('escape')) openExit();
      else if (!update) return;
      renderer.shadowMap.needsUpdate = true;
      schedule();
    };

    updatePositions.current = (values) => {
      rotations?.(values);
      schedule();
    };

    const ray = new T.Raycaster();
    const pointer = new T.Vector2();
    const projected = new T.Vector3();
    const center = new T.Vector3(-.08, 1.76, -.76);
    let view = { ...roomOrbit };
    const currentView = enterOrbit(entrance);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let lastDraw = -Infinity;
    let drag: { id: number; x: number; y: number; moved: boolean } | undefined;
    let frame = 0;
    const point = new T.Vector3();
    const clamp = T.MathUtils.clamp;

    function draw(timestamp: number) {
      frame = 0;
      if (document.hidden) return;
      const snap = motion.matches || !animationRef.current;
      const idle = Boolean(animate && !snap && quality !== 'low');
      if (idle && timestamp - lastDraw < 34) {
        schedule();
        return;
      }
      const step = Math.min((timestamp - lastDraw) / 1000, .05);
      lastDraw = timestamp;
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.tan(T.MathUtils.degToRad(33 / 2)) * Math.max(1, 1.42 / camera.aspect)));
      camera.updateProjectionMatrix();
      let moving = false;
      if (smoothCamera && !snap) moving = easeOrbit(currentView, view, step);
      else Object.assign(currentView, view);
      positionOrbit(currentView, point);
      camera.position.copy(center).add(point);
      camera.lookAt(center);
      const sceneMoving = animate?.(step, timestamp / 1000, snap, idle);
      renderer.render(scene, camera);
      if (moving || sceneMoving) schedule();
      for (const target of targets) {
        const label = markers.current.get(target.id);
        if (!label) continue;
        projected.copy(target.position).project(camera);
        const x = (projected.x + 1) * width / 2;
        const y = (1 - projected.y) * height / 2;
        label.style.visibility = x < 16 || x > width - 16 || y < 16 || y > height - 16 ? 'hidden' : 'visible';
        label.style.left = x + 'px';
        label.style.top = y + 'px';
      }
    }

    function schedule() {
      if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
    }
    const observer = new ResizeObserver(() => {
      renderer.setSize(container.clientWidth, container.clientHeight);
      schedule();
    });
    observer.observe(container);
    redraw.current = schedule;
    motion.addEventListener('change', schedule);
    document.addEventListener('visibilitychange', schedule);
    reset.current = () => {
      view = { ...roomOrbit };
      schedule();
    };

    function down(event: PointerEvent) {
      if (!event.isPrimary || event.button !== 0) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
      if (event.pointerType !== 'touch') canvas.setPointerCapture(event.pointerId);
    }
    function hit(event: PointerEvent) {
      const rect = canvas.getBoundingClientRect();
      pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
      ray.setFromCamera(pointer, camera);
      return ray.intersectObjects(hitMeshes, false)[0]?.object.userData.hotspot as string | undefined;
    }
    function move(event: PointerEvent) {
      if (!drag || drag.id !== event.pointerId) {
        if (event.pointerType === 'mouse') {
          const target = hit(event);
          canvas.style.cursor = target ? 'pointer' : 'grab';
          setPointed(target);
        }
        return;
      }
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      drag = { id: drag.id, x: event.clientX, y: event.clientY, moved: true };
      canvas.classList.add('dragging');
      setPointed(undefined);
      view.yaw = clamp(view.yaw - dx * .0038 * sensitivityRef.current / 100, -.32, .55);
      view.elevation = clamp(view.elevation + dy * .003 * sensitivityRef.current / 100, .08, .48);
      schedule();
    }
    function end(event: PointerEvent) {
      if (!drag || drag.id !== event.pointerId) return;
      const click = !drag.moved && event.type === 'pointerup';
      drag = undefined;
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
      canvas.classList.remove('dragging');
      if (click) {
        const id = hit(event);
        if (id) inspect.current(id);
      }
    }
    function zoom(delta: number) {
      view.distance = clamp(view.distance + delta * sensitivityRef.current / 100, 9, 15);
      schedule();
    }
    function wheel(event: WheelEvent) {
      event.preventDefault();
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1);
      zoom(clamp(delta * .012, -1, 1));
    }
    function keyboard(event: KeyboardEvent) {
      switch (event.key) {
        case 'ArrowLeft': view.yaw = clamp(view.yaw + .075 * sensitivityRef.current / 100, -.32, .55); break;
        case 'ArrowRight': view.yaw = clamp(view.yaw - .075 * sensitivityRef.current / 100, -.32, .55); break;
        case 'ArrowUp': view.elevation = clamp(view.elevation + .055 * sensitivityRef.current / 100, .08, .48); break;
        case 'ArrowDown': view.elevation = clamp(view.elevation - .055 * sensitivityRef.current / 100, .08, .48); break;
        case '+': case '=': zoom(-.55); break;
        case '-': zoom(.55); break;
        default: return;
      }
      event.preventDefault();
      schedule();
    }
    const leave = () => setPointed(undefined);
    canvas.addEventListener('pointerleave', leave);
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('lostpointercapture', end);
    canvas.addEventListener('wheel', wheel, { passive: false });
    canvas.addEventListener('keydown', keyboard);
    return () => {
      observer.disconnect();
      canvas.removeEventListener('pointerleave', leave);
      redraw.current = () => {};
      motion.removeEventListener('change', schedule);
      document.removeEventListener('visibilitychange', schedule);
      cancelAnimationFrame(frame);
      reset.current = () => {};
      updateRoom.current = () => {};
      updatePositions.current = () => {};
      release?.();
      disposeRoom(scene, renderer);
    };
  }, [buildRoom, quality, entrance]);

  useEffect(() => {
    updateRoom.current(flags);
  }, [flags, buildRoom, quality, entrance]);

  useEffect(() => { if (positions) updatePositions.current(positions); }, [positions, buildRoom, quality, entrance]);
  useEffect(() => { redraw.current(); }, [activeAnimation]);

  useEffect(() => {
    viewport.current?.querySelector('.room-canvas')?.setAttribute('aria-label', cameraLabel);
  }, [cameraLabel, buildRoom, quality, entrance]);

  return (
    <section className="room-panel" data-mechanisms={positions ? true : undefined} data-entering={positions && entrance ? true : undefined} aria-label={t('Interactive room: {name}', { name: t(roomName) })}>
      <div className={fallback ? 'viewport viewport-fallback' : 'viewport'} data-markers={showMarkers || fallback ? 'on' : 'off'} ref={viewport}>
        <div className="view-label"><span />{t('Room view')}</div>
        {fallback && <p><TriangleAlert size={16} />{t('3D is unavailable. Select an object to continue.')}</p>}
        {objects.map((object) => (
          <button
            type="button"
            key={object.id}
            ref={(node) => { if (node) markers.current.set(object.id, node); else markers.current.delete(object.id); }}
            className="hotspot"
            data-pointed={pointed === object.id}
            onPointerEnter={(event) => { if (event.pointerType === 'mouse') setPointed(object.id); }}
            onPointerLeave={() => setPointed(undefined)}
            onFocus={(event) => { if (event.currentTarget.matches(':focus-visible')) setFocused(object.id); }}
            onBlur={() => setFocused(undefined)}
            aria-label={t('Inspect {name}', { name: t(object.name) })}
            onClick={() => onInspect(object.id)}
          >
            <span className="hotspot-dot"><span /></span>
            <span className="hotspot-label">{t(object.label ?? object.name)}</span>
          </button>
        ))}
        {prompt && !fallback && <InteractionPrompt name={prompt.name} />}
      </div>
      <div className="room-toolbar">
        <div className="control-legend desktop-legend"><Mouse size={15} /><span>{t('Drag to look')}</span><i /><Crosshair size={15} /><span>{t('Click an object to inspect')}</span></div>
        <div className="control-legend touch-legend"><Hand size={15} /><span>{t('Swipe to look · Tap to inspect')}</span></div>
        <button
          type="button"
          className="quiet-button"
          onClick={() => reset.current()}
          onPointerUp={(event) => {
            if (event.pointerType !== 'touch') return;
            const bounds = event.currentTarget.getBoundingClientRect();
            if (event.clientX >= bounds.left && event.clientX <= bounds.right &&
                event.clientY >= bounds.top && event.clientY <= bounds.bottom) reset.current();
          }}
          disabled={fallback}
        ><RotateCcw size={15} />{t('Reset view')}</button>
      </div>
    </section>
  );
}







