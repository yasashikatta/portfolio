import { BOOK_CHAPTERS, DRAWER_DOCUMENTS, type BookChapterId, type DrawerDocumentId } from './profile';
import { PORTFOLIO_WORKS } from './works';

export type RoomObjectId =
  | 'computer'
  | 'poster_wall'
  | 'bookshelf'
  | 'drawer'
  | 'window'
  | 'door'
  | 'lamp'
  | 'cd_player'
  | 'stool';

/**
 * Unique interactive target IDs returned by the 3D raycaster:
 * - Primary studio objects: 'computer', 'drawer', 'window', 'door', 'lamp', 'cd_player'
 * - Individual posters: 'poster:<workId>'
 * - Individual books: 'book:<chapterId>'
 * - Individual cards inside the open drawer: 'doc:<docId>'
 * - 3D transport buttons on CD player deck: 'cd:prev', 'cd:play', 'cd:next'
 */
export type InteractiveTargetId =
  | RoomObjectId
  | `poster:${string}`
  | `book:${BookChapterId}`
  | `doc:${DrawerDocumentId}`
  | 'cd:prev'
  | 'cd:play'
  | 'cd:next';

export interface TargetPromptInfo {
  id: InteractiveTargetId;
  objectCode: string;
  title: string;
  prompt: string;
}

export const ROOM_OBJECTS: Record<RoomObjectId, TargetPromptInfo> = {
  computer: {
    id: 'computer',
    objectCode: 'OBJ-01',
    title: 'COMPUTER / ARCHIVE 001',
    prompt: 'CLICK TO OPEN',
  },
  poster_wall: {
    id: 'poster_wall',
    objectCode: 'OBJ-02',
    title: 'POSTER WALL / ARCHIVE 002',
    prompt: 'AIM AT A POSTER TO INSPECT',
  },
  bookshelf: {
    id: 'bookshelf',
    objectCode: 'OBJ-03',
    title: 'BOOKSHELF / DOSSIER',
    prompt: 'AIM AT A VOLUME TO READ',
  },
  drawer: {
    id: 'drawer',
    objectCode: 'OBJ-04',
    title: 'ARCHIVE DRAWER / DOCUMENTS',
    prompt: 'CLICK TO OPEN DRAWER',
  },
  window: {
    id: 'window',
    objectCode: 'OBJ-05',
    title: 'WINDOW / EXTERIOR',
    prompt: 'CLICK TO OBSERVE RAIN',
  },
  door: {
    id: 'door',
    objectCode: 'OBJ-06',
    title: 'STUDIO DOOR / THRESHOLD',
    prompt: 'CLICK TO APPROACH',
  },
  lamp: {
    id: 'lamp',
    objectCode: 'OBJ-07',
    title: 'DESK LAMP / TASK LIGHT',
    prompt: 'CLICK TO SWITCH ON / OFF',
  },
  cd_player: {
    id: 'cd_player',
    objectCode: 'OBJ-08',
    title: 'CD DECK / AUDIO PLAYER',
    prompt: 'CLICK TO OPEN DECK',
  },
  stool: {
    id: 'stool',
    objectCode: 'OBJ-09',
    title: 'DRINKING ZONE / BAR STOOL',
    prompt: 'CLICK TO SIT AT COFFEE BAR',
  },
};

export function resolveTargetPrompt(id: InteractiveTargetId | null): TargetPromptInfo | null {
  if (!id) return null;

  if (id in ROOM_OBJECTS) {
    return ROOM_OBJECTS[id as RoomObjectId];
  }

  if (id === 'cd:prev') {
    return {
      id,
      objectCode: 'OBJ-08',
      title: 'CD DECK // PREVIOUS TRACK',
      prompt: 'CLICK TO SKIP BACK',
    };
  }
  if (id === 'cd:play') {
    return {
      id,
      objectCode: 'OBJ-08',
      title: 'CD DECK // PLAY / PAUSE',
      prompt: 'CLICK TO TOGGLE PLAYBACK',
    };
  }
  if (id === 'cd:next') {
    return {
      id,
      objectCode: 'OBJ-08',
      title: 'CD DECK // NEXT TRACK',
      prompt: 'CLICK TO SKIP FORWARD',
    };
  }

  if (id.startsWith('poster:')) {
    const workId = id.slice('poster:'.length);
    const work = PORTFOLIO_WORKS.find((w) => w.id === workId);
    if (!work) return null;
    return {
      id,
      objectCode: 'OBJ-02',
      title: `${work.title} // ${work.category}`,
      prompt: 'CLICK TO INSPECT POSTER',
    };
  }

  if (id.startsWith('book:')) {
    const chapterId = id.slice('book:'.length) as BookChapterId;
    const chapter = BOOK_CHAPTERS[chapterId];
    if (!chapter) return null;
    return {
      id,
      objectCode: 'OBJ-03',
      title: `BOOK // ${chapter.title}`,
      prompt: 'CLICK TO READ',
    };
  }

  if (id.startsWith('doc:')) {
    const docId = id.slice('doc:'.length) as DrawerDocumentId;
    const doc = DRAWER_DOCUMENTS[docId];
    if (!doc) return null;
    return {
      id,
      objectCode: 'OBJ-04',
      title: doc.filename,
      prompt: 'CLICK TO OPEN DOCUMENT',
    };
  }

  return null;
}
