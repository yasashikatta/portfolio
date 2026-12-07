import gsap from 'gsap';

/**
 * Brief, atmospheric GSAP entrance for the Title Screen.
 * Kept crisp (< 1.1s total) so visitors are never delayed.
 */
export function playTitleEntrance(container: HTMLElement): gsap.Context {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return gsap.context(() => {}, container);
  }
  return gsap.context(() => {
    gsap.fromTo(
      '.title-kicker',
      { opacity: 0, y: 6 },
      { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out' }
    );
    gsap.fromTo(
      '.title-logo',
      { opacity: 0, letterSpacing: '0.26em', filter: 'blur(3px)' },
      {
        opacity: 1,
        letterSpacing: '0.14em',
        filter: 'blur(0px)',
        duration: 0.65,
        delay: 0.12,
        ease: 'steps(8)',
      }
    );
    gsap.fromTo(
      '.title-subtitle',
      { opacity: 0 },
      { opacity: 1, duration: 0.45, delay: 0.35, ease: 'power2.out' }
    );
    gsap.fromTo(
      '.title-divider',
      { scaleX: 0, opacity: 0 },
      { scaleX: 1, opacity: 1, duration: 0.4, delay: 0.45, ease: 'power2.out' }
    );
    gsap.fromTo(
      '.title-menu-btn',
      { opacity: 0, y: 8 },
      {
        opacity: 1,
        y: 0,
        duration: 0.35,
        stagger: 0.06,
        delay: 0.52,
        ease: 'power2.out',
      }
    );
  }, container);
}

/**
 * Clean cinematic curtain transition used during Phase 1 view switching.
 * Phase 4 replaces individual object entries with bespoke surreal transitions.
 */
export function playCurtainTransition(
  curtainEl: HTMLElement | null,
  onMidpoint: () => void
): void {
  if (!curtainEl || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    onMidpoint();
    return;
  }

  gsap.killTweensOf(curtainEl);
  gsap
    .timeline()
    .to(curtainEl, {
      opacity: 1,
      duration: 0.22,
      ease: 'power2.inOut',
      onComplete: onMidpoint,
    })
    .to(curtainEl, {
      opacity: 0,
      duration: 0.32,
      ease: 'power2.out',
    });
}
