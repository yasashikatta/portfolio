import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { soundEngine } from '../audio/soundEngine';
import { PORTFOLIO_WORKS, type PortfolioCategory, type PortfolioWork } from '../data/works';
import type { MonitorScreenSnapshot, ViewportRect } from '../scene3d/StudioScene';

interface MonitorScreenUIProps {
  rect: ViewportRect;
  category: PortfolioCategory | 'ALL';
  selectedWorkId: string | null;
  explorerOpen: boolean;
  readmeOpen: boolean;
  cipherOpen: boolean;
  cipherUnlocked: boolean;
  onSyncSnapshot: (snap: MonitorScreenSnapshot) => void;
  onSelectCategory: (cat: PortfolioCategory | 'ALL') => void;
  onSelectWork: (id: string | null) => void;
  onSetExplorerOpen: (open: boolean) => void;
  onSetReadmeOpen: (open: boolean) => void;
  onSetCipherOpen: (open: boolean) => void;
  onSetCipherUnlocked: (unlocked: boolean) => void;
  onExpandFullscreen: () => void;
  onExitMonitor: () => void;
}

const CATEGORIES: { id: PortfolioCategory | 'ALL'; folder: string }[] = [
  { id: 'ALL', folder: 'ARCHIVE_001' },
  { id: 'GRAPHIC DESIGN', folder: 'Graphic_Design' },
  { id: 'MOTION DESIGN', folder: 'Motion_Design' },
  { id: 'AFTER EFFECTS / VFX', folder: 'AE_VFX' },
  { id: 'VIDEO EDITING', folder: 'Video_Editing' },
  { id: 'EXPERIMENTAL', folder: 'Experimental' },
];

const CIPHER_FILE_NAME = 'エーテルへの道標';
const CIPHER_PASSKEY = 'chuanshangheyi';

