import { useEffect, useRef } from 'react';
import { KlyxoraScene3D } from '../three/KlyxoraScene3D.ts';

interface ThreeBackdropProps {
  themeId: string;
  potatoMode: boolean;
}

export function ThreeBackdrop({ themeId, potatoMode }: ThreeBackdropProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<KlyxoraScene3D | null>(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new KlyxoraScene3D(el, themeId);
    sceneRef.current = engine;
    return () => {
      engine.dispose();
      sceneRef.current = null;
    };
    // Mount WebGL renderer once; theme and performance updates run imperatively below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    sceneRef.current?.setTheme(themeId);
  }, [themeId]);

  useEffect(() => {
    sceneRef.current?.setPotatoMode(potatoMode);
  }, [potatoMode]);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 w-full h-full pointer-events-none overflow-hidden"
    />
  );
}
