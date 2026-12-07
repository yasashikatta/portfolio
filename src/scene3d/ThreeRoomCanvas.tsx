import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import type { BookChapterId, DrawerDocumentId } from '../data/profile';
import type { InteractiveTargetId } from '../data/roomObjects';
import { InteractionRaycaster, type RaycastFilterMode } from './InteractionRaycaster';
import { type CameraOrientation, SeatedCameraController } from './SeatedCameraController';
import {
  type MonitorScreenSnapshot,
  StudioScene,
  type ViewportRect,
} from './StudioScene';

export interface InspectTarget {
  kind: 'poster' | 'doc';
  id: string;
}

export interface RoomSceneHandle {
  getMonitorRect: () => ViewportRect;
  updateMonitorScreen: (snap: MonitorScreenSnapshot) => void;
  enterComputerFocus: () => Promise<ViewportRect>;
  exitComputerFocus: () => Promise<void>;
  inspectPoster: (workId: string) => Promise<void>;
  returnPoster: (workId: string) => Promise<void>;
  openBook: (chapterId: BookChapterId) => Promise<void>;
  setBookChapter: (openBookId: BookChapterId, displayChapterId: BookChapterId) => void;
  returnBook: (chapterId: BookChapterId) => Promise<void>;
  openDrawer: () => Promise<void>;
  closeDrawer: () => Promise<void>;
  liftDocument: (docId: DrawerDocumentId) => Promise<void>;
  returnDocument: (docId: DrawerDocumentId) => Promise<void>;
  openCdPlayer: () => Promise<void>;
  closeCdPlayer: () => Promise<void>;
  setCdDeckState: (trackIndex: number, isPlaying: boolean) => void;
  pressCdButton: (btn: 'prev' | 'play' | 'next') => void;
  sitOnStool: () => Promise<void>;
  standUpFromStool: () => Promise<void>;
  toggleLamp: () => boolean;
  toggleWindow: () => boolean;
  pulseDoor: () => void;
  releasePointerLock: () => void;
}

interface ThreeRoomCanvasProps {
  paused: boolean;
  disableLook?: boolean;
  focusDim?: boolean;
  filterMode: RaycastFilterMode;
  inspectTarget: InspectTarget | null;
  onAimChange: (id: InteractiveTargetId | null) => void;
  onInteract: (id: InteractiveTargetId) => void;
  onLockChange: (locked: boolean) => void;
}

