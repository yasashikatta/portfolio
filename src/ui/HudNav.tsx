import { resolveTargetPrompt, type InteractiveTargetId } from '../data/roomObjects';
import type { InteractionState } from '../state/usePortfolioStore';

interface HudNavProps {
  state: InteractionState;
  aimedTarget: InteractiveTargetId | null;
  pointerLocked: boolean;
  drawerOpen: boolean;
  cdPlayerOpen: boolean;
  coffeeBarOpen: boolean;
  activeComputer: boolean;
  activePoster: boolean;
  activeBook: boolean;
  soundEnabled: boolean;
  interactionNote: string | null;
  onToggleSound: () => void;
  onReturnToRoom: () => void;
  onExitToTitle: () => void;
}

/**
 * Whisper-quiet minimal HUD: keeps screen free of bloated pills/boxes
 * so all primary exploration happens physically inside ROOM_001.
 */
export function HudNav({
  state,
  aimedTarget,
  pointerLocked,
  drawerOpen,
  cdPlayerOpen,
  coffeeBarOpen,
  activeComputer,
  activePoster,
  activeBook,
  soundEnabled,
  interactionNote,
  onToggleSound,
  onReturnToRoom,
  onExitToTitle,
}: HudNavProps) {
  const aimedMeta = resolveTargetPrompt(aimedTarget);
  const isInteractingObject =
    activeComputer || activePoster || activeBook || state === 'CV';
  const inRoomView =
    state === 'EXPLORING' ||
    (state === 'INTERACTING' && (drawerOpen || cdPlayerOpen || coffeeBarOpen) && !isInteractingObject);
  const showBackLink =
    state === 'PORTFOLIO' || state === 'PROJECT_DETAIL' || state === 'ABOUT';

  // Dim outer chrome while operating the Windows computer so screen feels self-contained
  const isMutedChrome = activeComputer;

  return (
    <>
      <header className={`hud-bar is-minimal ${isMutedChrome ? 'is-dimmed' : ''}`}>
        <div className="hud-group">
          <button type="button" className="hud-text-link is-brand" onClick={onExitToTitle}>
            THE LOST GAME
          </button>
          {showBackLink && (
            <button type="button" className="hud-text-link is-accent" onClick={onReturnToRoom}>
              RETURN TO ROOM
            </button>
          )}
        </div>

        <nav className="hud-group" aria-label="System Controls">
          <button
            type="button"
            className="hud-text-link"
            onClick={onToggleSound}
            aria-pressed={soundEnabled}
          >
            AUDIO: {soundEnabled ? 'ON' : 'OFF'}
          </button>
          <button type="button" className="hud-text-link" onClick={onExitToTitle}>
            EXIT
          </button>
        </nav>
      </header>

      {inRoomView && (
        <>
          <div className={`reticle ${aimedMeta ? 'is-active' : ''}`} aria-hidden="true" />

          <div
            className={`hud-prompt-anchor ${drawerOpen || cdPlayerOpen || coffeeBarOpen ? 'is-raised' : ''}`}
            role="status"
            aria-live="polite"
          >
            {interactionNote && (
              <div className="minimal-cue-note" style={{ marginBottom: aimedMeta ? 6 : 0 }}>
                {interactionNote}
              </div>
            )}
            {aimedMeta ? (
              <div className="minimal-cue">
                <span className="minimal-cue-title">{aimedMeta.title}</span>
                <span className="minimal-cue-action">{aimedMeta.prompt}</span>
              </div>
            ) : !interactionNote && !pointerLocked && !drawerOpen && !cdPlayerOpen && !coffeeBarOpen ? (
              <div className="minimal-cue-muted">CLICK TO LOCK CURSOR · DRAG TO LOOK</div>
            ) : null}
          </div>
        </>
      )}
    </>
  );
}
