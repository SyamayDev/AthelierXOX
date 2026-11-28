export type PlayerMark = 'X' | 'O';
export type CellValue = PlayerMark | null;
export type BoardState = [
  CellValue,
  CellValue,
  CellValue,
  CellValue,
  CellValue,
  CellValue,
  CellValue,
  CellValue,
  CellValue,
];

export type MatchMode = 'ai' | 'multiplayer';
export type AiDifficulty = 'easy' | 'medium' | 'unbeatable';
export type MatchStatus = 'waiting' | 'active' | 'archived';
export type MatchOutcome = 'in_progress' | 'x_won' | 'o_won' | 'draw';
export type GameScreenState = 'title' | 'playing' | 'paused' | 'gameover';

export type EventType = 'MOVE' | 'ROLLBACK';

export interface BaseGameEvent {
  id: string;
  seq: number;
  type: EventType;
  actorId: string;
  participants: string[];
  createdAtMs: number;
}

export interface MoveEvent extends BaseGameEvent {
  type: 'MOVE';
  cell: number;
  player: PlayerMark;
  targetSeq: -1;
}

export interface RollbackEvent extends BaseGameEvent {
  type: 'ROLLBACK';
  cell: -1;
  player: 'SYSTEM';
  targetSeq: number;
}

export type GameEvent = MoveEvent | RollbackEvent;

export interface TurnSnapshot {
  turnIndex: number;
  seq: number;
  move: MoveEvent | null;
  board: BoardState;
  nextTurn: PlayerMark;
  winner: PlayerMark | null;
  winningLine: [number, number, number] | null;
  isDraw: boolean;
  matchOutcome: MatchOutcome;
}

export interface ReconstructedState {
  board: BoardState;
  nextTurn: PlayerMark;
  winner: PlayerMark | null;
  winningLine: [number, number, number] | null;
  isDraw: boolean;
  matchOutcome: MatchOutcome;
  activeMoves: MoveEvent[];
  turnSnapshots: TurnSnapshot[];
  currentSeq: number;
  activeHeadSeq: number;
  orderedEvents: GameEvent[];
}

export interface GameMatchDoc {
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
  createdAtMs: number;
  updatedAtMs: number;
}
