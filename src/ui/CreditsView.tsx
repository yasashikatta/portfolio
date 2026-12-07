interface CreditsViewProps {
  onBack: () => void;
  onEnterRoom: () => void;
}

export function CreditsView({ onBack, onEnterRoom }: CreditsViewProps) {
  return (
    <section className="editorial-overlay" aria-label="Credits">
      <div className="editorial-inner">
        <div className="editorial-header">
          <div>
            <div className="editorial-eyebrow">SYSTEM INFO // CREDITS</div>
            <h2 className="editorial-title">THE LOST GAME</h2>
          </div>

          <div className="category-tabs">
            <button type="button" className="category-tab is-active" onClick={onEnterRoom}>
              ENTER THE ROOM
            </button>
            <button type="button" className="category-tab" onClick={onBack}>
              BACK TO TITLE
            </button>
          </div>
        </div>

        <div className="dossier-grid">
          <article className="dossier-card">
            <h3>CREATOR &amp; DIRECTION</h3>
            <p>An interactive first-person portfolio by YASASHI.</p>
            <p>Graphic Design · Motion Graphics · AE VFX · Cinema Editing.</p>
          </article>

          <article className="dossier-card">
            <h3>EXPERIENCE CONTROLS</h3>
            <ul>
              <li>Click the studio view to lock your cursor, or drag to look around.</li>
              <li>Rotate freely from the seated chair to inspect front, left, right, and rear walls.</li>
              <li>Aim at objects in the room and click when prompted.</li>
              <li>Press ESC to release pointer lock or return from an archive overlay.</li>
            </ul>
          </article>

          <article className="dossier-card">
            <h3>ARCHITECTURE</h3>
            <p>
              Built with React, TypeScript, Vite, Three.js (seated first-person 3D environment &amp;
              raycasting), GSAP, and Web Audio.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}
