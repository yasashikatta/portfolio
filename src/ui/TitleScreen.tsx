import { useEffect, useRef } from 'react';
import { playTitleEntrance } from '../animations/transitions';

interface TitleScreenProps {
  onEnterRoom: () => void;
  onViewPortfolio: () => void;
  onAbout: () => void;
  onCredits: () => void;
}

export function TitleScreen({
  onEnterRoom,
  onViewPortfolio,
  onAbout,
  onCredits,
}: TitleScreenProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const ctx = playTitleEntrance(el);
    return () => ctx.revert();
  }, []);

  return (
    <main ref={rootRef} className="title-screen" aria-label="Title Screen">
      <div className="title-kicker">ROOM 001 // YASASHI</div>
      <h1 className="title-logo">THE LOST GAME</h1>
      <p className="title-subtitle">An Interactive First-Person Portfolio</p>

      <div className="title-divider" aria-hidden="true" />

      <nav className="title-menu" aria-label="Main Menu">
        <button type="button" className="title-menu-btn is-primary" onClick={onEnterRoom}>
          ENTER THE ROOM
        </button>
        <button type="button" className="title-menu-btn" onClick={onViewPortfolio}>
          VIEW PORTFOLIO
        </button>
        <button type="button" className="title-menu-btn" onClick={onAbout}>
          ABOUT
        </button>
        <button type="button" className="title-menu-btn" onClick={onCredits}>
          CREDITS
        </button>
      </nav>

      <div className="title-footer-hint">
        SEATED FIRST-PERSON STUDIO · MOUSE TO LOOK AROUND
      </div>
    </main>
  );
}
