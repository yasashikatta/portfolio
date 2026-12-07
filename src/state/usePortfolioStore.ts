import { useCallback, useEffect, useRef, useState } from 'react';
import type { BookChapterId, DrawerDocumentId } from '../data/profile';
import type { InteractiveTargetId } from '../data/roomObjects';
import type { PortfolioCategory } from '../data/works';

/**
 * Explicit state machine per Phase 2 Section 8.
 * TITLE represents the entry screen prior to entering ROOM_001.
 */
export type InteractionState =
  | 'TITLE'
  | 'EXPLORING'
  | 'INTERACTING'
  | 'PORTFOLIO'
  | 'PROJECT_DETAIL'
  | 'ABOUT'
  | 'CV'
  | 'TRANSITION';

export type OriginSurface = 'room' | 'title' | 'computer' | 'poster_wall';

export function usePortfolioStore() {
  const [state, setState] = useState<InteractionState>('TITLE');
  const [originSurface, setOriginSurface] = useState<OriginSurface>('title');

  const [portfolioCategory, setPortfolioCategory] = useState<PortfolioCategory | 'ALL'>('ALL');
  const [selectedWorkId, setSelectedWorkId] = useState<string | null>(null);
  const [activeBook, setActiveBook] = useState<BookChapterId>('about');
  const [activeDoc, setActiveDoc] = useState<DrawerDocumentId>('cv');

  const [aimedTarget, setAimedTarget] = useState<InteractiveTargetId | null>(null);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeComputer, setActiveComputer] = useState(false);
  const [activePosterId, setActivePosterId] = useState<string | null>(null);
  const [activeBookId, setActiveBookId] = useState<BookChapterId | null>(null);
  const [liftedDocId, setLiftedDocId] = useState<DrawerDocumentId | null>(null);
  const [cdPlayerOpen, setCdPlayerOpen] = useState(false);
  const [cdPlaying, setCdPlaying] = useState(false);
  const [cdTrackIndex, setCdTrackIndex] = useState(0);
  const [lampOn, setLampOn] = useState(true);
  const [coffeeBarOpen, setCoffeeBarOpen] = useState(false);
  const [windowStormMode, setWindowStormMode] = useState(false);

  const [interactionNote, setInteractionNote] = useState<string | null>(null);

  const enterRoom = useCallback(() => {
    setSelectedWorkId(null);
    setActiveComputer(false);
    setActivePosterId(null);
    setActiveBookId(null);
    setLiftedDocId(null);
    setCdPlayerOpen(false);
    setCoffeeBarOpen(false);
    setDrawerOpen(false);
    setInteractionNote(null);
    setOriginSurface('room');
    setState('EXPLORING');
  }, []);

  const openPortfolioFromHud = useCallback(
    (category: PortfolioCategory | 'ALL' = 'ALL', from: OriginSurface = 'room') => {
      setOriginSurface(from);
      setPortfolioCategory(category);
      setSelectedWorkId(null);
      setState('PORTFOLIO');
    },
    []
  );

  const openAboutFromHud = useCallback(
    (chapter: BookChapterId = 'about', from: OriginSurface = 'room') => {
      setOriginSurface(from);
      setActiveBook(chapter);
      setState('ABOUT');
    },
    []
  );

  const openProjectDetail = useCallback(
    (workId: string, from: OriginSurface = originSurface) => {
      setOriginSurface(from);
      setSelectedWorkId(workId);
      setState('PROJECT_DETAIL');
    },
    [originSurface]
  );

  const exitToTitle = useCallback(() => {
    setSelectedWorkId(null);
    setActiveComputer(false);
    setActivePosterId(null);
    setActiveBookId(null);
    setLiftedDocId(null);
    setCdPlayerOpen(false);
    setCdPlaying(false);
    setCoffeeBarOpen(false);
    setDrawerOpen(false);
    setAimedTarget(null);
    setInteractionNote(null);
    setOriginSurface('title');
    setState('TITLE');
  }, []);

  // Store Escape callback in a ref so registering it never triggers React re-renders
  const escapeHandlerRef = useRef<(() => void) | null>(null);
  const registerEscapeHandler = useCallback((fn: () => void) => {
    escapeHandlerRef.current = fn;
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && escapeHandlerRef.current) {
        escapeHandlerRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return {
    state,
    setState,
    originSurface,
    setOriginSurface,
    portfolioCategory,
    setPortfolioCategory,
    selectedWorkId,
    setSelectedWorkId,
    activeBook,
    setActiveBook,
    activeDoc,
    setActiveDoc,
    aimedTarget,
    setAimedTarget,
    pointerLocked,
    setPointerLocked,
    soundEnabled,
    setSoundEnabled,
    drawerOpen,
    setDrawerOpen,
    activeComputer,
    setActiveComputer,
    activePosterId,
    setActivePosterId,
    activeBookId,
    setActiveBookId,
    liftedDocId,
    setLiftedDocId,
    cdPlayerOpen,
    setCdPlayerOpen,
    cdPlaying,
    setCdPlaying,
    cdTrackIndex,
    setCdTrackIndex,
    lampOn,
    setLampOn,
    coffeeBarOpen,
    setCoffeeBarOpen,
    windowStormMode,
    setWindowStormMode,
    interactionNote,
    setInteractionNote,
    enterRoom,
    openPortfolioFromHud,
    openAboutFromHud,
    openProjectDetail,
    exitToTitle,
    registerEscapeHandler,
  };
}
