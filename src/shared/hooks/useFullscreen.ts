import { useEffect, useState, type RefObject } from 'react';

export function useFullscreen(host: RefObject<HTMLElement | null>) {
  const [active, setActive] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    const element = host.current;
    const changed = () => {
      setActive(document.fullscreenElement === element);
      setUnavailable(false);
    };
    document.addEventListener('fullscreenchange', changed);
    return () => {
      document.removeEventListener('fullscreenchange', changed);
      if (document.fullscreenElement === element && document.exitFullscreen) void document.exitFullscreen().catch(() => {});
    };
  }, [host]);

  async function toggle() {
    const element = host.current;
    try {
      if (document.fullscreenElement === element && document.exitFullscreen) await document.exitFullscreen();
      else if (document.fullscreenEnabled && element?.requestFullscreen) await element.requestFullscreen();
      else setUnavailable(true);
    } catch {
      setUnavailable(true);
    }
  }
  return { active, unavailable, toggle };
}
