import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyBoard, evaluateBoard, getAvailableMoves } from './engine';
import { chooseAiMove, findBestMinimaxMove } from './minimax';
import type { BoardState } from './types';

test('Minimax AI takes immediate winning move', () => {
  const board: BoardState = ['O', 'O', null, 'X', 'X', null, null, null, null];
  const move = findBestMinimaxMove(board, 'O');
  assert.equal(move, 2);
});

test('Minimax AI blocks opponent immediate threat', () => {
  const board: BoardState = ['X', 'X', null, 'O', null, null, null, null, null];
  const move = findBestMinimaxMove(board, 'O');
  assert.equal(move, 2);
});

test('Unbeatable Minimax AI never loses across all 9 possible human opening moves', () => {
  function playAllLines(board: BoardState, turn: 'X' | 'O'): void {
    const evalRes = evaluateBoard(board);
    if (evalRes.matchOutcome !== 'in_progress') {
      assert.notEqual(evalRes.winner, 'X', 'Unbeatable O must never lose to X');
      return;
    }

    if (turn === 'X') {
      for (const move of getAvailableMoves(board)) {
        const next: BoardState = [...board] as BoardState;
        next[move] = 'X';
        playAllLines(next, 'O');
      }
    } else {
      const aiMove = chooseAiMove(board, 'O', 'unbeatable');
      assert.equal(board[aiMove], null);
      const next: BoardState = [...board] as BoardState;
      next[aiMove] = 'O';
      playAllLines(next, 'X');
    }
  }

  playAllLines(createEmptyBoard(), 'X');
});
