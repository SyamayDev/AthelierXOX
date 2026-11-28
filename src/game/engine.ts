import type {
  BoardState,
  GameEvent,
  MatchOutcome,
  MoveEvent,
  PlayerMark,
  ReconstructedState,
  TurnSnapshot,
} from './types';

export const WINNING_LINES: readonly [number, number, number][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export const CELL_LABELS: readonly string[] = [
  'A1', 'B1', 'C1',
  'A2', 'B2', 'C2',
  'A3', 'B3', 'C3',
];

export function createEmptyBoard(): BoardState {
  return [null, null, null, null, null, null, null, null, null];
}

export interface WinEvaluation {
  winner: PlayerMark | null;
  winningLine: [number, number, number] | null;
  isDraw: boolean;
  matchOutcome: MatchOutcome;
}

export function evaluateBoard(board: BoardState): WinEvaluation {
  for (const line of WINNING_LINES) {
    const [a, b, c] = line;
    const mark = board[a];
    if (mark && mark === board[b] && mark === board[c]) {
      return {
        winner: mark,
        winningLine: line,
        isDraw: false,
        matchOutcome: mark === 'X' ? 'x_won' : 'o_won',
      };
    }
  }

  const isDraw = board.every((cell) => cell !== null);
  return {
    winner: null,
    winningLine: null,
    isDraw,
    matchOutcome: isDraw ? 'draw' : 'in_progress',
  };
}

export function getAvailableMoves(board: BoardState): number[] {
  const moves: number[] = [];
  for (let i = 0; i < 9; i++) {
    if (board[i] === null) moves.push(i);
  }
  return moves;
}

function buildBoardFromMoves(moves: readonly MoveEvent[]): {
  board: BoardState;
  nextTurn: PlayerMark;
  evalResult: WinEvaluation;
} {
  const board = createEmptyBoard();
  for (const move of moves) {
    if (move.cell >= 0 && move.cell <= 8 && board[move.cell] === null) {
      board[move.cell] = move.player;
    }
  }
  const nextTurn: PlayerMark = moves.length % 2 === 0 ? 'X' : 'O';
  const evalResult = evaluateBoard(board);
  return { board, nextTurn, evalResult };
}

/**
 * Pure event-sourcing reducer: reconstructs the complete board state, turn snapshots,
 * and active move branch by replaying an append-only stream of MOVE and ROLLBACK events.
 */
export function replayEvents(events: readonly GameEvent[]): ReconstructedState {
  const orderedEvents = [...events].sort((a, b) => a.seq - b.seq);
  const snapshotsBySeq = new Map<number, MoveEvent[]>();
  snapshotsBySeq.set(0, []);

  let activeMoves: MoveEvent[] = [];

  for (const event of orderedEvents) {
    if (event.type === 'MOVE') {
      const current = buildBoardFromMoves(activeMoves);
      const isLegal =
        current.evalResult.matchOutcome === 'in_progress' &&
        event.cell >= 0 &&
        event.cell <= 8 &&
        current.board[event.cell] === null &&
        event.player === current.nextTurn;

      if (isLegal) {
        activeMoves = [...activeMoves, event];
      }
      snapshotsBySeq.set(event.seq, [...activeMoves]);
    } else if (event.type === 'ROLLBACK') {
      const targetBranch = snapshotsBySeq.get(event.targetSeq);
      if (targetBranch) {
        activeMoves = [...targetBranch];
      }
      snapshotsBySeq.set(event.seq, [...activeMoves]);
    }
  }

  // Build turn-by-turn snapshots for the current active branch (Turn 0 = empty start)
  const turnSnapshots: TurnSnapshot[] = [];
  const initialEval = evaluateBoard(createEmptyBoard());
  turnSnapshots.push({
    turnIndex: 0,
    seq: 0,
    move: null,
    board: createEmptyBoard(),
    nextTurn: 'X',
    winner: initialEval.winner,
    winningLine: initialEval.winningLine,
    isDraw: initialEval.isDraw,
    matchOutcome: initialEval.matchOutcome,
  });

  const prefixMoves: MoveEvent[] = [];
  for (let i = 0; i < activeMoves.length; i++) {
    const move = activeMoves[i];
    prefixMoves.push(move);
    const { board, nextTurn, evalResult } = buildBoardFromMoves(prefixMoves);
    turnSnapshots.push({
      turnIndex: i + 1,
      seq: move.seq,
      move,
      board,
      nextTurn,
      winner: evalResult.winner,
      winningLine: evalResult.winningLine,
      isDraw: evalResult.isDraw,
      matchOutcome: evalResult.matchOutcome,
    });
  }

  const head = turnSnapshots[turnSnapshots.length - 1];
  const currentSeq = orderedEvents.length > 0 ? orderedEvents[orderedEvents.length - 1].seq : 0;

  return {
    board: head.board,
    nextTurn: head.nextTurn,
    winner: head.winner,
    winningLine: head.winningLine,
    isDraw: head.isDraw,
    matchOutcome: head.matchOutcome,
    activeMoves,
    turnSnapshots,
    currentSeq,
    activeHeadSeq: head.seq,
    orderedEvents,
  };
}

export function canPlaceMove(state: ReconstructedState, cell: number, player: PlayerMark): boolean {
  if (state.matchOutcome !== 'in_progress') return false;
  if (cell < 0 || cell > 8) return false;
  if (state.board[cell] !== null) return false;
  return state.nextTurn === player;
}
