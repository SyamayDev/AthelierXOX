import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type Unsubscribe,
} from 'firebase/firestore';
import { replayEvents } from '../game/engine';
import type {
  AiDifficulty,
  GameEvent,
  GameMatchDoc,
  MatchMode,
  PlayerMark,
} from '../game/types';
import {
  generateShareCode,
  isValidGameCode,
  sanitizeDisplayName,
  validateGameEventPayload,
  validateGameMatchPayload,
} from '../game/validation';
import { auth, db } from './config';
import { handleFirestoreError, OperationType } from './errors';

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function mapMatchDoc(id: string, data: DocumentData): GameMatchDoc {
  return {
    id,
    mode: data.mode === 'multiplayer' ? 'multiplayer' : 'ai',
    aiDifficulty:
      data.aiDifficulty === 'easy' ||
      data.aiDifficulty === 'medium' ||
      data.aiDifficulty === 'unbeatable'
        ? data.aiDifficulty
        : 'none',
    status:
      data.status === 'waiting' || data.status === 'archived'
        ? data.status
        : 'active',
    playerXId: String(data.playerXId ?? ''),
    playerXName: sanitizeDisplayName(String(data.playerXName ?? 'Player X'), 'Player X'),
    playerOId: String(data.playerOId ?? ''),
    playerOName: sanitizeDisplayName(String(data.playerOName ?? 'Opponent'), 'Opponent'),
    participants: Array.isArray(data.participants) ? data.participants.map(String) : [],
    eventCount: typeof data.eventCount === 'number' ? data.eventCount : 0,
    matchOutcome:
      data.matchOutcome === 'x_won' ||
      data.matchOutcome === 'o_won' ||
      data.matchOutcome === 'draw'
        ? data.matchOutcome
        : 'in_progress',
    createdAtMs: timestampToMs(data.createdAt),
    updatedAtMs: timestampToMs(data.updatedAt),
  };
}

function mapEventDoc(id: string, data: DocumentData): GameEvent {
  const seq = typeof data.seq === 'number' ? data.seq : 0;
  const actorId = String(data.actorId ?? '');
  const participants = Array.isArray(data.participants) ? data.participants.map(String) : [];
  const createdAtMs = timestampToMs(data.createdAt);

  if (data.type === 'ROLLBACK') {
    return {
      id,
      seq,
      type: 'ROLLBACK',
      cell: -1,
      player: 'SYSTEM',
      targetSeq: typeof data.targetSeq === 'number' ? data.targetSeq : 0,
      actorId,
      participants,
      createdAtMs,
    };
  }

  return {
    id,
    seq,
    type: 'MOVE',
    cell: typeof data.cell === 'number' ? data.cell : 0,
    player: data.player === 'O' ? 'O' : 'X',
    targetSeq: -1,
    actorId,
    participants,
    createdAtMs,
  };
}

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  await upsertUserProfile(cred.user);
  return cred.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function upsertUserProfile(user: User): Promise<void> {
  const userPath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const displayName = sanitizeDisplayName(user.displayName, 'Player');

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function createCloudMatch(params: {
  user: User;
  mode: MatchMode;
  aiDifficulty?: AiDifficulty;
}): Promise<GameMatchDoc> {
  const { user, mode, aiDifficulty = 'unbeatable' } = params;
  const playerXName = sanitizeDisplayName(user.displayName, 'Player X');

  // Generate a unique short share code
  let gameId = generateShareCode(6);
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = generateShareCode(6);
    const checkPath = `games/${candidate}`;
    try {
      const snap = await getDoc(doc(db, 'games', candidate));
      if (!snap.exists()) {
        gameId = candidate;
        break;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, checkPath);
    }
  }

  const resolvedDifficulty: 'none' | AiDifficulty = mode === 'ai' ? aiDifficulty : 'none';
  const payload = {
    id: gameId,
    mode,
    aiDifficulty: resolvedDifficulty,
    status: mode === 'ai' ? ('active' as const) : ('waiting' as const),
    playerXId: user.uid,
    playerXName,
    playerOId: mode === 'ai' ? 'AI' : '',
    playerOName:
      mode === 'ai'
        ? `Minimax (${aiDifficulty.charAt(0).toUpperCase()}${aiDifficulty.slice(1)})`
        : 'Waiting for opponent',
    participants: [user.uid],
    eventCount: 0,
    matchOutcome: 'in_progress' as const,
  };

  const check = validateGameMatchPayload(payload);
  if (!check.valid) {
    throw new Error(check.reason ?? 'Invalid match payload.');
  }

  const gamePath = `games/${gameId}`;
  try {
    await setDoc(doc(db, 'games', gameId), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, gamePath);
  }

  const now = Date.now();
  return {
    ...payload,
    createdAtMs: now,
    updatedAtMs: now,
  };
}

