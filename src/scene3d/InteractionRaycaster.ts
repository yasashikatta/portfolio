import * as THREE from 'three';
import type { InteractiveTargetId } from '../data/roomObjects';

export interface InteractiveRegistration {
  id: InteractiveTargetId;
  meshes: THREE.Object3D[];
  highlightMeshes: THREE.Mesh[];
}

export type RaycastFilterMode = 'room' | 'drawer_only' | 'cd_only' | 'none';

/**
 * Raycasts from screen center (when pointer-locked) or cursor NDC (when unlocked)
 * against registered 3D studio objects, applying subtle #9520FA emissive highlights.
 */
export class InteractionRaycaster {
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2(0, 0);
  private readonly targets: THREE.Object3D[] = [];
  private readonly meshToId = new Map<THREE.Object3D, InteractiveTargetId>();
  private readonly idToHighlights = new Map<InteractiveTargetId, THREE.Mesh[]>();
  private readonly baseEmissives = new Map<
    THREE.MeshStandardMaterial,
    { color: THREE.Color; intensity: number }
  >();

  private activeId: InteractiveTargetId | null = null;
  private filterMode: RaycastFilterMode = 'room';
  private readonly highlightColor = new THREE.Color(0x9520fa);

  public register(entry: InteractiveRegistration): void {
    this.idToHighlights.set(entry.id, entry.highlightMeshes);
    for (const root of entry.meshes) {
      root.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          this.targets.push(child);
          this.meshToId.set(child, entry.id);
        }
      });
    }
    for (const mesh of entry.highlightMeshes) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (m instanceof THREE.MeshStandardMaterial && !this.baseEmissives.has(m)) {
          this.baseEmissives.set(m, {
            color: m.emissive.clone(),
            intensity: m.emissiveIntensity,
          });
        }
      }
    }
  }

  public setFilterMode(mode: RaycastFilterMode): void {
    if (this.filterMode === mode) return;
    this.filterMode = mode;
    if (mode === 'none') {
      this.clearHighlight(this.activeId);
      this.activeId = null;
    }
  }

  public setPointerFromMouseEvent(e: MouseEvent, domElement: HTMLElement): void {
    const rect = domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private isAllowed(id: InteractiveTargetId): boolean {
    if (this.filterMode === 'none') return false;
    if (this.filterMode === 'drawer_only') {
      return id.startsWith('doc:') || id === 'drawer';
    }
    if (this.filterMode === 'cd_only') {
      return id.startsWith('cd:');
    }
    // Normal room exploration ignores cards hidden inside closed drawer and deck sub-buttons
    return !id.startsWith('doc:') && !id.startsWith('cd:');
  }

  public update(camera: THREE.Camera, isPointerLocked: boolean): InteractiveTargetId | null {
    if (this.filterMode === 'none') {
      if (this.activeId !== null) {
        this.clearHighlight(this.activeId);
        this.activeId = null;
      }
      return null;
    }

    const coords = isPointerLocked ? new THREE.Vector2(0, 0) : this.pointerNdc;
    this.raycaster.setFromCamera(coords, camera);

    const hits = this.raycaster.intersectObjects(this.targets, false);
    let nextId: InteractiveTargetId | null = null;
    for (const hit of hits) {
      const candidate = this.meshToId.get(hit.object);
      if (candidate && this.isAllowed(candidate)) {
        nextId = candidate;
        break;
      }
    }

    if (nextId !== this.activeId) {
      this.clearHighlight(this.activeId);
      this.activeId = nextId;
      this.applyHighlight(this.activeId);
    }

    return this.activeId;
  }

  public clearActive(): void {
    this.clearHighlight(this.activeId);
    this.activeId = null;
    this.pointerNdc.set(-9, -9);
  }

  public getActiveId(): InteractiveTargetId | null {
    return this.activeId;
  }

  private clearHighlight(id: InteractiveTargetId | null): void {
    if (!id) return;
    const meshes = this.idToHighlights.get(id);
    if (!meshes) return;
    for (const mesh of meshes) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (m instanceof THREE.MeshStandardMaterial) {
          const base = this.baseEmissives.get(m);
          if (base) {
            m.emissive.copy(base.color);
            m.emissiveIntensity = base.intensity;
          }
        }
      }
    }
  }

  private applyHighlight(id: InteractiveTargetId | null): void {
    if (!id) return;
    const meshes = this.idToHighlights.get(id);
    if (!meshes) return;
    for (const mesh of meshes) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (m instanceof THREE.MeshStandardMaterial) {
          m.emissive.copy(this.highlightColor);
          m.emissiveIntensity = 0.2;
        }
      }
    }
  }
}