export function MonitorScreenUI({
  rect,
  category,
  selectedWorkId,
  explorerOpen,
  readmeOpen,
  cipherOpen,
  cipherUnlocked,
  onSyncSnapshot,
  onSelectCategory,
  onSelectWork,
  onSetExplorerOpen,
  onSetReadmeOpen,
  onSetCipherOpen,
  onSetCipherUnlocked,
  onExpandFullscreen,
  onExitMonitor,
}: MonitorScreenUIProps) {
  const screenRef = useRef<HTMLDivElement | null>(null);
  const passInputRef = useRef<HTMLInputElement | null>(null);
  const [startOpen, setStartOpen] = useState(false);

  const [passInput, setPassInput] = useState('');
  const [passError, setPassError] = useState(false);
  const [unlockAnimStage, setUnlockAnimStage] = useState<'idle' | 'decrypting' | 'granted'>(
    cipherUnlocked ? 'granted' : 'idle'
  );

  useEffect(() => {
    onSyncSnapshot({
      category,
      selectedWorkId,
      explorerOpen,
      readmeOpen,
      cipherOpen,
      cipherUnlocked,
    });
  }, [category, cipherOpen, cipherUnlocked, explorerOpen, onSyncSnapshot, readmeOpen, selectedWorkId]);

  useEffect(() => {
    const el = screenRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0, filter: 'brightness(1.3)' },
        { opacity: 1, filter: 'brightness(1)', duration: 0.28, ease: 'power2.out' }
      );
    }, el);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (cipherOpen && !cipherUnlocked && unlockAnimStage === 'idle') {
      const id = window.setTimeout(() => passInputRef.current?.focus(), 40);
      return () => window.clearTimeout(id);
    }
  }, [cipherOpen, cipherUnlocked, unlockAnimStage]);

  const filtered =
    category === 'ALL'
      ? PORTFOLIO_WORKS
      : PORTFOLIO_WORKS.filter((w) => w.category === category);

  const selectedWork: PortfolioWork | undefined = selectedWorkId
    ? PORTFOLIO_WORKS.find((w) => w.id === selectedWorkId)
    : undefined;

  const activeFolder =
    CATEGORIES.find((c) => c.id === category)?.folder ?? 'ARCHIVE_001';

  const openCategoryFolder = (cat: PortfolioCategory | 'ALL') => {
    onSelectCategory(cat);
    onSelectWork(null);
    onSetExplorerOpen(true);
    setStartOpen(false);
  };

  const openCipherWindow = () => {
    soundEngine.playInteract('ui');
    setPassError(false);
    setPassInput('');
    setUnlockAnimStage(cipherUnlocked ? 'granted' : 'idle');
    onSetCipherOpen(true);
    setStartOpen(false);
  };

  const handleSubmitCipher = (e: React.FormEvent) => {
    e.preventDefault();
    if (passInput.trim() === CIPHER_PASSKEY) {
      soundEngine.playInteract('cipher_ok');
      setPassError(false);
      setUnlockAnimStage('decrypting');
      onSetCipherUnlocked(true);
      window.setTimeout(() => {
        setUnlockAnimStage('granted');
      }, 1050);
    } else {
      soundEngine.playInteract('cipher_err');
      setPassError(true);
    }
  };

  return (
    <div
      ref={screenRef}
      className="win-desktop-root"
      style={{
        left: `${rect.x}px`,
        top: `${rect.y}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
      }}
      role="region"
      aria-label="Studio Computer Windows Desktop"
    >
      <div className="monitor-os-scanlines" aria-hidden="true" />

      <div className="win-desktop-surface" onClick={() => setStartOpen(false)}>
        <div className="win-desktop-icons">
          {CATEGORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`win-desktop-icon ${explorerOpen && category === item.id ? 'is-selected' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                openCategoryFolder(item.id);
              }}
            >
              <span className="win-icon-folder" aria-hidden="true">
                <span className="win-icon-folder-tab" />
              </span>
              <span className="win-icon-label">{item.folder}</span>
            </button>
          ))}

          <button
            type="button"
            className={`win-desktop-icon ${readmeOpen ? 'is-selected' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              onSetReadmeOpen(true);
              setStartOpen(false);
            }}
          >
            <span className="win-icon-file" aria-hidden="true">TXT</span>
            <span className="win-icon-label">README.txt</span>
          </button>

          <button
            type="button"
            className={`win-desktop-icon is-encrypted ${cipherOpen ? 'is-selected' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              openCipherWindow();
            }}
            aria-label={`Encrypted file ${CIPHER_FILE_NAME}`}
          >
            <span className="win-icon-file is-enc" aria-hidden="true">
              {cipherUnlocked ? 'KEY' : 'ENC'}
            </span>
            <span className="win-icon-label">{CIPHER_FILE_NAME}</span>
          </button>
        </div>

        {explorerOpen && (
          <div className="win-window win-explorer" onClick={(e) => e.stopPropagation()}>
            <div className="win-titlebar">
              <span className="win-titlebar-text">
                FILE EXPLORER — C:\YASASHI\{activeFolder}
              </span>
              <div className="win-titlebar-btns">
                <button
                  type="button"
                  className="win-ctrl-btn"
                  onClick={() => onSetExplorerOpen(false)}
                  title="Minimize"
                >
                  _
                </button>
                <button
                  type="button"
                  className="win-ctrl-btn"
                  onClick={onExpandFullscreen}
                  title="Maximize to Full Browser"
                >
                  []
                </button>
                <button
                  type="button"
                  className="win-ctrl-btn is-close"
                  onClick={() => onSetExplorerOpen(false)}
                  title="Close Window"
                >
                  X
                </button>
              </div>
            </div>

            <div className="win-addressbar">
              <span>PATH:</span>
              <code>C:\Users\YASASHI\Desktop\ARCHIVE\{activeFolder}</code>
            </div>

            <div className="win-explorer-body">
              <aside className="win-sidebar">
                {CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`win-tree-item ${category === c.id ? 'is-active' : ''}`}
                    onClick={() => openCategoryFolder(c.id)}
                  >
                    {c.folder}
                  </button>
                ))}
              </aside>

              <div className="win-files-grid">
                {filtered.map((work) => (
                  <button
                    key={work.id}
                    type="button"
                    className={`win-file-tile ${selectedWorkId === work.id ? 'is-active' : ''}`}
                    onClick={() => onSelectWork(work.id)}
                  >
                    <div className="win-file-thumb">
                      {work.mediaType === 'image' ? (
                        <img
                          src={work.coverImage ?? work.mediaSrc}
                          alt={work.title}
                          loading="lazy"
                        />
                      ) : (
                        <span className="win-mp4-glyph">MP4</span>
                      )}
                    </div>
                    <span className="win-file-name">{work.title}</span>
                    <span className="win-file-sub">{work.year}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {selectedWork && (
          <div className="win-window win-viewer" onClick={(e) => e.stopPropagation()}>
            <div className="win-titlebar">
              <span className="win-titlebar-text">
                {selectedWork.mediaType === 'video' ? 'MEDIA PLAYER' : 'IMAGE VIEWER'} —{' '}
                {selectedWork.title}
              </span>
              <div className="win-titlebar-btns">
                <button
                  type="button"
                  className="win-ctrl-btn"
                  onClick={onExpandFullscreen}
                  title="Maximize"
                >
                  []
                </button>
                <button
                  type="button"
                  className="win-ctrl-btn is-close"
                  onClick={() => onSelectWork(null)}
                  title="Close Viewer"
                >
                  X
                </button>
              </div>
            </div>

            <div className="win-viewer-body">
              <div className="win-viewer-stage">
                {selectedWork.mediaType === 'image' ? (
                  <img src={selectedWork.mediaSrc} alt={selectedWork.title} />
                ) : (
                  <video
                    key={selectedWork.id}
                    src={selectedWork.mediaSrc}
                    controls
                    playsInline
                    preload="metadata"
                  />
                )}
              </div>

              <div className="win-viewer-props">
                <div className="win-prop-head">{selectedWork.category}</div>
                <div className="win-prop-meta">
                  {selectedWork.typeLabel} · {selectedWork.year}
                </div>
                <p className="win-prop-desc">{selectedWork.description}</p>
                <div className="win-prop-head">TOOLS</div>
                <div className="win-prop-tags">
                  {selectedWork.tools.map((t) => (
                    <span key={t} className="win-prop-tag">
                      {t}
                    </span>
                  ))}
                </div>
                {selectedWork.isPlaceholderMeta && (
                  <div className="win-prop-placeholder">[PLACEHOLDER METADATA]</div>
                )}
              </div>
            </div>
          </div>
        )}

        {readmeOpen && (
          <div className="win-window win-notepad" onClick={(e) => e.stopPropagation()}>
            <div className="win-titlebar">
              <span className="win-titlebar-text">README.txt — Notepad</span>
              <div className="win-titlebar-btns">
                <button
                  type="button"
                  className="win-ctrl-btn is-close"
                  onClick={() => onSetReadmeOpen(false)}
                >
                  X
                </button>
              </div>
            </div>
            <pre className="win-notepad-body">
{`ROOM_001 // WORKSTATION ARCHIVE
------------------------------
Browse GRAPHIC DESIGN, MOTION DESIGN,
AFTER EFFECTS / VFX, VIDEO EDITING,
and EXPERIMENTAL works inside ARCHIVE_001.

Press ESC or click EXIT SCREEN on the
taskbar to step back from the monitor.`}
            </pre>
          </div>
        )}

        {cipherOpen && (
          <div
            className={`win-window win-cipher-window ${passError ? 'is-error-shake' : ''}`}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label={`Encrypted file ${CIPHER_FILE_NAME}`}
          >
            <div className="win-titlebar">
              <span className="win-titlebar-text">
                {cipherUnlocked ? 'DECRYPTED' : 'ENCRYPTED FILE'} — {CIPHER_FILE_NAME}
              </span>
              <div className="win-titlebar-btns">
                <button
                  type="button"
                  className="win-ctrl-btn is-close"
                  onClick={() => onSetCipherOpen(false)}
                >
                  X
                </button>
              </div>
            </div>

            {unlockAnimStage === 'idle' && (
              <form className="win-cipher-body" onSubmit={handleSubmitCipher}>
                <div className="win-cipher-badge">LOCKED NODE // AETHER PROTOCOL</div>
                <div className="win-cipher-jp">{CIPHER_FILE_NAME}</div>
                <label className="win-cipher-label" htmlFor="aether-passkey-input">
                  ENTER PASSKEY TO DECRYPT:
                </label>
                <div className="win-cipher-input-row">
                  <input
                    id="aether-passkey-input"
                    ref={passInputRef}
                    type="password"
                    className="win-cipher-input"
                    value={passInput}
                    onChange={(e) => {
                      setPassInput(e.target.value);
                      if (passError) setPassError(false);
                    }}
                    placeholder="Passkey..."
                    autoComplete="off"
                  />
                  <button type="submit" className="win-cipher-btn is-primary">
                    UNLOCK
                  </button>
                </div>
                {passError && (
                  <div className="win-cipher-err">ACCESS DENIED — INCORRECT PASSKEY</div>
                )}
              </form>
            )}

            {unlockAnimStage === 'decrypting' && (
              <div className="win-cipher-anim-stage">
                <div className="win-aether-sigil is-decrypting" aria-hidden="true">
                  <span className="aether-ring r1" />
                  <span className="aether-ring r2" />
                  <span className="aether-core" />
                </div>
                <div className="win-cipher-status">DECRYPTING // VERIFYING PASSKEY...</div>
                <div className="win-cipher-scanbar">
                  <span className="win-cipher-scanfill" />
                </div>
              </div>
            )}

            {unlockAnimStage === 'granted' && (
              <div className="win-cipher-anim-stage is-granted">
                <div className="win-aether-sigil is-granted" aria-hidden="true">
                  <span className="aether-ring r1" />
                  <span className="aether-ring r2" />
                  <span className="aether-ring r3" />
                  <span className="aether-core" />
                </div>
                <div className="win-cipher-granted-title">ACCESS GRANTED</div>
                <div className="win-cipher-jp">{CIPHER_FILE_NAME}</div>
                <div className="win-cipher-placeholder">
                  [ DECRYPTION COMPLETE — ROUTE PLACEHOLDER READY ]
                </div>
                <button
                  type="button"
                  className="win-cipher-btn"
                  onClick={() => onSetCipherOpen(false)}
                >
                  CLOSE
                </button>
              </div>
            )}
          </div>
        )}

        {startOpen && (
          <div className="win-start-menu" onClick={(e) => e.stopPropagation()}>
            <div className="win-start-header">YASASHI // STUDIO OS</div>
            <button
              type="button"
              className="win-start-item"
              onClick={() => openCategoryFolder('ALL')}
            >
              Open ARCHIVE_001 Explorer
            </button>
            <button
              type="button"
              className="win-start-item"
              onClick={() => {
                onSetReadmeOpen(true);
                setStartOpen(false);
              }}
            >
              Open README.txt
            </button>
            <button
              type="button"
              className="win-start-item"
              onClick={openCipherWindow}
            >
              Open {CIPHER_FILE_NAME}
            </button>
            <button
              type="button"
              className="win-start-item"
              onClick={onExpandFullscreen}
            >
              Expand Archive Fullscreen
            </button>
            <div className="win-start-sep" />
            <button
              type="button"
              className="win-start-item is-accent"
              onClick={onExitMonitor}
            >
              Power Off / Exit Screen
            </button>
          </div>
        )}
      </div>

      <footer className="win-taskbar" onClick={(e) => e.stopPropagation()}>
        <div className="win-taskbar-left">
          <button
            type="button"
            className={`win-start-btn ${startOpen ? 'is-active' : ''}`}
            onClick={() => setStartOpen((v) => !v)}
          >
            START
          </button>

          {explorerOpen && (
            <button
              type="button"
              className={`win-task-tab ${!selectedWork ? 'is-active' : ''}`}
              onClick={() => onSelectWork(null)}
            >
              ARCHIVE_001
            </button>
          )}
          {selectedWork && (
            <button type="button" className="win-task-tab is-active">
              {selectedWork.title}
            </button>
          )}
          {readmeOpen && (
            <button
              type="button"
              className="win-task-tab"
              onClick={() => onSetReadmeOpen(true)}
            >
              README.txt
            </button>
          )}
          {cipherOpen && (
            <button
              type="button"
              className="win-task-tab is-active"
              onClick={openCipherWindow}
            >
              {CIPHER_FILE_NAME}
            </button>
          )}
        </div>

        <div className="win-taskbar-right">
          <button
            type="button"
            className="win-exit-screen-btn"
            onClick={onExitMonitor}
          >
            EXIT SCREEN
          </button>
          <span className="win-tray-clock">02:14</span>
        </div>
      </footer>
    </div>
  );
}
