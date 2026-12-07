import { useCallback, useEffect, useRef, useState } from 'react';
import { playCurtainTransition } from './animations/transitions';
import { cdAudioEngine } from './audio/cdAudioEngine';
import { soundEngine } from './audio/soundEngine';
import { MUSIC_TRACKS } from './data/music';
import { PROFILE_DATA, type BookChapterId, type DrawerDocumentId } from './data/profile';
import { type InteractiveTargetId } from './data/roomObjects';
import { PORTFOLIO_WORKS } from './data/works';
import type { MonitorScreenSnapshot, ViewportRect } from './scene3d/StudioScene';
import { ThreeRoomCanvas, type RoomSceneHandle } from './scene3d/ThreeRoomCanvas';
import { usePortfolioStore } from './state/usePortfolioStore';
import { AboutView } from './ui/AboutView';
import { CdPlayerUI } from './ui/CdPlayerUI';
import { CoffeeBarUI } from './ui/CoffeeBarUI';
import {
  ComputerPortalOverlay,
  type ComputerTransitionSpec,
} from './ui/ComputerPortalTransition';
import { CreditsView } from './ui/CreditsView';
import { FloatingPosterCard } from './ui/FloatingPosterCard';
import { HudNav } from './ui/HudNav';
import { MonitorScreenUI } from './ui/MonitorScreenUI';
import { OpenBookUI } from './ui/OpenBookUI';
import { PortfolioView } from './ui/PortfolioView';
import { TitleScreen } from './ui/TitleScreen';

