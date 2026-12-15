import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { scrollTriggerIfLoaded } from './scroll';

const refresh = () => scrollTriggerIfLoaded()?.refresh();

/**
 * ScrollTrigger measures positions once; this SPA changes page height on
 * every route change and again when data and images arrive. Re-measure on
 * both, debounced, so triggers like the footer seam fire where they should.
 * Does nothing until some scroll scene has loaded the plugin. Mounted once,
 * in App.
 */
export function useScrollRefresh() {
  const { pathname } = useLocation();

  useEffect(() => {
    const id = requestAnimationFrame(refresh);
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  useEffect(() => {
    let timer;
    let lastHeight = document.body.scrollHeight;
    const ro = new ResizeObserver(() => {
      const h = document.body.scrollHeight;
      if (h === lastHeight) return;
      lastHeight = h;
      clearTimeout(timer);
      timer = setTimeout(refresh, 200);
    });
    ro.observe(document.body);
    return () => { ro.disconnect(); clearTimeout(timer); };
  }, []);
}
