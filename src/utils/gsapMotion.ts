import gsap from 'gsap';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return true;
  if (document.documentElement.classList.contains('kx-potato')) return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function attach3DTilt(el: HTMLElement | null, maxDeg = 8): () => void {
  if (!el || prefersReducedMotion()) return () => {};
  gsap.set(el, { transformPerspective: 1100, transformStyle: 'preserve-3d' });

  const onMove = (e: PointerEvent) => {
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    gsap.to(el, {
      rotateY: nx * maxDeg * 2,
      rotateX: -ny * maxDeg * 2,
      duration: 0.35,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  };

  const onLeave = () => {
    gsap.to(el, {
      rotateX: 0,
      rotateY: 0,
      duration: 0.55,
      ease: 'elastic.out(1, 0.55)',
      overwrite: 'auto',
    });
  };

  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerleave', onLeave);
  return () => {
    el.removeEventListener('pointermove', onMove);
    el.removeEventListener('pointerleave', onLeave);
    gsap.killTweensOf(el);
  };
}

export function animateModalIn(el: HTMLElement | null): void {
  if (!el || prefersReducedMotion()) return;
  gsap.fromTo(
    el,
    { opacity: 0, scale: 0.92, rotateX: 12, y: 24, transformPerspective: 1000 },
    { opacity: 1, scale: 1, rotateX: 0, y: 0, duration: 0.42, ease: 'back.out(1.45)', clearProps: 'transform' }
  );
}

export function animateViewEntrance(el: HTMLElement | null): void {
  if (!el || prefersReducedMotion()) return;
  gsap.fromTo(
    el,
    { opacity: 0, y: 18, rotateX: 6, transformPerspective: 1200 },
    { opacity: 1, y: 0, rotateX: 0, duration: 0.5, ease: 'power3.out', clearProps: 'transform' }
  );
}

export function animateStaggerIn(container: HTMLElement | null, selector: string): void {
  if (!container || prefersReducedMotion()) return;
  const targets = container.querySelectorAll(selector);
  if (!targets.length) return;
  gsap.fromTo(
    targets,
    { opacity: 0, y: 14, rotateX: 8, transformPerspective: 900 },
    {
      opacity: 1,
      y: 0,
      rotateX: 0,
      duration: 0.36,
      stagger: 0.04,
      ease: 'power2.out',
      clearProps: 'transform',
    }
  );
}

export function animateVaultExit(el: HTMLElement | null, onDone: () => void): void {
  if (!el || prefersReducedMotion()) {
    onDone();
    return;
  }
  gsap.to(el, {
    opacity: 0,
    scale: 1.08,
    rotateX: -14,
    z: 80,
    duration: 0.38,
    ease: 'power2.in',
    onComplete: onDone,
  });
}
