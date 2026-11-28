import test from 'node:test';
import assert from 'node:assert/strict';
import { canPlaceMove, createEmptyBoard, evaluateBoard, replayEvents } from './engine';
import type { GameEvent, MoveEvent, RollbackEvent } from './types';

function makeMove(seq: number, cell: number, player: 'X' | 'O', actorId = 'user-1'): MoveEvent {
  return {
    id: `evt_${seq}`,
    seq,
    type: 'MOVE',
    cell,
    player,
    targetSeq: -1,
    actorId,
    participants: ['user-1'],
    createdAtMs: seq * 1000,
  };
}

function makeRollback(seq: number, targetSeq: number, actorId = 'user-1'): RollbackEvent {
  return {
    id: `evt_${seq}`,
    seq,
    type: 'ROLLBACK',
    cell: -1,
    player: 'SYSTEM',
    targetSeq,
    actorId,
    participants: ['user-1'],
    createdAtMs: seq * 1000,
  };
}

test('empty event stream reconstructs empty board and Turn 0 snapshot', () => {
  const state = replayEvents([]);
  assert.deepEqual(state.board, createEmptyBoard());
  assert.equal(state.nextTurn, 'X');
  assert.equal(state.winner, null);
  assert.equal(state.matchOutcome, 'in_progress');
  assert.equal(state.turnSnapshots.length, 1);
  assert.equal(state.turnSnapshots[0].seq, 0);
});

test('replays out-of-order events deterministically by seq and detects win', () => {
  const events: GameEvent[] = [
    makeMove(5, 2, 'X'),
    makeMove(2, 3, 'O'),
    makeMove(1, 0, 'X'),
    makeMove(4, 4, 'O'),
    makeMove(3, 1, 'X'),
  ];
  const state = replayEvents(events);
  assert.equal(state.winner, 'X');
  assert.deepEqual(state.winningLine, [0, 1, 2]);
  assert.equal(state.matchOutcome, 'x_won');
  assert.equal(state.turnSnapshots.length, 6);
  assert.equal(canPlaceMove(state, 8, 'O'), false);
});

test('ROLLBACK restores board to prior turn and allows branching new moves', () => {
  const events: GameEvent[] = [
    makeMove(1, 4, 'X'), // T1: X at center
    makeMove(2, 0, 'O'), // T2: O at top-left
    makeMove(3, 1, 'X'), // T3: X at top-center
    makeMove(4, 7, 'O'), // T4: O at bottom-center
    makeRollback(5, 2),   // Restore back to seq 2 (T2)
    makeMove(6, 8, 'X'), // New T3: X at bottom-right
  ];

  const state = replayEvents(events);
  assert.equal(state.activeMoves.length, 3);
  assert.equal(state.board[4], 'X');
  assert.equal(state.board[0], 'O');
  assert.equal(state.board[1], null);
  assert.equal(state.board[7], null);
  assert.equal(state.board[8], 'X');
  assert.equal(state.nextTurn, 'O');
  assert.equal(state.turnSnapshots.length, 4); // T0, T1, T2, T3
  assert.equal(state.activeHeadSeq, 6);
  assert.equal(state.currentSeq, 6);
});

test('ROLLBACK to seq 0 resets board to initial empty state while preserving audit trail', () => {
  const events: GameEvent[] = [
    makeMove(1, 0, 'X'),
    makeMove(2, 4, 'O'),
    makeRollback(3, 0),
  ];

  const state = replayEvents(events);
  assert.deepEqual(state.board, createEmptyBoard());
  assert.equal(state.nextTurn, 'X');
  assert.equal(state.activeMoves.length, 0);
  assert.equal(state.orderedEvents.length, 3);
});

test('ROLLBACK after a finished game re-opens play from the restored turn', () => {
  const events: GameEvent[] = [
    makeMove(1, 0, 'X'),
    makeMove(2, 3, 'O'),
    makeMove(3, 1, 'X'),
    makeMove(4, 4, 'O'),
    makeMove(5, 2, 'X'), // X wins!
    makeRollback(6, 4),   // Roll back before winning move
  ];

  const state = replayEvents(events);
  assert.equal(state.winner, null);
  assert.equal(state.matchOutcome, 'in_progress');
  assert.equal(state.nextTurn, 'X');
  assert.equal(canPlaceMove(state, 2, 'X'), true);
});

test('evaluateBoard detects draw correctly', () => {
  const drawBoard = ['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X'] as const;
  const result = evaluateBoard([...drawBoard]);
  assert.equal(result.winner, null);
  assert.equal(result.isDraw, true);
  assert.equal(result.matchOutcome, 'draw');
});
