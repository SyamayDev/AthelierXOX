import type { AiDifficulty, MatchMode, MatchOutcome, MatchStatus, PlayerMark } from './types';

// Constants synchronized verbatim with firebase-blueprint.json
export const MAX_DISPLAY_NAME_LENGTH = 64;
export const MIN_GAME_CODE_LENGTH = 4;
export const MAX_GAME_CODE_LENGTH = 16;
export const MAX_SEQ_COUNT = 500;
export const GAME_CODE_REGEX = /^[A-Z0-9]{4,16}$/;
export const UID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

// Unambiguous uppercase characters for short share codes
const SHARE_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateShareCode(length = 6, rng: () => number = Math.random): string {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += SHARE_CODE_ALPHABET[Math.floor(rng() * SHARE_CODE_ALPHABET.length)];
  }
  return code;
}

export function normalizeGameCodeInput(raw: string): string {
  const urlMatch = raw.match(/[?&]game=([a-zA-Z0-9]{1,32})/i);
  const candidate = urlMatch ? urlMatch[1] : raw;
  return candidate.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, MAX_GAME_CODE_LENGTH);
}

export function isValidGameCode(code: string): boolean {
  return GAME_CODE_REGEX.test(code);
}

export function sanitizeDisplayName(raw: string | null | undefined, fallback = 'Player'): string {
  const cleaned = (raw ?? '').trim().slice(0, MAX_DISPLAY_NAME_LENGTH);
  return cleaned.length > 0 ? cleaned : fallback;
}

export interface BlueprintGameMatchInput {
  id: string;
  mode: MatchMode;
  aiDifficulty: 'none' | AiDifficulty;
  status: MatchStatus;
  playerXId: string;
  playerXName: string;
  playerOId: string;
  playerOName: string;
  participants: string[];
  eventCount: number;
  matchOutcome: MatchOutcome;
}

export function validateGameMatchPayload(payload: unknown): { valid: boolean; reason?: string } {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { valid: false, reason: 'Payload must be an object.' };
  }

  const allowedKeys = new Set([
    'id', 'mode', 'aiDifficulty', 'status', 'playerXId', 'playerXName',
    'playerOId', 'playerOName', 'participants', 'eventCount', 'matchOutcome',
    'createdAt', 'updatedAt',
  ]);
  const record = payload as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (!allowedKeys.has(key)) {
      return { valid: false, reason: `Unexpected shadow field: ${key}` };
    }
  }

  if (typeof record.id !== 'string' || !isValidGameCode(record.id)) {
    return { valid: false, reason: 'Invalid game code.' };
  }
  if (record.mode !== 'ai' && record.mode !== 'multiplayer') {
    return { valid: false, reason: 'Invalid match mode.' };
  }
  if (!['none', 'easy', 'medium', 'unbeatable'].includes(String(record.aiDifficulty))) {
    return { valid: false, reason: 'Invalid AI difficulty.' };
  }
  if (!['waiting', 'active', 'archived'].includes(String(record.status))) {
    return { valid: false, reason: 'Invalid match status.' };
  }
  if (typeof record.playerXId !== 'string' || !UID_REGEX.test(record.playerXId)) {
    return { valid: false, reason: 'Invalid playerXId.' };
  }
  if (
    typeof record.playerXName !== 'string' ||
    record.playerXName.length < 1 ||
    record.playerXName.length > MAX_DISPLAY_NAME_LENGTH
  ) {
    return { valid: false, reason: 'Invalid playerXName.' };
  }
  if (
    typeof record.playerOId !== 'string' ||
    (record.playerOId !== '' && record.playerOId !== 'AI' && !UID_REGEX.test(record.playerOId))
  ) {
    return { valid: false, reason: 'Invalid playerOId.' };
  }
  if (
    typeof record.playerOName !== 'string' ||
    record.playerOName.length < 1 ||
    record.playerOName.length > MAX_DISPLAY_NAME_LENGTH
  ) {
    return { valid: false, reason: 'Invalid playerOName.' };
  }
  if (
    !Array.isArray(record.participants) ||
    record.participants.length < 1 ||
    record.participants.length > 2 ||
    !record.participants.every((p) => typeof p === 'string' && UID_REGEX.test(p))
  ) {
    return { valid: false, reason: 'Invalid participants list.' };
  }
  if (
    typeof record.eventCount !== 'number' ||
    !Number.isInteger(record.eventCount) ||
    record.eventCount < 0 ||
    record.eventCount > MAX_SEQ_COUNT
  ) {
    return { valid: false, reason: 'Invalid eventCount.' };
  }
  if (!['in_progress', 'x_won', 'o_won', 'draw'].includes(String(record.matchOutcome))) {
    return { valid: false, reason: 'Invalid matchOutcome.' };
  }

  return { valid: true };
}

