import React, { useState } from 'react';
import {
  ArrowRight,
  History,
  Play,
  RotateCcw,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import type { AiDifficulty, GameMatchDoc, PlayerMark, ReconstructedState } from '../game/types';
import { normalizeGameCodeInput } from '../game/validation';

interface PauseModalProps {
  open: boolean;
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  open,
  onResume,
  onRestart,
  onReturnTitle,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#090d12]/75 p-4"
    >
      <div className="w-full max-w-sm rounded-2xl border border-[#f4f1ea]/15 bg-[#151b24] p-6 shadow-2xl">
        <h2 id="pause-title" className="font-display text-2xl font-bold text-[#f4f1ea]">
          Match Paused
        </h2>
        <p className="mt-1.5 text-sm text-[#f4f1ea]/65">
          Your event-sourced match timeline remains preserved.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#2dd4bf] px-4 py-2.5 text-sm font-semibold text-[#0b1218] hover:bg-[#5eead4]"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            <span>Resume Match</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#f4f1ea]/15 bg-[#1b2330] px-4 py-2.5 text-sm font-medium text-[#f4f1ea] hover:bg-[#232d3d]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset Board (Append Rollback)</span>
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#f4f1ea]/12 bg-transparent px-4 py-2.5 text-sm font-medium text-[#f4f1ea]/75 hover:bg-[#1b2330] hover:text-[#f4f1ea]"
          >
            Return to Title
          </button>
        </div>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  open: boolean;
  reconstructed: ReconstructedState;
  humanMark: PlayerMark | null;
  onPlayAgain: () => void;
  onInspectTimeline: () => void;
  onReturnTitle: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  open,
  reconstructed,
  humanMark,
  onPlayAgain,
  onInspectTimeline,
  onReturnTitle,
}) => {
  if (!open) return null;

  let heading = 'Match Draw';
  let accentClass = 'text-[#f4f1ea]';
  if (reconstructed.winner) {
    if (humanMark && reconstructed.winner === humanMark) {
      heading = 'Victory';
      accentClass = 'text-[#2dd4bf]';
    } else if (humanMark && reconstructed.winner !== humanMark) {
      heading = 'Defeat';
      accentClass = 'text-[#f59e0b]';
    } else {
      heading = `Player ${reconstructed.winner} Wins`;
      accentClass = reconstructed.winner === 'X' ? 'text-[#2dd4bf]' : 'text-[#f59e0b]';
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#090d12]/72 p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#f4f1ea]/16 bg-[#151b24] p-6 shadow-2xl">
        <div className="flex items-center gap-3">
          <Trophy className={`h-6 w-6 ${accentClass}`} aria-hidden="true" />
          <h2 id="gameover-title" className={`font-display text-2xl font-bold ${accentClass}`}>
            {heading}
          </h2>
        </div>

        {/* 3 Tabular Match Stats */}
        <div className="mt-5 grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-[#f4f1ea]/10 bg-[#1a222d] p-3">
            <div className="text-[11px] text-[#f4f1ea]/55">Turns Played</div>
            <div className="font-mono-tabular mt-1 text-xl font-bold text-[#f4f1ea]">
              {reconstructed.activeMoves.length}
            </div>
          </div>
          <div className="rounded-xl border border-[#f4f1ea]/10 bg-[#1a222d] p-3">
            <div className="text-[11px] text-[#f4f1ea]/55">Events Logged</div>
            <div className="font-mono-tabular mt-1 text-xl font-bold text-[#f4f1ea]">
              {reconstructed.orderedEvents.length}
            </div>
          </div>
          <div className="rounded-xl border border-[#f4f1ea]/10 bg-[#1a222d] p-3">
            <div className="text-[11px] text-[#f4f1ea]/55">Result</div>
            <div className="font-mono-tabular mt-1 text-xl font-bold text-[#f59e0b]">
              {reconstructed.winner ?? 'Draw'}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#2dd4bf] px-4 py-2.5 text-sm font-semibold text-[#0b1218] hover:bg-[#5eead4]"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            <span>Play Again</span>
          </button>

          <button
            type="button"
            onClick={onInspectTimeline}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#f59e0b]/45 bg-[#231f16] px-4 py-2.5 text-sm font-medium text-[#f59e0b] hover:bg-[#2d261a]"
          >
            <History className="h-4 w-4" aria-hidden="true" />
            <span>Inspect &amp; Restore Prior Turn</span>
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#f4f1ea]/12 px-4 py-2.5 text-sm font-medium text-[#f4f1ea]/75 hover:bg-[#1b2330] hover:text-[#f4f1ea]"
          >
            Return to Title
          </button>
        </div>
      </div>
    </div>
  );
};

interface MatchesModalProps {
  open: boolean;
  matches: readonly GameMatchDoc[];
  currentMatchId: string | null;
  aiDifficulty: AiDifficulty;
  busy: boolean;
  onClose: () => void;
  onCreateCloudAi: (diff: AiDifficulty) => void;
  onCreateMultiplayer: () => void;
  onJoinByCode: (code: string) => void;
  onSelectMatch: (match: GameMatchDoc) => void;
}

export const MatchesModal: React.FC<MatchesModalProps> = ({
  open,
  matches,
  currentMatchId,
  aiDifficulty,
  busy,
  onClose,
  onCreateCloudAi,
  onCreateMultiplayer,
  onJoinByCode,
  onSelectMatch,
}) => {
  const [joinCode, setJoinCode] = useState('');

  if (!open) return null;

  const submitJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeGameCodeInput(joinCode);
    if (cleaned.length >= 4) {
      onJoinByCode(cleaned);
      setJoinCode('');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="matches-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#090d12]/75 p-4"
    >
      <div className="flex max-h-[84vh] w-full max-w-lg flex-col rounded-2xl border border-[#f4f1ea]/15 bg-[#151b24] p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 id="matches-title" className="font-display text-xl font-bold text-[#f4f1ea]">
            Cloud Matches
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Cloud Matches"
            className="rounded-lg p-1.5 text-[#f4f1ea]/65 hover:bg-[#f4f1ea]/10 hover:text-[#f4f1ea]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => onCreateCloudAi(aiDifficulty)}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#2dd4bf] px-4 py-2 text-xs font-semibold text-[#0b1218] hover:bg-[#5eead4] disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            <span>New Cloud AI Match</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onCreateMultiplayer}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[#f59e0b]/45 bg-[#231f16] px-4 py-2 text-xs font-semibold text-[#f59e0b] hover:bg-[#2d261a] disabled:opacity-50"
          >
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New Multiplayer Match</span>
          </button>
        </div>

        <form onSubmit={submitJoin} className="mt-3 flex gap-2">
          <label htmlFor="modal-join-code" className="sr-only">
            Join match code
          </label>
          <input
            id="modal-join-code"
            type="text"
            value={joinCode}
            onChange={(e) => setJoinCode(normalizeGameCodeInput(e.target.value))}
            placeholder="Enter share code (e.g. K7M9P2)"
            maxLength={16}
            className="font-mono-tabular min-h-[40px] flex-1 rounded-xl border border-[#f4f1ea]/15 bg-[#0e1319] px-3 text-sm uppercase tracking-wider text-[#f4f1ea] placeholder:text-[#f4f1ea]/35 focus:border-[#2dd4bf] focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy || joinCode.length < 4}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#f4f1ea]/15 bg-[#1b2330] px-4 text-xs font-semibold text-[#f4f1ea] hover:border-[#2dd4bf]/60 disabled:opacity-40"
          >
            <span>Join</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </form>

        <div className="atelier-scroll mt-5 flex-1 overflow-y-auto border-t border-[#f4f1ea]/10 pt-3">
          {matches.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#f4f1ea]/55">
              No active cloud matches yet. Start one above to persist events in Firestore.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {matches.map((m) => {
                const isCurrent = m.id === currentMatchId;
                return (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => onSelectMatch(m)}
                      className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                        isCurrent
                          ? 'border-[#2dd4bf]/70 bg-[#2dd4bf]/10'
                          : 'border-[#f4f1ea]/10 bg-[#1a222d] hover:border-[#f4f1ea]/30'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#f4f1ea]">
                          <span className="font-mono-tabular text-[#f59e0b]">
                            {m.id}
                          </span>
                          <span>·</span>
                          <span>
                            {m.mode === 'multiplayer'
                              ? `${m.playerXName} vs ${m.playerOName}`
                              : `vs ${m.playerOName}`}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#f4f1ea]/55">
                          {m.status === 'waiting'
                            ? 'Waiting for friend'
                            : m.matchOutcome === 'in_progress'
                              ? 'In progress'
                              : m.matchOutcome.replace('_', ' ')}
                          {' · '}
                          <span className="font-mono-tabular">
                            {m.eventCount} events
                          </span>
                        </div>
                      </div>
                      <span className="text-xs font-medium text-[#2dd4bf]">
                        {isCurrent ? 'Active' : 'Open'}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
