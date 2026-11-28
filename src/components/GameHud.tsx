import React from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  History,
  Layers,
  Palette,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CELL_LABELS } from '../game/engine';
import type {
  AiDifficulty,
  GameMatchDoc,
  PlayerMark,
  ReconstructedState,
  TurnSnapshot,
} from '../game/types';
import type { CameraPreset } from '../three/BoardSceneManager';

interface GameHudProps {
  matchMode: 'practice' | 'cloud';
  cloudMatch: GameMatchDoc | null;
  reconstructed: ReconstructedState;
  previewTurnIndex: number | null;
  activeSnapshot: TurnSnapshot;
  humanMark: PlayerMark | null;
  aiDifficulty: AiDifficulty;
  aiThinking: boolean;
  dockCollapsed: boolean;
  eventLogOpen: boolean;
  themeDrawerOpen: boolean;
  muted: boolean;
  cameraPreset: CameraPreset;
  copiedField: 'code' | 'link' | null;
  actionBusy: boolean;
  actionError: string | null;
  isSignedIn: boolean;
  onCellClick: (cellIndex: number) => void;
  onSelectPreviewTurn: (turnIndex: number | null) => void;
  onRestoreToSeq: (seq: number) => void;
  onChangeAiDifficulty: (diff: AiDifficulty) => void;
  onToggleDock: () => void;
  onToggleEventLog: () => void;
  onToggleThemeDrawer: () => void;
  onToggleMute: () => void;
  onCycleCamera: () => void;
  onOpenPause: () => void;
  onOpenMatches: () => void;
  onCopyShare: (kind: 'code' | 'link') => void;
  onResetMatch: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  matchMode,
  cloudMatch,
  reconstructed,
  previewTurnIndex,
  activeSnapshot,
  humanMark,
  aiDifficulty,
  aiThinking,
  dockCollapsed,
  eventLogOpen,
  themeDrawerOpen,
  muted,
  cameraPreset,
  copiedField,
  actionBusy,
  actionError,
  isSignedIn,
  onCellClick,
  onSelectPreviewTurn,
  onRestoreToSeq,
  onChangeAiDifficulty,
  onToggleDock,
  onToggleEventLog,
  onToggleThemeDrawer,
  onToggleMute,
  onCycleCamera,
  onOpenPause,
  onOpenMatches,
  onCopyShare,
  onResetMatch,
}) => {
  const isPreviewing =
    previewTurnIndex !== null &&
    previewTurnIndex !== reconstructed.turnSnapshots.length - 1;

  const isWaitingForFriend =
    matchMode === 'cloud' &&
    cloudMatch?.mode === 'multiplayer' &&
    cloudMatch.status === 'waiting';

  const canHumanMoveNow =
    !isPreviewing &&
    !isWaitingForFriend &&
    !aiThinking &&
    !actionBusy &&
    reconstructed.matchOutcome === 'in_progress' &&
    (humanMark === null || reconstructed.nextTurn === humanMark);

  const playerXLabel =
    matchMode === 'cloud' && cloudMatch ? cloudMatch.playerXName : 'You (X)';
  const playerOLabel =
    matchMode === 'cloud' && cloudMatch
      ? cloudMatch.playerOName
      : `Minimax (${aiDifficulty.charAt(0).toUpperCase()}${aiDifficulty.slice(1)})`;

  const activeTurnCount = reconstructed.activeMoves.length;
  const displayedTurn = activeSnapshot.turnIndex;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4 md:p-5">
      {/* Top Perimeter Row */}
      <div className="flex flex-col-reverse items-stretch gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        {/* Top-Left World-Matched Match & Turn Status Cluster */}
        <div className="pointer-events-auto flex flex-col gap-1.5 sm:gap-2 rounded-xl border border-[#f4f1ea]/12 bg-[#141a23]/92 px-3 py-2 sm:px-4 sm:py-3 shadow-lg">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] sm:text-xs text-[#f4f1ea]/65">
            <span className="font-semibold text-[#f4f1ea]">
              {matchMode === 'cloud' && cloudMatch
                ? cloudMatch.mode === 'multiplayer'
                  ? `Multiplayer · ${cloudMatch.id}`
                  : `Cloud AI · ${cloudMatch.id}`
                : 'Practice vs Minimax AI'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              Turn {displayedTurn}
              {isPreviewing ? ` / ${activeTurnCount} (Preview)` : ''}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              Events {reconstructed.orderedEvents.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {/* Player X readout */}
            <div
              className={`flex items-center gap-1.5 sm:gap-2 rounded-lg border px-2 py-0.5 sm:px-2.5 sm:py-1 text-xs transition-colors ${
                activeSnapshot.matchOutcome === 'in_progress' &&
                activeSnapshot.nextTurn === 'X'
                  ? 'border-[#2dd4bf]/70 bg-[#2dd4bf]/14 text-[#f4f1ea]'
                  : 'border-[#f4f1ea]/10 bg-[#18202b] text-[#f4f1ea]/70'
              }`}
            >
              <span className="font-mono-tabular font-bold text-[#2dd4bf]">X</span>
              <span className="max-w-[96px] sm:max-w-[120px] truncate font-medium">
                {playerXLabel}
              </span>
              {activeSnapshot.matchOutcome === 'in_progress' &&
                activeSnapshot.nextTurn === 'X' && (
                  <span className="text-[11px] font-semibold text-[#2dd4bf]">
                    Turn
                  </span>
                )}
            </div>

            <span className="text-xs text-[#f4f1ea]/35">vs</span>

            {/* Player O readout */}
            <div
              className={`flex items-center gap-1.5 sm:gap-2 rounded-lg border px-2 py-0.5 sm:px-2.5 sm:py-1 text-xs transition-colors ${
                activeSnapshot.matchOutcome === 'in_progress' &&
                activeSnapshot.nextTurn === 'O'
                  ? 'border-[#f59e0b]/70 bg-[#f59e0b]/14 text-[#f4f1ea]'
                  : 'border-[#f4f1ea]/10 bg-[#18202b] text-[#f4f1ea]/70'
              }`}
            >
              <span className="font-mono-tabular font-bold text-[#f59e0b]">O</span>
              <span className="max-w-[130px] sm:max-w-[175px] truncate font-medium">
                {playerOLabel}
              </span>
              {activeSnapshot.matchOutcome === 'in_progress' &&
                activeSnapshot.nextTurn === 'O' && (
                  <span className="text-[11px] font-semibold text-[#f59e0b]">
                    {aiThinking ? 'Thinking…' : 'Turn'}
                  </span>
                )}
            </div>
          </div>

          {/* Share code bar when waiting or multiplayer */}
          {matchMode === 'cloud' && cloudMatch?.mode === 'multiplayer' && (
            <div className="flex flex-wrap items-center gap-2 border-t border-[#f4f1ea]/10 pt-2 text-xs">
              <span className="text-[#f4f1ea]/65">
                {isWaitingForFriend ? 'Invite friend:' : 'Match code:'}
              </span>
              <span className="font-mono-tabular font-semibold tracking-wider text-[#f59e0b]">
                {cloudMatch.id}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onCopyShare('code');
                }}
                className="inline-flex items-center gap-1 rounded-md border border-[#f4f1ea]/14 bg-[#1a222d] px-2 py-1 text-[11px] font-medium text-[#f4f1ea] hover:border-[#2dd4bf]/55 whitespace-nowrap shrink-0"
              >
                {copiedField === 'code' ? (
                  <Check className="h-3 w-3 text-[#2dd4bf]" aria-hidden="true" />
                ) : (
                  <Copy className="h-3 w-3" aria-hidden="true" />
                )}
                <span>{copiedField === 'code' ? 'Copied' : 'Copy Code'}</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onCopyShare('link');
                }}
                className="inline-flex items-center gap-1 rounded-md border border-[#f4f1ea]/14 bg-[#1a222d] px-2 py-1 text-[11px] font-medium text-[#f4f1ea] hover:border-[#f59e0b]/55 whitespace-nowrap shrink-0"
              >
                {copiedField === 'link' ? (
                  <Check className="h-3 w-3 text-[#2dd4bf]" aria-hidden="true" />
                ) : (
                  <Copy className="h-3 w-3" aria-hidden="true" />
                )}
                <span>{copiedField === 'link' ? 'Link Copied' : 'Copy Link'}</span>
              </button>
            </div>
          )}

          {actionError && (
            <div role="alert" className="text-xs text-rose-300">
              {actionError}
            </div>
          )}
        </div>

        {/* Top-Right Compact Utility Cluster */}
        <div className="pointer-events-auto flex items-center justify-end gap-1.5 sm:gap-2 self-end sm:self-auto">
          {isSignedIn && (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenMatches();
              }}
              aria-label="Cloud Matches & Lobby"
              className="inline-flex h-9 w-9 sm:h-10 sm:w-auto items-center justify-center gap-1.5 rounded-xl border border-[#f4f1ea]/12 bg-[#141a23]/92 sm:px-3 text-xs font-medium text-[#f4f1ea] hover:border-[#f59e0b]/55 whitespace-nowrap shrink-0"
            >
              <Layers className="h-4 w-4 text-[#f59e0b]" aria-hidden="true" />
              <span className="hidden sm:inline">Matches</span>
            </button>
          )}

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onCycleCamera();
            }}
            aria-label={`Camera angle: ${cameraPreset}`}
            className="inline-flex h-9 w-9 sm:h-10 sm:w-auto items-center justify-center gap-1.5 rounded-xl border border-[#f4f1ea]/12 bg-[#141a23]/92 sm:px-3 text-xs font-medium text-[#f4f1ea] hover:border-[#2dd4bf]/55 whitespace-nowrap shrink-0"
          >
            <Camera className="h-4 w-4 text-[#2dd4bf]" aria-hidden="true" />
            <span className="hidden md:inline capitalize">{cameraPreset}</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleThemeDrawer();
            }}
            aria-label="Toggle Board & Surroundings Themes (T)"
            aria-expanded={themeDrawerOpen}
            className={`inline-flex h-9 w-9 sm:h-10 sm:w-auto items-center justify-center gap-1.5 rounded-xl border sm:px-3 text-xs font-medium whitespace-nowrap shrink-0 ${
              themeDrawerOpen
                ? 'border-[#2dd4bf]/70 bg-[#142426] text-[#2dd4bf]'
                : 'border-[#f4f1ea]/12 bg-[#141a23]/92 text-[#f4f1ea] hover:border-[#2dd4bf]/55'
            }`}
          >
            <Palette className="h-4 w-4 text-[#2dd4bf]" aria-hidden="true" />
            <span className="hidden md:inline">Themes</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleEventLog();
            }}
            aria-label="Toggle Event Sourcing Log"
            aria-expanded={eventLogOpen}
            className={`inline-flex h-9 w-9 sm:h-10 sm:w-auto items-center justify-center gap-1.5 rounded-xl border sm:px-3 text-xs font-medium whitespace-nowrap shrink-0 ${
              eventLogOpen
                ? 'border-[#f59e0b]/70 bg-[#232018] text-[#f59e0b]'
                : 'border-[#f4f1ea]/12 bg-[#141a23]/92 text-[#f4f1ea] hover:border-[#f59e0b]/55'
            }`}
          >
            <History className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Events</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Unmute audio (M)' : 'Mute audio (M)'}
            className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-[#f4f1ea]/12 bg-[#141a23]/92 text-[#f4f1ea] hover:border-[#2dd4bf]/55"
          >
            {muted ? (
              <VolumeX className="h-4 w-4 text-[#f4f1ea]/55" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4 text-[#2dd4bf]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenPause();
            }}
            aria-label="Pause Menu (P)"
            className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-[#f4f1ea]/12 bg-[#141a23]/92 text-[#f4f1ea] hover:border-[#f4f1ea]/35"
          >
            <Pause className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Collapsible Unified Bottom Control Dock */}
      <div className="pointer-events-none flex flex-col items-center">
        <div className="pointer-events-auto mb-1.5">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleDock();
            }}
            aria-label={dockCollapsed ? 'Show Controls (H)' : 'Hide Controls (H)'}
            aria-expanded={!dockCollapsed}
            className="inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 border-[#f4f1ea]/14 bg-[#141a23]/94 px-3 py-1 text-[11px] font-medium text-[#f4f1ea]/80 hover:text-[#f4f1ea]"
          >
            {dockCollapsed ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{dockCollapsed ? 'Show Controls [H]' : 'Hide Controls [H]'}</span>
          </button>
        </div>

        {!dockCollapsed && (
          <div className="pointer-events-auto w-full max-w-[920px] rounded-xl md:rounded-2xl border border-[#f4f1ea]/14 bg-[#141a23]/94 px-3 py-2 md:px-4 md:py-3 shadow-2xl">
            {/* Turn Preview / Rollback Action Banner */}
            {isPreviewing && (
              <div className="mb-2 md:mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#f59e0b]/45 bg-[#241f16] px-3 py-1.5 md:px-3.5 md:py-2 text-xs">
                <span className="text-[#f4f1ea]">
                  Previewing{' '}
                  <strong className="font-mono-tabular text-[#f59e0b]">
                    Turn {activeSnapshot.turnIndex}
                  </strong>{' '}
                  state from event history.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => onRestoreToSeq(activeSnapshot.seq)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#f59e0b] px-3 py-1.5 text-xs font-semibold text-[#11161d] hover:bg-[#fbbf24] disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Restore Turn {activeSnapshot.turnIndex}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectPreviewTurn(null)}
                    className="rounded-lg border border-[#f4f1ea]/18 bg-[#18202b] px-3 py-1.5 text-xs font-medium text-[#f4f1ea] hover:bg-[#212b3a] whitespace-nowrap shrink-0"
                  >
                    Return to Live
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between md:gap-3">
              {/* Accessible 3x3 Move Pad (desktop/tablet; mobile players tap 3D board directly) */}
              <div
                role="group"
                aria-label="Board Move Grid"
                className="hidden md:grid grid-cols-3 gap-1 self-start rounded-xl border border-[#f4f1ea]/10 bg-[#0e1319] p-1.5 shrink-0"
              >
                {activeSnapshot.board.map((cell, idx) => {
                  const isWinCell =
                    activeSnapshot.winningLine?.includes(idx) ?? false;
                  const disabled = !canHumanMoveNow || cell !== null;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={disabled}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onCellClick(idx);
                      }}
                      aria-label={
                        cell
                          ? `Cell ${CELL_LABELS[idx]} occupied by ${cell}`
                          : `Place ${reconstructed.nextTurn} at ${CELL_LABELS[idx]} (Key ${idx + 1})`
                      }
                      className={`font-mono-tabular flex h-8 w-8 items-center justify-center rounded-md text-xs font-bold transition-colors ${
                        isWinCell
                          ? 'border border-[#f59e0b] bg-[#f59e0b]/20 text-[#f59e0b]'
                          : cell === 'X'
                            ? 'bg-[#2dd4bf]/15 text-[#2dd4bf]'
                            : cell === 'O'
                              ? 'bg-[#f59e0b]/15 text-[#f59e0b]'
                              : canHumanMoveNow
                                ? 'bg-[#1a222d] text-[#f4f1ea]/45 hover:bg-[#253140] hover:text-[#f4f1ea]'
                                : 'bg-[#151b24] text-[#f4f1ea]/20'
                      }`}
                    >
                      {cell ?? idx + 1}
                    </button>
                  );
                })}
              </div>

              {/* Event-Sourced Turn History Timeline */}
              <div className="flex min-w-0 flex-1 flex-col gap-1 md:gap-1.5">
                <div className="flex items-center justify-between text-[11px] text-[#f4f1ea]/60">
                  <span className="truncate">Turn Timeline (tap any turn to inspect)</span>
                  <span className="font-mono-tabular shrink-0 ml-2">
                    {activeTurnCount} {activeTurnCount === 1 ? 'move' : 'moves'}
                  </span>
                </div>

                <div className="atelier-scroll flex items-center gap-1.5 overflow-x-auto pb-0.5 md:pb-1">
                  {reconstructed.turnSnapshots.map((snap, idx) => {
                    const isHead = idx === reconstructed.turnSnapshots.length - 1;
                    const isSelected =
                      previewTurnIndex === idx ||
                      (previewTurnIndex === null && isHead);
                    return (
                      <button
                        key={`${idx}_${snap.seq}`}
                        type="button"
                        onClick={() => onSelectPreviewTurn(isHead ? null : idx)}
                        className={`font-mono-tabular inline-flex min-h-[30px] md:min-h-[34px] items-center gap-1.5 rounded-lg border px-2 py-0.5 md:px-2.5 md:py-1 text-xs transition-colors whitespace-nowrap shrink-0 ${
                          isSelected
                            ? 'border-[#2dd4bf] bg-[#2dd4bf]/18 text-[#f4f1ea]'
                            : 'border-[#f4f1ea]/12 bg-[#1a222d] text-[#f4f1ea]/75 hover:border-[#f4f1ea]/35 hover:text-[#f4f1ea]'
                        }`}
                      >
                        <span className="font-semibold">T{idx}</span>
                        {snap.move ? (
                          <span
                            className={
                              snap.move.player === 'X'
                                ? 'text-[#2dd4bf]'
                                : 'text-[#f59e0b]'
                            }
                          >
                            {snap.move.player}·{CELL_LABELS[snap.move.cell]}
                          </span>
                        ) : (
                          <span className="text-[#f4f1ea]/55">Start</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Match Controls */}
              <div className="flex items-center justify-between md:justify-end gap-2 shrink-0">
                {(matchMode === 'practice' || cloudMatch?.mode === 'ai') && (
                  <div
                    role="group"
                    aria-label="AI Difficulty"
                    className="flex items-center rounded-lg border border-[#f4f1ea]/12 bg-[#0e1319] p-0.5"
                  >
                    {(['easy', 'medium', 'unbeatable'] as const).map((diff) => (
                      <button
                        key={diff}
                        type="button"
                        onClick={() => onChangeAiDifficulty(diff)}
                        className={`rounded-md px-2 py-1 md:px-2.5 md:py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                          aiDifficulty === diff
                            ? 'bg-[#2dd4bf] text-[#0b1218] font-semibold'
                            : 'text-[#f4f1ea]/70 hover:text-[#f4f1ea]'
                        }`}
                      >
                        {diff.charAt(0).toUpperCase() + diff.slice(1)}
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  disabled={actionBusy || reconstructed.activeMoves.length === 0}
                  onClick={onResetMatch}
                  className="inline-flex min-h-[30px] md:min-h-[34px] items-center gap-1.5 rounded-lg border border-[#f4f1ea]/14 bg-[#1a222d] px-2.5 py-1 md:px-3 md:py-1.5 text-xs font-medium text-[#f4f1ea] hover:border-[#f59e0b]/55 disabled:opacity-40 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
