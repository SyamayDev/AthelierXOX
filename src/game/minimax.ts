import { evaluateBoard, getAvailableMoves } from './engine';
import type { AiDifficulty, BoardState, PlayerMark } from './types';

function opponentOf(mark: PlayerMark): PlayerMark {
  return mark === 'X' ? 'O' : 'X';
}

/**
 * Depth-weighted Minimax with alpha-beta pruning.
 * Pure deterministic algorithm (no LLMs).
 */
function minimaxScore(
  board: BoardState,
  depth: number,
  isMaximizing: boolean,
  aiMark: PlayerMark,
  humanMark: PlayerMark,
  alpha: number,
  beta: number,
): number {
  const { winner, isDraw } = evaluateBoard(board);
  if (winner === aiMark) return 10 - depth;
  if (winner === humanMark) return depth - 10;
  if (isDraw) return 0;

  const available = getAvailableMoves(board);

  if (isMaximizing) {
    let best = -Infinity;
    for (const cell of available) {
      board[cell] = aiMark;
      const score = minimaxScore(board, depth + 1, false, aiMark, humanMark, alpha, beta);
      board[cell] = null;
      if (score > best) best = score;
      if (best > alpha) alpha = best;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const cell of available) {
      board[cell] = humanMark;
      const score = minimaxScore(board, depth + 1, true, aiMark, humanMark, alpha, beta);
      board[cell] = null;
      if (score < best) best = score;
      if (best < beta) beta = best;
      if (beta <= alpha) break;
    }
    return best;
  }
}

export function findBestMinimaxMove(board: BoardState, aiMark: PlayerMark): number {
  const available = getAvailableMoves(board);
  if (available.length === 0) return -1;

  // Opening shortcut for speed & responsiveness on empty board
  if (available.length === 9) return 4;

  const working: BoardState = [...board] as BoardState;
  const humanMark = opponentOf(aiMark);

  let bestScore = -Infinity;
  let bestMove = available[0];

  for (const cell of available) {
    working[cell] = aiMark;
    const score = minimaxScore(working, 0, false, aiMark, humanMark, -Infinity, Infinity);
    working[cell] = null;
    if (score > bestScore) {
      bestScore = score;
      bestMove = cell;
    }
  }

  return bestMove;
}

export function chooseAiMove(
  board: BoardState,
  aiMark: PlayerMark,
  difficulty: AiDifficulty,
  rng: () => number = Math.random,
): number {
  const available = getAvailableMoves(board);
  if (available.length === 0) return -1;

  if (difficulty === 'unbeatable') {
    return findBestMinimaxMove(board, aiMark);
  }

  if (difficulty === 'medium') {
    // 70% optimal Minimax, 30% random legal move
    if (rng() < 0.7) {
      return findBestMinimaxMove(board, aiMark);
    }
    return available[Math.floor(rng() * available.length)];
  }

  // Easy: 25% optimal Minimax, 75% random legal move
  if (rng() < 0.25) {
    return findBestMinimaxMove(board, aiMark);
  }
  return available[Math.floor(rng() * available.length)];
}
