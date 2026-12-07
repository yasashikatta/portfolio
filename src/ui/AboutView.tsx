import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import {
  BOOK_CHAPTERS,
  BOOK_CHAPTER_LIST,
  type BookChapterId,
} from '../data/profile';

interface AboutViewProps {
  activeChapter: BookChapterId;
  onSelectChapter: (id: BookChapterId) => void;
  onReturnToRoom: () => void;
}

export function AboutView({
  activeChapter,
  onSelectChapter,
  onReturnToRoom,
}: AboutViewProps) {
  const rootRef = useRef<HTMLElement | null>(null);
  const chapter = BOOK_CHAPTERS[activeChapter];

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.dossier-card',
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.3, stagger: 0.04, ease: 'power2.out' }
      );
    }, el);
    return () => ctx.revert();
  }, [activeChapter]);

  return (
    <section ref={rootRef} className="editorial-overlay" aria-label="Bookshelf Dossier">
      <div className="editorial-inner">
        <div className="editorial-header">
          <div>
            <div className="editorial-eyebrow">{chapter.eyebrow}</div>
            <h2 className="editorial-title">{chapter.title}</h2>
          </div>

          <div className="category-tabs">
            {BOOK_CHAPTER_LIST.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`category-tab ${activeChapter === item.id ? 'is-active' : ''}`}
                onClick={() => onSelectChapter(item.id)}
              >
                {item.title}
              </button>
            ))}
            <button type="button" className="category-tab" onClick={onReturnToRoom}>
              RETURN TO ROOM
            </button>
          </div>
        </div>

        <div className="dossier-grid">
          <article className="dossier-card dossier-wide">
            <h3>CHAPTER CONTENT</h3>
            {chapter.body.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
            {chapter.isPlaceholder && (
              <div className="placeholder-badge">
                PLACEHOLDER CONTENT — EDIT IN SRC/DATA/PROFILE.TS
              </div>
            )}
          </article>

          <article className="dossier-card dossier-wide">
            <h3>NOTES &amp; INDEX</h3>
            <div className="tag-list">
              {chapter.highlights.map((note, idx) => (
                <span key={idx} className="tag-chip">
                  {note}
                </span>
              ))}
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
