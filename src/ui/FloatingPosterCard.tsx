import { useState } from 'react';
import type { PortfolioWork } from '../data/works';

interface FloatingPosterCardProps {
  work: PortfolioWork;
  onExpandFull: () => void;
  onReturnToWall: () => void;
}

export function FloatingPosterCard({
  work,
  onExpandFull,
  onReturnToWall,
}: FloatingPosterCardProps) {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <div className="minimal-inspect-strip" role="dialog" aria-label={work.title}>
      <div className="minimal-strip-row">
        <span className="minimal-strip-title">
          {work.title} <span className="minimal-strip-sub">· DRAG TO ROTATE 3D · SCROLL ZOOM</span>
        </span>
        <div className="minimal-strip-actions">
          <button
            type="button"
            className={`minimal-strip-btn ${showDetails ? 'is-active' : ''}`}
            onClick={() => setShowDetails((prev) => !prev)}
          >
            NOTES
          </button>
          <button type="button" className="minimal-strip-btn" onClick={onExpandFull}>
            ARCHIVE
          </button>
          <button
            type="button"
            className="minimal-strip-btn is-accent"
            onClick={onReturnToWall}
          >
            PUT BACK
          </button>
        </div>
      </div>

      {showDetails && (
        <div className="minimal-strip-notes">
          <p>{work.description}</p>
          <span>
            {work.category} · {work.year} · {work.tools.join(', ')}
          </span>
        </div>
      )}
    </div>
  );
}
