import { useEffect, useState } from 'react';
import { cdAudioEngine, type CdPlaybackTelemetry } from '../audio/cdAudioEngine';
import { MUSIC_TRACKS } from '../data/music';

interface CdPlayerUIProps {
  trackIndex: number;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onCloseDeck: () => void;
}

/**
 * Minimal bottom strip for the physical 3D CD deck on top of the drawer cabinet.
 * Supports toggling playback and switching MP3 tracks from /source/Music/.
 */
export function CdPlayerUI({
  trackIndex,
  isPlaying,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  onCloseDeck,
}: CdPlayerUIProps) {
  const track = MUSIC_TRACKS[trackIndex] ?? MUSIC_TRACKS[0];
  const [telemetry, setTelemetry] = useState<CdPlaybackTelemetry>(() =>
    cdAudioEngine.getTelemetry()
  );

  useEffect(() => {
    setTelemetry(cdAudioEngine.getTelemetry());
    const id = window.setInterval(() => {
      setTelemetry(cdAudioEngine.getTelemetry());
    }, 200);
    return () => window.clearInterval(id);
  }, [trackIndex, isPlaying]);

  return (
    <div
      className="minimal-inspect-strip is-cd-deck"
      role="dialog"
      aria-label="CD Player Deck"
      data-audio-paused={telemetry.paused ? '1' : '0'}
      data-audio-time={telemetry.currentTime.toFixed(2)}
      data-audio-error={telemetry.error ?? ''}
    >
      <div className="minimal-strip-row">
        <div className="cd-strip-meta">
          <img
            src={track.coverSrc}
            alt={`${track.artist} — ${track.title}`}
            className={`cd-strip-thumb ${isPlaying ? 'is-spinning' : ''}`}
          />
          <div className="cd-strip-text">
            <span className="minimal-strip-title">
              {track.title}
              <span className="minimal-strip-sub"> · {track.artist}</span>
            </span>
            <span className="cd-strip-status">
              {isPlaying ? 'PLAYING' : 'STANDBY'} · 0{trackIndex + 1} / 0{MUSIC_TRACKS.length}
            </span>
          </div>
        </div>

        <div className="minimal-strip-actions">
          <button
            type="button"
            className="minimal-strip-btn"
            onClick={onPrevTrack}
            aria-label="Previous track"
          >
            PREV
          </button>
          <button
            type="button"
            className="minimal-strip-btn is-accent"
            onClick={onTogglePlay}
          >
            {isPlaying ? 'PAUSE' : 'PLAY'}
          </button>
          <button
            type="button"
            className="minimal-strip-btn"
            onClick={onNextTrack}
            aria-label="Next track"
          >
            NEXT
          </button>
          <button
            type="button"
            className="minimal-strip-btn"
            onClick={onCloseDeck}
          >
            CLOSE DECK
          </button>
        </div>
      </div>
    </div>
  );
}
