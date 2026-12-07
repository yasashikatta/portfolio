import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { PORTFOLIO_WORKS, type PortfolioCategory, type PortfolioWork } from '../data/works';

interface PortfolioViewProps {
  mode: 'PORTFOLIO' | 'PROJECT_DETAIL';
  category: PortfolioCategory | 'ALL';
  selectedWorkId: string | null;
  onSelectCategory: (cat: PortfolioCategory | 'ALL') => void;
  onSelectWork: (id: string) => void;
  onBackToIndex: () => void;
  onReturnToRoom: () => void;
}

const CATEGORIES: (PortfolioCategory | 'ALL')[] = [
  'ALL',
  'GRAPHIC DESIGN',
  'MOTION DESIGN',
  'AFTER EFFECTS / VFX',
  'VIDEO EDITING',
  'EXPERIMENTAL',
];

function VideoThumb({ src, title }: { src: string; title: string }) {
  const vidRef = useRef<HTMLVideoElement | null>(null);

  return (
    <video
      ref={vidRef}
      src={src}
      muted
      loop
      playsInline
      preload="none"
      aria-label={title}
      onMouseEnter={() => {
        const v = vidRef.current;
        if (!v) return;
        if (v.preload === 'none') v.preload = 'metadata';
        v.play().catch(() => {});
      }}
      onMouseLeave={() => {
        vidRef.current?.pause();
      }}
    />
  );
}

export function PortfolioView({
  mode,
  category,
  selectedWorkId,
  onSelectCategory,
  onSelectWork,
  onBackToIndex,
  onReturnToRoom,
}: PortfolioViewProps) {
  const containerRef = useRef<HTMLElement | null>(null);
  const [zoomedImage, setZoomedImage] = useState(false);

  const filtered =
    category === 'ALL'
      ? PORTFOLIO_WORKS
      : PORTFOLIO_WORKS.filter((work) => work.category === category);

  const selectedWork: PortfolioWork | undefined =
    mode === 'PROJECT_DETAIL' && selectedWorkId
      ? PORTFOLIO_WORKS.find((w) => w.id === selectedWorkId)
      : undefined;

  useEffect(() => {
    setZoomedImage(false);
  }, [selectedWorkId, mode]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.editorial-inner',
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }
      );
    }, el);
    return () => ctx.revert();
  }, [category, mode, selectedWorkId]);

  if (selectedWork) {
    const pool = filtered.some((w) => w.id === selectedWork.id) ? filtered : PORTFOLIO_WORKS;
    const idx = pool.findIndex((w) => w.id === selectedWork.id);
    const prevWork = pool[(idx - 1 + pool.length) % pool.length];
    const nextWork = pool[(idx + 1) % pool.length];

    return (
      <section ref={containerRef} className="editorial-overlay" aria-label={selectedWork.title}>
        <div className="editorial-inner">
          <div className="editorial-header">
            <div>
              <div className="editorial-eyebrow">
                {selectedWork.category} // {selectedWork.year}
              </div>
              <h2 className="editorial-title">{selectedWork.title}</h2>
            </div>

            <div className="category-tabs">
              <button
                type="button"
                className="category-tab"
                onClick={() => onSelectWork(prevWork.id)}
              >
                &larr; PREV
              </button>
              <button
                type="button"
                className="category-tab"
                onClick={() => onSelectWork(nextWork.id)}
              >
                NEXT &rarr;
              </button>
              <button type="button" className="category-tab" onClick={onBackToIndex}>
                PORTFOLIO INDEX
              </button>
              <button type="button" className="category-tab is-active" onClick={onReturnToRoom}>
                RETURN TO ROOM
              </button>
            </div>
          </div>

          <div className="detail-grid">
            <div className="detail-media">
              {selectedWork.mediaType === 'image' ? (
                <button
                  type="button"
                  className="detail-image-zoom-btn"
                  onClick={() => setZoomedImage(true)}
                  title="Inspect full resolution"
                >
                  <img src={selectedWork.mediaSrc} alt={selectedWork.title} />
                  <span className="detail-zoom-hint">[ INSPECT FULL FRAME ]</span>
                </button>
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

            <aside className="detail-panel">
              <div>
                <div className="detail-block-label">Project Type</div>
                <p className="detail-block-text">{selectedWork.typeLabel}</p>
              </div>
              <div>
                <div className="detail-block-label">Year</div>
                <p className="detail-block-text">{selectedWork.year}</p>
              </div>
              <div>
                <div className="detail-block-label">Description</div>
                <p className="detail-block-text">{selectedWork.description}</p>
              </div>
              <div>
                <div className="detail-block-label">Creative Process</div>
                <ol className="process-list">
                  {selectedWork.process.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>
              <div>
                <div className="detail-block-label">Tools</div>
                <div className="tag-list">
                  {selectedWork.tools.map((tool) => (
                    <span key={tool} className="tag-chip">
                      {tool}
                    </span>
                  ))}
                </div>
              </div>
              {selectedWork.projectUrl && (
                <div>
                  <div className="detail-block-label">External Link</div>
                  <a
                    href={selectedWork.projectUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="category-tab"
                  >
                    OPEN PROJECT URL
                  </a>
                </div>
              )}
              {selectedWork.isPlaceholderMeta && (
                <div className="placeholder-badge">
                  PLACEHOLDER METADATA — REAL MEDIA FROM SOURCE/
                </div>
              )}
            </aside>
          </div>
        </div>

        {zoomedImage && selectedWork.mediaType === 'image' && (
          <div
            className="image-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedWork.title} full view`}
            onClick={() => setZoomedImage(false)}
          >
            <img src={selectedWork.mediaSrc} alt={selectedWork.title} />
            <span className="lightbox-close">CLICK ANYWHERE TO CLOSE</span>
          </div>
        )}
      </section>
    );
  }

  return (
    <section ref={containerRef} className="editorial-overlay" aria-label="Portfolio Archive">
      <div className="editorial-inner">
        <div className="editorial-header">
          <div>
            <div className="editorial-eyebrow">ARCHIVE 001 // YASASHI</div>
            <h2 className="editorial-title">PORTFOLIO INDEX</h2>
          </div>

          <div className="category-tabs" role="tablist" aria-label="Work Categories">
            {CATEGORIES.map((cat) => {
              const count =
                cat === 'ALL'
                  ? PORTFOLIO_WORKS.length
                  : PORTFOLIO_WORKS.filter((w) => w.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={category === cat}
                  className={`category-tab ${category === cat ? 'is-active' : ''}`}
                  onClick={() => onSelectCategory(cat)}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>
        </div>

        <div className="works-grid">
          {filtered.map((work) => (
            <button
              key={work.id}
              type="button"
              className="work-card"
              onClick={() => onSelectWork(work.id)}
            >
              <div className="work-thumb">
                {work.mediaType === 'image' ? (
                  <img src={work.coverImage ?? work.mediaSrc} alt={work.title} loading="lazy" />
                ) : (
                  <VideoThumb src={work.mediaSrc} title={work.title} />
                )}
                <span className="work-badge">{work.category}</span>
                {work.mediaType === 'video' && <span className="work-media-kind">VIDEO</span>}
              </div>
              <div className="work-meta">
                <div className="work-meta-top">
                  <span>{work.typeLabel}</span>
                  <span>{work.year}</span>
                </div>
                <h3 className="work-title">{work.title}</h3>
                <p className="work-summary">{work.description}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