export async function joinCloudMatchByCode(
  rawCode: string,
  user: User,
): Promise<GameMatchDoc> {
  const gameId = rawCode.trim().toUpperCase();
  if (!isValidGameCode(gameId)) {
    throw new Error('Enter a valid 4–16 character alphanumeric game code.');
  }

  const gamePath = `games/${gameId}`;
  const gameRef = doc(db, 'games', gameId);
  let snap;
  try {
    snap = await getDoc(gameRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, gamePath);
  }

  if (!snap.exists()) {
    throw new Error(`No match found for code "${gameId}".`);
  }

  const match = mapMatchDoc(snap.id, snap.data());
  if (match.status === 'archived') {
    throw new Error('This match has been archived and is read-only.');
  }

  if (match.participants.includes(user.uid)) {
    return match;
  }

  if (match.mode !== 'multiplayer' || match.status !== 'waiting' || match.playerOId !== '') {
    throw new Error('This match already has two players.');
  }

  const playerOName = sanitizeDisplayName(user.displayName, 'Player O');
  const nextParticipants = [match.playerXId, user.uid];

  try {
    await updateDoc(gameRef, {
      playerOId: user.uid,
      playerOName,
      participants: nextParticipants,
      status: 'active',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, gamePath);
  }

  return {
    ...match,
    playerOId: user.uid,
    playerOName,
    participants: nextParticipants,
    status: 'active',
    updatedAtMs: Date.now(),
  };
}

export function subscribeToCloudMatch(
  gameId: string,
  onMatch: (match: GameMatchDoc | null) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = `games/${gameId}`;
  return onSnapshot(
    doc(db, 'games', gameId),
    (snap) => {
      if (!snap.exists()) {
        onMatch(null);
        return;
      }
      onMatch(mapMatchDoc(snap.id, snap.data()));
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
}

export function subscribeToCloudEvents(
  gameId: string,
  uid: string,
  onEvents: (events: GameEvent[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = `games/${gameId}/events`;
  const q = query(
    collection(db, 'games', gameId, 'events'),
    where('participants', 'array-contains', uid),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const mapped = snapshot.docs
        .map((d) => mapEventDoc(d.id, d.data()))
        .sort((a, b) => a.seq - b.seq);
      onEvents(mapped);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
}

export function subscribeToUserMatches(
  uid: string,
  onMatches: (matches: GameMatchDoc[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = 'games';
  const q = query(
    collection(db, 'games'),
    where('participants', 'array-contains', uid),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => mapMatchDoc(d.id, d.data()))
        .filter((m) => m.status !== 'archived')
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
        .slice(0, 12);
      onMatches(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
}

export async function appendCloudMove(params: {
  match: GameMatchDoc;
  events: readonly GameEvent[];
  cell: number;
  player: PlayerMark;
  actorId: string;
}): Promise<void> {
  const { match, events, cell, player, actorId } = params;
  const currentState = replayEvents(events);

  if (currentState.matchOutcome !== 'in_progress') {
    throw new Error('Match has already concluded. Restore a prior turn to continue.');
  }
  if (currentState.nextTurn !== player) {
    throw new Error(`It is currently ${currentState.nextTurn}'s turn.`);
  }
  if (cell < 0 || cell > 8 || currentState.board[cell] !== null) {
    throw new Error('Selected tile is already occupied.');
  }

  const seq = match.eventCount + 1;
  const eventId = `evt_${seq}`;
  const eventPayload = {
    seq,
    type: 'MOVE' as const,
    cell,
    player,
    targetSeq: -1 as const,
    actorId,
    participants: match.participants,
  };

  const validCheck = validateGameEventPayload(eventPayload, eventId);
  if (!validCheck.valid) {
    throw new Error(validCheck.reason ?? 'Invalid move event.');
  }

  const simulated = replayEvents([
    ...events,
    {
      ...eventPayload,
      id: eventId,
      createdAtMs: Date.now(),
    },
  ]);

  const batch = writeBatch(db);
  const gameRef = doc(db, 'games', match.id);
  const eventRef = doc(db, 'games', match.id, 'events', eventId);

  batch.set(eventRef, {
    ...eventPayload,
    createdAt: serverTimestamp(),
  });
  batch.update(gameRef, {
    eventCount: seq,
    matchOutcome: simulated.matchOutcome,
    updatedAt: serverTimestamp(),
  });

  const batchPath = `games/${match.id}/events/${eventId}`;
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, batchPath);
  }
}

export async function appendCloudRollback(params: {
  match: GameMatchDoc;
  events: readonly GameEvent[];
  targetSeq: number;
  actorId: string;
}): Promise<void> {
  const { match, events, targetSeq, actorId } = params;
  const seq = match.eventCount + 1;
  const eventId = `evt_${seq}`;

  if (targetSeq < 0 || targetSeq >= seq) {
    throw new Error('Target rollback sequence is out of range.');
  }

  const eventPayload = {
    seq,
    type: 'ROLLBACK' as const,
    cell: -1 as const,
    player: 'SYSTEM' as const,
    targetSeq,
    actorId,
    participants: match.participants,
  };

  const validCheck = validateGameEventPayload(eventPayload, eventId);
  if (!validCheck.valid) {
    throw new Error(validCheck.reason ?? 'Invalid rollback event.');
  }

  const simulated = replayEvents([
    ...events,
    {
      ...eventPayload,
      id: eventId,
      createdAtMs: Date.now(),
    },
  ]);

  const batch = writeBatch(db);
  const gameRef = doc(db, 'games', match.id);
  const eventRef = doc(db, 'games', match.id, 'events', eventId);

  batch.set(eventRef, {
    ...eventPayload,
    createdAt: serverTimestamp(),
  });
  batch.update(gameRef, {
    eventCount: seq,
    matchOutcome: simulated.matchOutcome,
    updatedAt: serverTimestamp(),
  });

  const batchPath = `games/${match.id}/events/${eventId}`;
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, batchPath);
  }
}

export async function archiveCloudMatch(gameId: string): Promise<void> {
  const path = `games/${gameId}`;
  try {
    await updateDoc(doc(db, 'games', gameId), {
      status: 'archived',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
