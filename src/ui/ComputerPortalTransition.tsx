import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import type { ViewportRect } from '../scene3d/StudioScene';

export interface ComputerTransitionSpec {
  id: number;
  direction: 'expand' | 'collapse';
  rect: ViewportRect;
  onComplete: () => void;
}

interface ComputerPortalOverlayProps {
  spec: ComputerTransitionSpec | null;
}

/**
 * Smooth reversible GSAP portal anchored directly to the 3D monitor's projected viewport rect,
 * creating the illusion of entering and exiting the computer screen itself.
 */
export function ComputerPortalOverlay({ spec }: ComputerPortalOverlayProps) {
  const portalRef = useRef<HTMLDivElement | null>(null);
  const onCompleteRef = useRef<(() => void) | null>(null);
  onCompleteRef.current = spec?.onComplete ?? null;

  const specId = spec?.id ?? null;

  useEffect(() => {
    if (!spec || specId === null) return;
    const el = portalRef.current;
    const finish = () => onCompleteRef.current?.();

    if (!el) {
      finish();
      return;
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      finish();
      return;
    }

    const { rect, direction } = spec;

    const ctx = gsap.context(() => {
      if (direction === 'expand') {
        gsap.set(el, {
          left: rect.x,
          top: rect.y,
          width: rect.width,
          height: rect.height,
          opacity: 1,
          borderColor: '#9520FA',
        });
        gsap.to(el, {
          left: 0,
          top: 0,
          width: window.innerWidth,
          height: window.innerHeight,
          borderColor: 'rgba(149, 32, 250, 0.2)',
          duration: 0.56,
          ease: 'expo.inOut',
          onComplete: finish,
        });
      } else {
        gsap.set(el, {
          left: 0,
          top: 0,
          width: window.innerWidth,
          height: window.innerHeight,
          opacity: 1,
          borderColor: 'rgba(149, 32, 250, 0.25)',
        });
        gsap
          .timeline({ onComplete: finish })
          .to(el, {
            left: rect.x,
            top: rect.y,
            width: rect.width,
            height: rect.height,
            borderColor: '#9520FA',
            duration: 0.48,
            ease: 'expo.inOut',
          })
          .to(el, { opacity: 0, duration: 0.16, ease: 'power2.out' });
      }
    });

    return () => ctx.revert();
    // Keyed strictly on specId so parent re-renders cannot restart/cancel an active transition
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [specId]);

  if (!spec) return null;

  return (
    <div ref={portalRef} className="computer-portal-overlay" aria-hidden="true">
      <div className="computer-portal-scanlines" />
    </div>
  );
}
