import {
  BOOK_CHAPTERS,
  BOOK_CHAPTER_LIST,
  type BookChapterId,
} from '../data/profile';

interface OpenBookUIProps {
  activeChapter: BookChapterId;
  onSelectChapter: (id: BookChapterId) => void;
  onCloseBook: () => void;
}

/**
 * Compact minimal chapter control strip positioned below the zoomed 3D open hardcover book.
 */
export function OpenBookUI({
  activeChapter,
  onSelectChapter,
  onCloseBook,
}: OpenBookUIProps) {
  const idx = BOOK_CHAPTER_LIST.findIndex((c) => c.id === activeChapter);
  const chapter = BOOK_CHAPTERS[activeChapter];

  const stepChapter = (delta: number) => {
    const nextIdx = (idx + delta + BOOK_CHAPTER_LIST.length) % BOOK_CHAPTER_LIST.length;
    onSelectChapter(BOOK_CHAPTER_LIST[nextIdx].id);
  };

  return (
    <div className="minimal-inspect-strip" role="dialog" aria-label={`Reading: ${chapter.title}`}>
      <div className="minimal-strip-row">
        <div className="minimal-strip-actions">
          <button
            type="button"
            className="minimal-strip-btn"
            onClick={() => stepChapter(-1)}
            aria-label="Previous chapter"
          >
            &lt;
          </button>
          <span className="minimal-strip-title">
            {chapter.title}{' '}
            <span className="minimal-strip-sub">
              ({idx + 1}/{BOOK_CHAPTER_LIST.length})
            </span>
          </span>
          <button
            type="button"
            className="minimal-strip-btn"
            onClick={() => stepChapter(1)}
            aria-label="Next chapter"
          >
            &gt;
          </button>
        </div>

        <button
          type="button"
          className="minimal-strip-btn is-accent"
          onClick={onCloseBook}
        >
          CLOSE BOOK
        </button>
      </div>
    </div>
  );
}