export function App() {
  const store = usePortfolioStore();
  const roomRef = useRef<RoomSceneHandle | null>(null);
  const curtainRef = useRef<HTMLDivElement | null>(null);
  const noteTimerRef = useRef<number | null>(null);

  const [portalSpec, setPortalSpec] = useState<ComputerTransitionSpec | null>(null);
  const portalSeqRef = useRef(0);
  const [showCredits, setShowCredits] = useState(false);

  const [monitorRect, setMonitorRect] = useState<ViewportRect | null>(null);
  // Persisted Windows Desktop state so the 3D monitor always retains the last screen after exiting
  const [explorerOpen, setExplorerOpen] = useState(true);
  const [readmeOpen, setReadmeOpen] = useState(false);

  const showTransientNote = useCallback(
    (msg: string) => {
      store.setInteractionNote(msg);
      if (noteTimerRef.current !== null) {
        window.clearTimeout(noteTimerRef.current);
      }
      noteTimerRef.current = window.setTimeout(() => {
        store.setInteractionNote(null);
      }, 3200);
    },
    [store]
  );

  const { setCdTrackIndex } = store;

  useEffect(() => {
    cdAudioEngine.setOnAutoAdvance((nextIdx) => {
      setCdTrackIndex(nextIdx);
      roomRef.current?.setCdDeckState(nextIdx, true);
    });
  }, [setCdTrackIndex]);

  useEffect(() => {
    return () => {
      if (noteTimerRef.current !== null) {
        window.clearTimeout(noteTimerRef.current);
      }
      cdAudioEngine.stop();
    };
  }, []);

  useEffect(() => {
    const onResize = () => {
      if (roomRef.current && store.activeComputer) {
        setMonitorRect(roomRef.current.getMonitorRect());
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [store.activeComputer]);

  const handleToggleSound = useCallback(() => {
    const next = !store.soundEnabled;
    store.setSoundEnabled(next);
    soundEngine.setEnabled(next);
    cdAudioEngine.setMuted(!next);
    if (next) soundEngine.playHoverTick();
  }, [store]);

  const handleToggleCdPlay = useCallback(() => {
    soundEngine.unlockAndStartAmbience();
    const nextPlaying = !store.cdPlaying;
    soundEngine.playInteract(nextPlaying ? 'cd_insert' : 'cd_pause');
    roomRef.current?.pressCdButton('play');
    store.setCdPlaying(nextPlaying);
    cdAudioEngine.setMuted(!store.soundEnabled);
    if (nextPlaying) {
      cdAudioEngine.playTrack(store.cdTrackIndex, 240);
    } else {
      cdAudioEngine.pause();
    }
    roomRef.current?.setCdDeckState(store.cdTrackIndex, nextPlaying);
  }, [store]);

  const handleStepCdTrack = useCallback(
    (delta: number) => {
      soundEngine.unlockAndStartAmbience();
      soundEngine.playInteract('cd_button');
      roomRef.current?.pressCdButton(delta < 0 ? 'prev' : 'next');
      const len = MUSIC_TRACKS.length;
      const nextIdx = ((store.cdTrackIndex + delta) % len + len) % len;
      store.setCdTrackIndex(nextIdx);
      const shouldPlay = store.cdPlaying;
      cdAudioEngine.setMuted(!store.soundEnabled);
      cdAudioEngine.selectTrack(nextIdx, shouldPlay);
      roomRef.current?.setCdDeckState(nextIdx, shouldPlay);
    },
    [store]
  );

  const handleCloseCdPlayer = useCallback(async () => {
    soundEngine.playInteract('cd_button');
    store.setState('TRANSITION');
    store.setCdPlayerOpen(false);
    if (roomRef.current) {
      await roomRef.current.closeCdPlayer();
    }
    store.setState('EXPLORING');
  }, [store]);

  const handleBrewCoffee = useCallback(async () => {
    if (store.coffeePhase === 'brewing') return;
    soundEngine.unlockAndStartAmbience();
    if (store.coffeePhase === 'ready' || store.coffeePhase === 'drunk') {
      await roomRef.current?.resetCoffeeCup();
    }
    store.setState('TRANSITION');
    store.setCoffeePhase('brewing');
    soundEngine.playInteract('coffee_brew');
    try {
      await roomRef.current?.brewCoffee();
    } finally {
      store.setCoffeePhase('ready');
      store.setState('INTERACTING');
    }
  }, [store]);

  const handleDrinkCoffee = useCallback(async () => {
    if (store.coffeePhase !== 'ready') return;
    soundEngine.playInteract('coffee_sip');
    store.setState('TRANSITION');
    try {
      await roomRef.current?.drinkCoffee();
    } finally {
      store.setCoffeePhase('drunk');
      store.setState('INTERACTING');
    }
  }, [store]);

  const handleStandUpFromCoffeeBar = useCallback(async () => {
    soundEngine.playInteract('ui');
    store.setState('TRANSITION');
    store.setCoffeeBarOpen(false);
    if (roomRef.current) {
      await roomRef.current.standUpFromStool();
    }
    store.setState('EXPLORING');
  }, [store]);

  const handleAimChange = useCallback(
    (id: InteractiveTargetId | null) => {
      store.setAimedTarget(id);
      if (id) soundEngine.playHoverTick();
    },
    [store]
  );

  const handleSyncMonitorSnapshot = useCallback((snap: MonitorScreenSnapshot) => {
    roomRef.current?.updateMonitorScreen(snap);
  }, []);

  const handleExitMonitor = useCallback(async () => {
    // Freeze exact final Windows desktop state onto the 3D monitor texture before zooming out
    roomRef.current?.updateMonitorScreen({
      category: store.portfolioCategory,
      selectedWorkId: store.selectedWorkId,
      explorerOpen,
      readmeOpen,
    });
    store.setState('TRANSITION');
    store.setActiveComputer(false);
    setMonitorRect(null);
    try {
      await roomRef.current?.exitComputerFocus();
    } finally {
      store.setOriginSurface('room');
      store.setState('EXPLORING');
    }
  }, [explorerOpen, readmeOpen, store]);

  const handleExpandMonitorFullscreen = useCallback(() => {
    const rect = roomRef.current?.getMonitorRect() ?? {
      x: 0,
      y: 0,
      width: window.innerWidth,
      height: window.innerHeight,
    };
    store.setState('TRANSITION');
    store.setActiveComputer(false);
    setMonitorRect(null);
    portalSeqRef.current += 1;
    setPortalSpec({
      id: portalSeqRef.current,
      direction: 'expand',
      rect,
      onComplete: () => {
        setPortalSpec(null);
        store.setState(store.selectedWorkId ? 'PROJECT_DETAIL' : 'PORTFOLIO');
      },
    });
  }, [store]);

  const handleCollapseFullscreenBackToMonitor = useCallback(() => {
    const rect = roomRef.current?.getMonitorRect() ?? {
      x: 0,
      y: 0,
      width: window.innerWidth,
      height: window.innerHeight,
    };
    store.setState('TRANSITION');
    portalSeqRef.current += 1;
    setPortalSpec({
      id: portalSeqRef.current,
      direction: 'collapse',
      rect,
      onComplete: () => {
        setPortalSpec(null);
        setMonitorRect(roomRef.current?.getMonitorRect() ?? rect);
        store.setActiveComputer(true);
        store.setState('INTERACTING');
      },
    });
  }, [store]);

  const handleReturnFromPosterToRoom = useCallback(async () => {
    const workId = store.activePosterId;
    store.setState('TRANSITION');
    store.setSelectedWorkId(null);
    if (workId && roomRef.current) {
      await roomRef.current.returnPoster(workId);
    }
    store.setActivePosterId(null);
    store.setOriginSurface('room');
    store.setState('EXPLORING');
  }, [store]);

  const handleReturnFromBookToRoom = useCallback(async () => {
    const bookId = store.activeBookId;
    store.setState('TRANSITION');
    if (bookId && roomRef.current) {
      await roomRef.current.returnBook(bookId);
    }
    store.setActiveBookId(null);
    store.setOriginSurface('room');
    store.setState('EXPLORING');
  }, [store]);

  const handleReturnDocToDrawer = useCallback(async () => {
    const docId = store.liftedDocId;
    store.setState('TRANSITION');
    if (docId && roomRef.current) {
      await roomRef.current.returnDocument(docId);
    }
    store.setLiftedDocId(null);
    store.setState('INTERACTING');
  }, [store]);

  const handleCloseDrawer = useCallback(async () => {
    const docId = store.liftedDocId;
    store.setState('TRANSITION');
    if (docId && roomRef.current) {
      await roomRef.current.returnDocument(docId);
      store.setLiftedDocId(null);
    }
    store.setDrawerOpen(false);
    if (roomRef.current) {
      await roomRef.current.closeDrawer();
    }
    store.setState('EXPLORING');
  }, [store]);

  const handleDownloadPlaceholderCv = useCallback(() => {
    const content = [
      `THE LOST GAME — ${PROFILE_DATA.fullName}`,
      `Location: ${PROFILE_DATA.location}`,
      `Focus: ${PROFILE_DATA.tagline}`,
      '',
      'BIOGRAPHY [PLACEHOLDER]',
      PROFILE_DATA.bio,
      '',
      'EXPERIENCE [PLACEHOLDER]',
      ...PROFILE_DATA.experience.map(
        (e) => `${e.period} | ${e.role} @ ${e.organization}\n  ${e.summary}`
      ),
      '',
      'SKILLS [PLACEHOLDER]',
      ...PROFILE_DATA.skills.map((s) => `${s.group}: ${s.items.join(', ')}`),
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'YASASHI_CV_PLACEHOLDER.txt';
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const handleReturnToRoom = useCallback(async () => {
    soundEngine.playInteract('ui');

    if (store.activeComputer) {
      await handleExitMonitor();
      return;
    }

    if (store.state === 'PROJECT_DETAIL' || store.state === 'PORTFOLIO') {
      if (store.originSurface === 'computer') {
        const rect = roomRef.current?.getMonitorRect() ?? {
          x: 0,
          y: 0,
          width: window.innerWidth,
          height: window.innerHeight,
        };
        store.setState('TRANSITION');
        portalSeqRef.current += 1;
        setPortalSpec({
          id: portalSeqRef.current,
          direction: 'collapse',
          rect,
          onComplete: async () => {
            setPortalSpec(null);
            await handleExitMonitor();
          },
        });
        return;
      }
      if (store.originSurface === 'poster_wall' && store.activePosterId) {
        await handleReturnFromPosterToRoom();
        return;
      }
      store.setSelectedWorkId(null);
      store.setState('EXPLORING');
      return;
    }

    if (store.state === 'ABOUT' || store.activeBookId) {
      if (store.activeBookId) {
        await handleReturnFromBookToRoom();
        return;
      }
      store.setState('EXPLORING');
      return;
    }

    if (store.state === 'CV' || store.drawerOpen) {
      await handleCloseDrawer();
      return;
    }

    if (store.cdPlayerOpen) {
      await handleCloseCdPlayer();
      return;
    }

    if (store.coffeeBarOpen) {
      await handleStandUpFromCoffeeBar();
    }
  }, [
    handleCloseCdPlayer,
    handleCloseDrawer,
    handleExitMonitor,
    handleReturnFromBookToRoom,
    handleReturnFromPosterToRoom,
    handleStandUpFromCoffeeBar,
    store,
  ]);

  const handleEscape = useCallback(() => {
    if (showCredits) {
      setShowCredits(false);
      return;
    }
    if (store.state === 'TRANSITION') return;

    if (store.activeComputer) {
      if (store.selectedWorkId) {
        store.setSelectedWorkId(null);
      } else {
        void handleExitMonitor();
      }
      return;
    }

    if (store.state === 'PROJECT_DETAIL') {
      if (store.originSurface === 'poster_wall') {
        store.setSelectedWorkId(null);
        store.setState('INTERACTING');
      } else {
        store.setSelectedWorkId(null);
        store.setState('PORTFOLIO');
      }
      return;
    }

    if (store.state === 'PORTFOLIO') {
      if (store.originSurface === 'computer') {
        handleCollapseFullscreenBackToMonitor();
      } else if (store.originSurface === 'title') {
        store.exitToTitle();
      } else {
        store.setState('EXPLORING');
      }
      return;
    }

    if (store.state === 'ABOUT') {
      if (store.originSurface === 'title') {
        store.exitToTitle();
      } else {
        store.setState('EXPLORING');
      }
      return;
    }

    if (store.state === 'CV') {
      void handleReturnDocToDrawer();
      return;
    }

    if (store.state === 'INTERACTING') {
      if (store.activeBookId) {
        void handleReturnFromBookToRoom();
      } else if (store.activePosterId) {
        void handleReturnFromPosterToRoom();
      } else if (store.drawerOpen) {
        void handleCloseDrawer();
      } else if (store.cdPlayerOpen) {
        void handleCloseCdPlayer();
      } else if (store.coffeeBarOpen && store.coffeePhase !== 'brewing') {
        void handleStandUpFromCoffeeBar();
      }
    }
  }, [
    handleCloseCdPlayer,
    handleCloseDrawer,
    handleCollapseFullscreenBackToMonitor,
    handleExitMonitor,
    handleReturnDocToDrawer,
    handleReturnFromBookToRoom,
    handleReturnFromPosterToRoom,
    handleStandUpFromCoffeeBar,
    showCredits,
    store,
  ]);

  useEffect(() => {
    store.registerEscapeHandler(handleEscape);
  }, [handleEscape, store]);

  const handleRoomInteract = useCallback(
    async (id: InteractiveTargetId) => {
      if (store.state === 'TRANSITION') return;
      soundEngine.unlockAndStartAmbience();

      if (id === 'computer') {
        soundEngine.playInteract('crt');
        store.setState('TRANSITION');
        store.setOriginSurface('computer');
        roomRef.current?.releasePointerLock();
        const rect = (await roomRef.current?.enterComputerFocus()) ?? {
          x: window.innerWidth * 0.16,
          y: window.innerHeight * 0.16,
          width: window.innerWidth * 0.68,
          height: window.innerHeight * 0.68,
        };
        setMonitorRect(rect);
        // Preserves previous category, selectedWorkId, explorerOpen, and readmeOpen!
        store.setActiveComputer(true);
        store.setState('INTERACTING');
        return;
      }

      if (id.startsWith('poster:')) {
        const workId = id.slice('poster:'.length);
        soundEngine.playInteract('poster');
        store.setState('TRANSITION');
        store.setActivePosterId(workId);
        store.setOriginSurface('poster_wall');
        roomRef.current?.releasePointerLock();
        await roomRef.current?.inspectPoster(workId);
        store.setState('INTERACTING');
        return;
      }

      if (id.startsWith('book:')) {
        const chapterId = id.slice('book:'.length) as BookChapterId;
        soundEngine.playInteract('poster');
        store.setState('TRANSITION');
        store.setActiveBookId(chapterId);
        store.setActiveBook(chapterId);
        store.setOriginSurface('room');
        roomRef.current?.releasePointerLock();
        await roomRef.current?.openBook(chapterId);
        store.setState('INTERACTING');
        return;
      }

      if (id === 'drawer') {
        soundEngine.playInteract('drawer');
        if (store.drawerOpen) {
          await handleCloseDrawer();
        } else {
          store.setState('TRANSITION');
          store.setDrawerOpen(true);
          roomRef.current?.releasePointerLock();
          await roomRef.current?.openDrawer();
          store.setState('INTERACTING');
        }
        return;
      }

      if (id.startsWith('doc:')) {
        const docId = id.slice('doc:'.length) as DrawerDocumentId;
        soundEngine.playInteract('poster');
        store.setState('TRANSITION');
        store.setActiveDoc(docId);
        store.setLiftedDocId(docId);
        roomRef.current?.releasePointerLock();
        await roomRef.current?.liftDocument(docId);
        store.setState('CV');
        return;
      }

      if (id === 'cd_player') {
        soundEngine.playInteract('cd_button');
        store.setState('TRANSITION');
        store.setCdPlayerOpen(true);
        roomRef.current?.releasePointerLock();
        await roomRef.current?.openCdPlayer();
        store.setState('INTERACTING');
        return;
      }

      if (id === 'cd:prev') {
        handleStepCdTrack(-1);
        return;
      }

      if (id === 'cd:play') {
        handleToggleCdPlay();
        return;
      }

      if (id === 'cd:next') {
        handleStepCdTrack(1);
        return;
      }

      if (id === 'stool') {
        soundEngine.playInteract('ui');
        store.setState('TRANSITION');
        store.setCoffeeBarOpen(true);
        roomRef.current?.releasePointerLock();
        await roomRef.current?.sitOnStool();
        store.setState('INTERACTING');
        return;
      }

      if (id === 'coffee_machine') {
        if (!store.coffeeBarOpen) {
          soundEngine.playInteract('ui');
          store.setState('TRANSITION');
          store.setCoffeeBarOpen(true);
          roomRef.current?.releasePointerLock();
          await roomRef.current?.sitOnStool();
        }
        await handleBrewCoffee();
        return;
      }

      if (id === 'lamp') {
        soundEngine.playInteract('ui');
        const nextLamp = roomRef.current?.toggleLamp() ?? true;
        store.setLampOn(nextLamp);
        showTransientNote(
          nextLamp ? 'DESK LAMP — Warm task light switched ON.' : 'DESK LAMP — Switched OFF.'
        );
        return;
      }

      if (id === 'window') {
        soundEngine.playInteract('window');
        const storm = roomRef.current?.toggleWindow() ?? false;
        store.setWindowStormMode(storm);
        soundEngine.setRainMood(storm ? 1 : 0);
        showTransientNote(
          storm
            ? 'WINDOW — Rain intensifies; violet dusk settles outside.'
            : 'WINDOW — Quiet night rain resumes.'
        );
        return;
      }

      if (id === 'door') {
        soundEngine.playInteract('door');
        roomRef.current?.pulseDoor();
        showTransientNote('STUDIO DOOR — Latched. Unlocks in Phase 4.');
      }
    },
    [
      handleBrewCoffee,
      handleCloseDrawer,
      handleStepCdTrack,
      handleToggleCdPlay,
      showTransientNote,
      store,
    ]
  );

  const transitionCurtain = (fn: () => void) => {
    soundEngine.unlockAndStartAmbience();
    soundEngine.playInteract('ui');
    playCurtainTransition(curtainRef.current, fn);
  };

  const activePosterWork = store.activePosterId
    ? PORTFOLIO_WORKS.find((w) => w.id === store.activePosterId)
    : undefined;

  const inspectTarget =
    store.state === 'INTERACTING' && store.activePosterId
      ? ({ kind: 'poster', id: store.activePosterId } as const)
      : store.state === 'CV' && store.liftedDocId
        ? ({ kind: 'doc', id: store.liftedDocId } as const)
        : null;

  const focusDimActive = Boolean(
    (store.state === 'INTERACTING' && (store.activePosterId || store.activeBookId)) ||
      (store.state === 'CV' && store.liftedDocId)
  );

  const canvasPaused =
    store.state !== 'EXPLORING' &&
    !(
      store.state === 'INTERACTING' &&
      ((store.drawerOpen && !store.liftedDocId) ||
        store.cdPlayerOpen ||
        (store.coffeeBarOpen && store.coffeePhase !== 'brewing'))
    );

  const filterMode =
    store.state === 'EXPLORING'
      ? 'room'
      : store.state === 'INTERACTING' && store.drawerOpen && !store.liftedDocId
        ? 'drawer_only'
        : store.state === 'INTERACTING' && store.cdPlayerOpen
          ? 'cd_only'
          : store.state === 'INTERACTING' && store.coffeeBarOpen && store.coffeePhase !== 'brewing'
            ? 'bar_only'
            : 'none';

  return (
    <div className="app-shell">
      {store.state !== 'TITLE' && (
        <>
          <ThreeRoomCanvas
            ref={roomRef}
            paused={canvasPaused}
            disableLook={store.drawerOpen || store.cdPlayerOpen || store.coffeeBarOpen}
            focusDim={focusDimActive}
            filterMode={filterMode}
            inspectTarget={inspectTarget}
            onAimChange={handleAimChange}
            onInteract={(id) => void handleRoomInteract(id)}
            onLockChange={store.setPointerLocked}
          />
          <div className="atmosphere-veil" aria-hidden="true" />
          <HudNav
            state={store.state}
            aimedTarget={store.aimedTarget}
            pointerLocked={store.pointerLocked}
            drawerOpen={store.drawerOpen}
            cdPlayerOpen={store.cdPlayerOpen}
            coffeeBarOpen={store.coffeeBarOpen}
            activeComputer={store.activeComputer}
            activePoster={Boolean(store.activePosterId)}
            activeBook={Boolean(store.activeBookId)}
            soundEnabled={store.soundEnabled}
            interactionNote={store.interactionNote}
            onToggleSound={handleToggleSound}
            onReturnToRoom={() => void handleReturnToRoom()}
            onExitToTitle={() => {
              soundEngine.playInteract('ui');
              cdAudioEngine.stop();
              setShowCredits(false);
              setMonitorRect(null);
              store.exitToTitle();
            }}
          />
        </>
      )}

      {/* Windows Desktop OS Inside 3D Monitor */}
      {store.state === 'INTERACTING' && store.activeComputer && monitorRect && (
        <MonitorScreenUI
          rect={monitorRect}
          category={store.portfolioCategory}
          selectedWorkId={store.selectedWorkId}
          explorerOpen={explorerOpen}
          readmeOpen={readmeOpen}
          onSyncSnapshot={handleSyncMonitorSnapshot}
          onSelectCategory={store.setPortfolioCategory}
          onSelectWork={store.setSelectedWorkId}
          onSetExplorerOpen={setExplorerOpen}
          onSetReadmeOpen={setReadmeOpen}
          onExpandFullscreen={handleExpandMonitorFullscreen}
          onExitMonitor={() => void handleExitMonitor()}
        />
      )}

      {/* Compact Control Strip Below Real 3D Open Book */}
      {store.state === 'INTERACTING' && store.activeBookId && (
        <OpenBookUI
          activeChapter={store.activeBook}
          onSelectChapter={(chapterId) => {
            soundEngine.playInteract('poster');
            store.setActiveBook(chapterId);
            if (store.activeBookId) {
              roomRef.current?.setBookChapter(store.activeBookId, chapterId);
            }
          }}
          onCloseBook={() => void handleReturnFromBookToRoom()}
        />
      )}

      {/* Compact Control Strip Below 3D Inspectable Poster */}
      {store.state === 'INTERACTING' && activePosterWork && (
        <FloatingPosterCard
          work={activePosterWork}
          onExpandFull={() => store.openProjectDetail(activePosterWork.id, 'poster_wall')}
          onReturnToWall={() => void handleReturnFromPosterToRoom()}
        />
      )}

      {/* Minimal Close Trigger When Drawer Is Open */}
      {store.state === 'INTERACTING' && store.drawerOpen && !store.liftedDocId && (
        <div className="minimal-inspect-strip" role="dialog" aria-label="Archive Drawer Open">
          <div className="minimal-strip-row">
            <span className="minimal-strip-title">
              DRAWER OPEN <span className="minimal-strip-sub">· CLICK A COLLECTOR CARD</span>
            </span>
            <button
              type="button"
              className="minimal-strip-btn is-accent"
              onClick={() => void handleCloseDrawer()}
            >
              CLOSE DRAWER
            </button>
          </div>
        </div>
      )}

      {/* Minimal Transport Controls for Tabletop CD Player */}
      {store.state === 'INTERACTING' && store.cdPlayerOpen && (
        <CdPlayerUI
          trackIndex={store.cdTrackIndex}
          isPlaying={store.cdPlaying}
          onTogglePlay={handleToggleCdPlay}
          onPrevTrack={() => handleStepCdTrack(-1)}
          onNextTrack={() => handleStepCdTrack(1)}
          onCloseDeck={() => void handleCloseCdPlayer()}
        />
      )}

      {/* Minimal Control Strip While Seated at Coffee & Drinking Bar */}
      {(store.state === 'INTERACTING' || store.state === 'TRANSITION') && store.coffeeBarOpen && (
        <CoffeeBarUI
          phase={store.coffeePhase}
          onBrewCoffee={() => void handleBrewCoffee()}
          onDrinkCoffee={() => void handleDrinkCoffee()}
          onStandUp={() => void handleStandUpFromCoffeeBar()}
        />
      )}

      {/* Minimal Action Strip Below Physical 3D Lifted Drawer Document Card */}
      {store.state === 'CV' && store.liftedDocId && (
        <div className="minimal-inspect-strip" role="dialog" aria-label={store.liftedDocId}>
          <div className="minimal-strip-row">
            <span className="minimal-strip-title">
              {store.liftedDocId === 'cv'
                ? 'CV.pdf'
                : store.liftedDocId === 'skills'
                  ? 'SKILLS.txt'
                  : 'EXPERIENCE.log'}
              <span className="minimal-strip-sub"> · DRAG TO TILT 3D · SCROLL ZOOM</span>
            </span>
            <div className="minimal-strip-actions">
              {store.liftedDocId === 'cv' && (
                <button
                  type="button"
                  className="minimal-strip-btn"
                  onClick={handleDownloadPlaceholderCv}
                >
                  DOWNLOAD CV
                </button>
              )}
              <button
                type="button"
                className="minimal-strip-btn"
                onClick={() => void handleReturnDocToDrawer()}
              >
                RETURN TO DRAWER
              </button>
              <button
                type="button"
                className="minimal-strip-btn is-accent"
                onClick={() => void handleCloseDrawer()}
              >
                CLOSE DRAWER
              </button>
            </div>
          </div>
        </div>
      )}

      {store.state === 'TITLE' && !showCredits && (
        <TitleScreen
          onEnterRoom={() => transitionCurtain(store.enterRoom)}
          onViewPortfolio={() => {
            soundEngine.unlockAndStartAmbience();
            soundEngine.playInteract('ui');
            store.openPortfolioFromHud('ALL', 'title');
          }}
          onAbout={() => {
            soundEngine.unlockAndStartAmbience();
            soundEngine.playInteract('ui');
            store.openAboutFromHud('about', 'title');
          }}
          onCredits={() => {
            soundEngine.unlockAndStartAmbience();
            soundEngine.playInteract('ui');
            setShowCredits(true);
          }}
        />
      )}

      {showCredits && (
        <CreditsView
          onBack={() => setShowCredits(false)}
          onEnterRoom={() => {
            setShowCredits(false);
            transitionCurtain(store.enterRoom);
          }}
        />
      )}

      {(store.state === 'PORTFOLIO' || store.state === 'PROJECT_DETAIL') && (
        <PortfolioView
          mode={store.state}
          category={store.portfolioCategory}
          selectedWorkId={store.selectedWorkId}
          onSelectCategory={store.setPortfolioCategory}
          onSelectWork={(workId) => store.openProjectDetail(workId)}
          onBackToIndex={() => {
            store.setSelectedWorkId(null);
            store.setState('PORTFOLIO');
          }}
          onReturnToRoom={() => void handleReturnToRoom()}
        />
      )}

      {store.state === 'ABOUT' && (
        <AboutView
          activeChapter={store.activeBook}
          onSelectChapter={store.setActiveBook}
          onReturnToRoom={() => void handleReturnToRoom()}
        />
      )}

      <ComputerPortalOverlay spec={portalSpec} />
      <div ref={curtainRef} className="transition-curtain" aria-hidden="true" />
    </div>
  );
}
export default App;
