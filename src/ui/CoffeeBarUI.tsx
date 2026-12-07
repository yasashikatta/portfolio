interface CoffeeBarUIProps {
  onStandUp: () => void;
}

/**
 * Minimal bottom control strip while seated on the coffee bar stool.
 */
export function CoffeeBarUI({ onStandUp }: CoffeeBarUIProps) {
  return (
    <div className="minimal-inspect-strip" role="dialog" aria-label="Drinking Zone Stool">
      <div className="minimal-strip-row">
        <span className="minimal-strip-title">
          DRINKING CORNER <span className="minimal-strip-sub">· SEATED AT COFFEE &amp; WINE BAR</span>
        </span>
        <div className="minimal-strip-actions">
          <button
            type="button"
            className="minimal-strip-btn is-accent"
            onClick={onStandUp}
          >
            RETURN TO DESK
          </button>
        </div>
      </div>
    </div>
  );
}