export function validateGameEventPayload(
  payload: unknown,
  eventId: string,
): { valid: boolean; reason?: string } {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { valid: false, reason: 'Event payload must be an object.' };
  }

  const allowedKeys = new Set([
    'seq', 'type', 'cell', 'player', 'targetSeq', 'actorId', 'participants', 'createdAt',
  ]);
  const record = payload as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (!allowedKeys.has(key)) {
      return { valid: false, reason: `Unexpected shadow field: ${key}` };
    }
  }

  if (
    typeof record.seq !== 'number' ||
    !Number.isInteger(record.seq) ||
    record.seq < 1 ||
    record.seq > MAX_SEQ_COUNT
  ) {
    return { valid: false, reason: 'Invalid seq.' };
  }
  if (eventId !== `evt_${record.seq}`) {
    return { valid: false, reason: 'eventId must match evt_<seq>.' };
  }
  if (record.type === 'MOVE') {
    if (
      typeof record.cell !== 'number' ||
      !Number.isInteger(record.cell) ||
      record.cell < 0 ||
      record.cell > 8
    ) {
      return { valid: false, reason: 'MOVE cell must be 0..8.' };
    }
    if (record.player !== 'X' && record.player !== 'O') {
      return { valid: false, reason: 'MOVE player must be X or O.' };
    }
    if (record.targetSeq !== -1) {
      return { valid: false, reason: 'MOVE targetSeq must be -1.' };
    }
  } else if (record.type === 'ROLLBACK') {
    if (record.cell !== -1 || record.player !== 'SYSTEM') {
      return { valid: false, reason: 'ROLLBACK must have cell -1 and player SYSTEM.' };
    }
    if (
      typeof record.targetSeq !== 'number' ||
      !Number.isInteger(record.targetSeq) ||
      record.targetSeq < 0 ||
      record.targetSeq >= record.seq
    ) {
      return { valid: false, reason: 'ROLLBACK targetSeq out of bounds.' };
    }
  } else {
    return { valid: false, reason: 'Unknown event type.' };
  }

  if (typeof record.actorId !== 'string' || !UID_REGEX.test(record.actorId)) {
    return { valid: false, reason: 'Invalid actorId.' };
  }
  if (
    !Array.isArray(record.participants) ||
    record.participants.length < 1 ||
    record.participants.length > 2 ||
    !record.participants.includes(record.actorId)
  ) {
    return { valid: false, reason: 'Invalid participants.' };
  }

  return { valid: true };
}

export function resolveShareOrigin(origin: string): string {
  const clean = origin.trim().replace(/\/$/, '');
  return clean.replace(/^(https?:\/\/)ais-dev-/i, '$1ais-pre-');
}

export function buildShareLink(origin: string, gameId: string): string {
  const shareOrigin = resolveShareOrigin(origin);
  return `${shareOrigin}/?game=${encodeURIComponent(gameId)}`;
}

export function getPlayerMarkForUid(
  playerXId: string,
  playerOId: string,
  uid: string | null | undefined,
): PlayerMark | null {
  if (!uid) return null;
  if (uid === playerXId) return 'X';
  if (uid === playerOId) return 'O';
  return null;
}