export const ThreeRoomCanvas = forwardRef<RoomSceneHandle, ThreeRoomCanvasProps>(
  function ThreeRoomCanvas(
    {
      paused,
      disableLook = false,
      focusDim = false,
      filterMode,
      inspectTarget,
      onAimChange,
      onInteract,
      onLockChange,
    },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const pausedRef = useRef(paused);
    const disableLookRef = useRef(disableLook);
    const focusDimRef = useRef(focusDim);
    const inspectTargetRef = useRef<InspectTarget | null>(inspectTarget);
    const onAimChangeRef = useRef(onAimChange);
    const onInteractRef = useRef(onInteract);
    const onLockChangeRef = useRef(onLockChange);

    const controllerRef = useRef<SeatedCameraController | null>(null);
    const studioRef = useRef<StudioScene | null>(null);
    const raycasterRef = useRef<InteractionRaycaster | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const rendererDomRef = useRef<HTMLCanvasElement | null>(null);
    const savedOrientationRef = useRef<CameraOrientation | null>(null);
    const lastHoveredRef = useRef<InteractiveTargetId | null>(null);

    pausedRef.current = paused;
    disableLookRef.current = disableLook;
    focusDimRef.current = focusDim;
    inspectTargetRef.current = inspectTarget;
    onAimChangeRef.current = onAimChange;
    onInteractRef.current = onInteract;
    onLockChangeRef.current = onLockChange;

    useEffect(() => {
      controllerRef.current?.setEnabled(!paused && !disableLook);
    }, [paused, disableLook]);

    useEffect(() => {
      raycasterRef.current?.setFilterMode(filterMode);
      raycasterRef.current?.clearActive();
      lastHoveredRef.current = null;
      if (filterMode === 'none') {
        onAimChangeRef.current(null);
      }
    }, [filterMode]);

    useImperativeHandle(
      ref,
      () => ({
        getMonitorRect: () => {
          const studio = studioRef.current;
          const camera = cameraRef.current;
          const dom = rendererDomRef.current;
          if (!studio || !camera || !dom) {
            return {
              x: window.innerWidth * 0.16,
              y: window.innerHeight * 0.16,
              width: window.innerWidth * 0.68,
              height: window.innerHeight * 0.68,
            };
          }
          return studio.getMonitorScreenViewportRect(camera, dom);
        },

        updateMonitorScreen: (snap: MonitorScreenSnapshot) => {
          studioRef.current?.updateMonitorScreenTexture(snap);
        },

        enterComputerFocus: async () => {
          const ctrl = controllerRef.current;
          const studio = studioRef.current;
          const camera = cameraRef.current;
          const dom = rendererDomRef.current;
          if (!ctrl || !studio || !camera || !dom) {
            return { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight };
          }
          savedOrientationRef.current = ctrl.getOrientation();
          ctrl.setEnabled(false);
          studio.setMonitorActive(true);
          await Promise.all([
            ctrl.tweenToWorldPoint(studio.monitorFocusPoint, 0.56),
            ctrl.tweenFov(26, 0.56),
          ]);
          return studio.getMonitorScreenViewportRect(camera, dom);
        },

        exitComputerFocus: async () => {
          const ctrl = controllerRef.current;
          const studio = studioRef.current;
          if (!ctrl || !studio) return;
          try {
            studio.setMonitorActive(false);
            const saved = savedOrientationRef.current;
            await Promise.all([
              ctrl.tweenFov(62, 0.52),
              saved ? ctrl.tweenToOrientation(saved.yaw, saved.pitch, 0.52) : Promise.resolve(),
            ]);
          } finally {
            savedOrientationRef.current = null;
            ctrl.setEnabled(true);
          }
        },

        inspectPoster: async (workId: string) => {
          const ctrl = controllerRef.current;
          const studio = studioRef.current;
          const camera = cameraRef.current;
          if (!ctrl || !studio || !camera) return;
          savedOrientationRef.current = ctrl.getOrientation();
          ctrl.setEnabled(false);
          const pos = studio.getPosterWorldPosition(workId);
          if (pos) {
            await ctrl.tweenToWorldPoint(pos, 0.48);
          }
          await studio.detachPoster(workId, camera);
        },

        returnPoster: async (workId: string) => {
          const ctrl = controllerRef.current;
          const studio = studioRef.current;
          if (!ctrl || !studio) return;
          await studio.returnPoster(workId);
          const saved = savedOrientationRef.current;
          if (saved) {
            await ctrl.tweenToOrientation(saved.yaw, saved.pitch, 0.48);
            savedOrientationRef.current = null;
          }
          ctrl.setEnabled(true);
        },

        openBook: async (chapterId: BookChapterId) => {
          const ctrl = controllerRef.current;
          const studio = studioRef.current;
          const camera = cameraRef.current;
          if (!ctrl || !studio || !camera) return;
          savedOrientationRef.current = ctrl.getOrientation();
          ctrl.setEnabled(false);
          const pos = studio.getBookWorldPosition(chapterId);
          if (pos) {
            await ctrl.tweenToWorldPoint(pos, 0.46);
          }
          await Promise.all([
            ctrl.tweenFov(44, 0.55),
            studio.pullAndOpenBook(chapterId, camera),
          ]);
        },

        setBookChapter: (openBookId: BookChapterId, displayChapterId: BookChapterId) => {
          studioRef.current?.setBookDisplayedChapter(openBookId, displayChapterId);
        },

        returnBook: async (chapterId: BookChapterId) => {
          const ctrl = controllerRef.current;
          const studio = studioRef.current;
          if (!ctrl || !studio) return;
          try {
            await Promise.all([ctrl.tweenFov(62, 0.52), studio.returnBook(chapterId)]);
            const saved = savedOrientationRef.current;
            if (saved) {
              await ctrl.tweenToOrientation(saved.yaw, saved.pitch, 0.48);
            }
          } finally {
            savedOrientationRef.current = null;
            ctrl.setEnabled(true);
          }
        },

        openDrawer: async () => {
          const ctrl = controllerRef.current;
          const studio = studioRef.current;
          if (!ctrl || !studio) return;
          savedOrientationRef.current = ctrl.getOrientation();
          ctrl.setEnabled(false);
          await Promise.all([
            ctrl.tweenCameraPose(studio.drawerCameraPos, studio.drawerFocusPoint, 0.62),
            ctrl.tweenFov(52, 0.62),
            studio.openDrawer(),
          ]);
        },

        closeDrawer: async () => {
          const ctrl = controllerRef.current;
          const studio = studioRef.current;
          if (!ctrl || !studio) return;
          ctrl.setEnabled(false);
          const saved = savedOrientationRef.current;
          await Promise.all([
            ctrl.tweenFov(62, 0.54),
            ctrl.returnToRestPosition(saved, 0.56),
            studio.closeDrawer(),
          ]);
          savedOrientationRef.current = null;
          ctrl.setEnabled(!pausedRef.current && !disableLookRef.current);
        },

        liftDocument: async (docId: DrawerDocumentId) => {
          const ctrl = controllerRef.current;
          const studio = studioRef.current;
          const camera = cameraRef.current;
          if (!ctrl || !studio || !camera) return;
          ctrl.setEnabled(false);
          await Promise.all([
            ctrl.tweenFov(40, 0.52),
            studio.liftDocument(docId, camera),
          ]);
        },

        returnDocument: async (docId: DrawerDocumentId) => {
          const ctrl = controllerRef.current;
          const studio = studioRef.current;
          if (!ctrl || !studio) return;
          await Promise.all([ctrl.tweenFov(52, 0.46), studio.returnDocument(docId)]);
        },

        openCdPlayer: async () => {
          const ctrl = controllerRef.current;
          const studio = studioRef.current;
          if (!ctrl || !studio) return;
          savedOrientationRef.current = ctrl.getOrientation();
          ctrl.setEnabled(false);
          await Promise.all([
            ctrl.tweenCameraPose(studio.cdCameraPos, studio.cdFocusPoint, 0.6),
            ctrl.tweenFov(44, 0.6),
          ]);
        },

        closeCdPlayer: async () => {
          const ctrl = controllerRef.current;
          const studio = studioRef.current;
          if (!ctrl || !studio) return;
          ctrl.setEnabled(false);
          const saved = savedOrientationRef.current;
          await Promise.all([
            ctrl.tweenFov(62, 0.52),
            ctrl.returnToRestPosition(saved, 0.55),
          ]);
          savedOrientationRef.current = null;
          ctrl.setEnabled(!pausedRef.current && !disableLookRef.current);
        },

        setCdDeckState: (trackIndex: number, isPlaying: boolean) => {
          studioRef.current?.setCdDeckState(trackIndex, isPlaying);
        },

        pressCdButton: (btn: 'prev' | 'play' | 'next') => {
          studioRef.current?.pressCdButton(btn);
        },

        sitOnStool: async () => {
          const ctrl = controllerRef.current;
          const studio = studioRef.current;
          if (!ctrl || !studio) return;
          savedOrientationRef.current = ctrl.getOrientation();
          ctrl.setEnabled(false);
          await Promise.all([
            ctrl.tweenCameraPose(studio.stoolCameraPos, studio.coffeeBarFocusPoint, 0.68),
            ctrl.tweenFov(52, 0.68),
          ]);
        },

        standUpFromStool: async () => {
          const ctrl = controllerRef.current;
          const studio = studioRef.current;
          if (!ctrl || !studio) return;
          ctrl.setEnabled(false);
          const saved = savedOrientationRef.current;
          await Promise.all([
            ctrl.tweenFov(62, 0.56),
            ctrl.returnToRestPosition(saved, 0.62),
          ]);
          savedOrientationRef.current = null;
          ctrl.setEnabled(!pausedRef.current && !disableLookRef.current);
        },

        toggleLamp: () => {
          return studioRef.current?.toggleDeskLamp() ?? true;
        },

        toggleWindow: () => {
          return studioRef.current?.toggleWindowAtmosphere() ?? false;
        },

        pulseDoor: () => {
          studioRef.current?.pulseDoor();
        },

        releasePointerLock: () => {
          controllerRef.current?.releaseLock();
        },
      }),
      []
    );

    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(container.clientWidth, container.clientHeight);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.24;
      renderer.domElement.style.position = 'relative';
      renderer.domElement.style.zIndex = '0';
      container.appendChild(renderer.domElement);
      rendererDomRef.current = renderer.domElement;

      // Secondary transparent foreground renderer for razor-sharp inspected 3D objects above blurred room
      const inspectRenderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      inspectRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      inspectRenderer.setSize(container.clientWidth, container.clientHeight);
      inspectRenderer.setClearColor(0x000000, 0);
      inspectRenderer.toneMapping = THREE.ACESFilmicToneMapping;
      inspectRenderer.toneMappingExposure = 1.24;
      inspectRenderer.domElement.style.position = 'absolute';
      inspectRenderer.domElement.style.inset = '0';
      inspectRenderer.domElement.style.zIndex = '2';
      inspectRenderer.domElement.style.pointerEvents = 'none';
      container.appendChild(inspectRenderer.domElement);

      const camera = new THREE.PerspectiveCamera(
        62,
        container.clientWidth / Math.max(container.clientHeight, 1),
        0.08,
        30
      );
      cameraRef.current = camera;

      const raycaster = new InteractionRaycaster();
      raycasterRef.current = raycaster;

      const studio = new StudioScene(raycaster);
      studioRef.current = studio;

      const cameraController = new SeatedCameraController(camera, renderer.domElement, {
        eyeHeight: 1.25,
        position: new THREE.Vector3(0, 1.25, 0.42),
        initialYaw: 0,
        initialPitch: -0.06,
        sensitivity: 0.0018,
        damping: 10,
      });
      controllerRef.current = cameraController;
      cameraController.setOnLockChange((locked) => {
        onLockChangeRef.current(locked);
      });

      let inspectDragging = false;
      let inspectLastX = 0;
      let inspectLastY = 0;

      const handleInspectDown = (e: MouseEvent) => {
        if (!inspectTargetRef.current || e.button !== 0) return;
        inspectDragging = true;
        inspectLastX = e.clientX;
        inspectLastY = e.clientY;
        renderer.domElement.style.cursor = 'grabbing';
      };

      const handleInspectMove = (e: MouseEvent) => {
        if (!inspectDragging || !inspectTargetRef.current) return;
        const dx = e.clientX - inspectLastX;
        const dy = e.clientY - inspectLastY;
        inspectLastX = e.clientX;
        inspectLastY = e.clientY;
        studio.rotateInspectObject(inspectTargetRef.current.kind, inspectTargetRef.current.id, dx, dy);
      };

      const handleInspectUp = () => {
        if (!inspectDragging) return;
        inspectDragging = false;
        if (inspectTargetRef.current) {
          renderer.domElement.style.cursor = 'grab';
        }
      };

      const handleInspectWheel = (e: WheelEvent) => {
        if (!inspectTargetRef.current) return;
        e.preventDefault();
        studio.zoomInspectObject(inspectTargetRef.current.kind, inspectTargetRef.current.id, e.deltaY);
      };

      const handleMouseMove = (e: MouseEvent) => {
        if (pausedRef.current) return;
        raycaster.setPointerFromMouseEvent(e, renderer.domElement);
      };

      const handleClick = (e: MouseEvent) => {
        if (pausedRef.current) return;
        if (cameraController.wasRecentDrag()) return;

        raycaster.setPointerFromMouseEvent(e, renderer.domElement);
        const hit = raycaster.update(camera, cameraController.isPointerLocked());
        if (hit) {
          onInteractRef.current(hit);
          return;
        }

        if (!cameraController.isPointerLocked() && !disableLookRef.current) {
          cameraController.requestLock();
        }
      };

      renderer.domElement.addEventListener('mousedown', handleInspectDown);
      window.addEventListener('mousemove', handleInspectMove);
      window.addEventListener('mouseup', handleInspectUp);
      renderer.domElement.addEventListener('wheel', handleInspectWheel, { passive: false });
      renderer.domElement.addEventListener('mousemove', handleMouseMove);
      renderer.domElement.addEventListener('click', handleClick);

      const resizeObserver = new ResizeObserver(() => {
        const w = container.clientWidth;
        const h = Math.max(container.clientHeight, 1);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        inspectRenderer.setSize(w, h);
      });
      resizeObserver.observe(container);

      const clock = new THREE.Clock();
      let rafId = 0;
      let hadIsolatedFrame = false;

      const animate = () => {
        rafId = window.requestAnimationFrame(animate);
        const delta = clock.getDelta();
        const elapsed = clock.elapsedTime;

        if (!pausedRef.current) {
          cameraController.update(delta);
          const hit = raycaster.update(camera, cameraController.isPointerLocked());
          if (hit !== lastHoveredRef.current) {
            lastHoveredRef.current = hit;
            onAimChangeRef.current(hit);
          }
          renderer.domElement.style.cursor = cameraController.isPointerLocked()
            ? 'none'
            : hit
              ? 'pointer'
              : disableLookRef.current
                ? 'default'
                : 'grab';
        } else if (inspectTargetRef.current) {
          renderer.domElement.style.cursor = inspectDragging ? 'grabbing' : 'grab';
        } else {
          renderer.domElement.style.cursor = 'default';
        }

        studio.update(elapsed, delta);
        if (containerRef.current) {
          containerRef.current.dataset.fov = String(Math.round(camera.fov));
          containerRef.current.dataset.focusDim = focusDimRef.current ? '1' : '0';
        }
        renderer.render(studio.scene, camera);

        const isolatedNow = studio.hasIsolatedFocus();
        if (isolatedNow) {
          inspectRenderer.render(studio.inspectScene, camera);
          hadIsolatedFrame = true;
        } else if (hadIsolatedFrame) {
          inspectRenderer.clear();
          hadIsolatedFrame = false;
        }
      };
      animate();

      return () => {
        window.cancelAnimationFrame(rafId);
        resizeObserver.disconnect();
        renderer.domElement.removeEventListener('mousedown', handleInspectDown);
        window.removeEventListener('mousemove', handleInspectMove);
        window.removeEventListener('mouseup', handleInspectUp);
        renderer.domElement.removeEventListener('wheel', handleInspectWheel);
        renderer.domElement.removeEventListener('mousemove', handleMouseMove);
        renderer.domElement.removeEventListener('click', handleClick);
        cameraController.dispose();
        studio.dispose();
        renderer.dispose();
        inspectRenderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
        if (inspectRenderer.domElement.parentNode === container) {
          container.removeChild(inspectRenderer.domElement);
        }
        controllerRef.current = null;
        studioRef.current = null;
        raycasterRef.current = null;
        cameraRef.current = null;
        rendererDomRef.current = null;
      };
    }, []);

    return (
      <div
        ref={containerRef}
        className="room-stage-3d"
        aria-label="ROOM_001 First-Person 3D Studio"
      >
        <div
          className={`focus-dim-backdrop${focusDim ? ' is-active' : ''}`}
          aria-hidden="true"
        />
      </div>
    );
  }
);
