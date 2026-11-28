import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildShareLink,
  generateShareCode,
  isValidGameCode,
  normalizeGameCodeInput,
  validateGameEventPayload,
  validateGameMatchPayload,
} from './src/game/validation';

test('generateShareCode produces valid 6-char uppercase codes', () => {
  const code = generateShareCode(6);
  assert.equal(code.length, 6);
  assert.equal(isValidGameCode(code), true);
});

test('buildShareLink encodes game code and rewrites ais-dev- origin to ais-pre-', () => {
  assert.equal(
    buildShareLink('https://example.com/', 'K7M9P2'),
    'https://example.com/?game=K7M9P2',
  );
  assert.equal(
    buildShareLink(
      'https://ais-dev-m4dwokxcitqaussfm7a3gv-752027057295.asia-northeast1.run.app',
      'XGYM4X',
    ),
    'https://ais-pre-m4dwokxcitqaussfm7a3gv-752027057295.asia-northeast1.run.app/?game=XGYM4X',
  );
  assert.equal(
    normalizeGameCodeInput(
      'https://ais-pre-m4dwokxcitqaussfm7a3gv-752027057295.asia-northeast1.run.app/?game=xgym4x',
    ),
    'XGYM4X',
  );
});

test('Dirty Dozen payload checks reject shadow fields, invalid cells, and future rollbacks', () => {
  const validMatch = {
    id: 'ABC123',
    mode: 'multiplayer',
    aiDifficulty: 'none',
    status: 'waiting',
    playerXId: 'user-x',
    playerXName: 'Alice',
    playerOId: '',
    playerOName: 'Waiting for opponent',
    participants: ['user-x'],
    eventCount: 0,
    matchOutcome: 'in_progress',
  };
  assert.equal(validateGameMatchPayload(validMatch).valid, true);

  // Ghost field injection
  assert.equal(
    validateGameMatchPayload({ ...validMatch, isAdmin: true }).valid,
    false,
  );

  // Invalid game code
  assert.equal(
    validateGameMatchPayload({ ...validMatch, id: 'bad/code!!' }).valid,
    false,
  );

  // Invalid MOVE cell 99
  assert.equal(
    validateGameEventPayload(
      {
        seq: 1,
        type: 'MOVE',
        cell: 99,
        player: 'X',
        targetSeq: -1,
        actorId: 'user-x',
        participants: ['user-x'],
      },
      'evt_1',
    ).valid,
    false,
  );

  // Out-of-bounds ROLLBACK targetSeq >= seq
  assert.equal(
    validateGameEventPayload(
      {
        seq: 3,
        type: 'ROLLBACK',
        cell: -1,
        player: 'SYSTEM',
        targetSeq: 5,
        actorId: 'user-x',
        participants: ['user-x'],
      },
      'evt_3',
    ).valid,
    false,
  );

  // Valid ROLLBACK
  assert.equal(
    validateGameEventPayload(
      {
        seq: 3,
        type: 'ROLLBACK',
        cell: -1,
        player: 'SYSTEM',
        targetSeq: 1,
        actorId: 'user-x',
        participants: ['user-x'],
      },
      'evt_3',
    ).valid,
    true,
  );
});
