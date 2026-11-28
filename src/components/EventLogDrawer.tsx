import React from 'react';
import { History, RotateCcw, X } from 'lucide-react';
import { CELL_LABELS } from '../game/engine';
import type { GameEvent } from '../game/types';

interface EventLogDrawerProps {
  open: boolean;
  events: readonly GameEvent[];
  activeHeadSeq: number;
  canRollback: boolean;
  onClose: () => void;
  onRestoreToSeq: (seq: number) => void;
}

export const EventLogDrawer: React.FC<EventLogDrawerProps> = ({
  open,
  events,
  activeHeadSeq,
  canRollback,
  onClose,
  onRestoreToSeq,
}) => {
  if (!open) return null;

  return (
    <aside
      aria-label="Firestore Event Sourcing Log"
      className="pointer-events-auto fixed right-4 top-16 z-30 flex max-h-[62vh] w-[calc(100vw-2rem)] sm:w-[320px] flex-col rounded-xl border border-[#f4f1ea]/14 bg-[#151b24] shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-[#f4f1ea]/10 px-4 py-3">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-[#f59e0b]" aria-hidden="true" />
          <h2 className="font-display text-sm font-semibold text-[#f4f1ea]">
            Event Stream ({events.length})
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Event Stream"
          className="rounded-lg p-1.5 text-[#f4f1ea]/65 hover:bg-[#f4f1ea]/10 hover:text-[#f4f1ea]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="atelier-scroll flex-1 overflow-y-auto p-3">
        {events.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#f4f1ea]/55">
            No events appended yet. Place a piece on the board to record evt_1.
          </p>
        ) : (
          <ol className="flex flex-col gap-2">
            {[...events].reverse().map((ev) => {
              const isHead = ev.seq === activeHeadSeq;
              return (
                <li
                  key={ev.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#f4f1ea]/10 bg-[#1a222d] px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular font-semibold text-[#f4f1ea]/80">
                        #{ev.seq}
                      </span>
                      <span
                        className={
                          ev.type === 'ROLLBACK'
                            ? 'font-semibold text-[#f59e0b]'
                            : ev.player === 'X'
                              ? 'font-semibold text-[#2dd4bf]'
                              : 'font-semibold text-[#f59e0b]'
                        }
                      >
                        {ev.type === 'MOVE'
                          ? `MOVE ${ev.player} → ${CELL_LABELS[ev.cell] ?? ev.cell}`
                          : `ROLLBACK → seq ${ev.targetSeq}`}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#f4f1ea]/50">
                      {ev.id}
                      {isHead ? ' · Current Head' : ''}
                    </div>
                  </div>

                  {canRollback && !isHead && (
                    <button
                      type="button"
                      onClick={() => onRestoreToSeq(ev.seq)}
                      aria-label={`Restore game to event ${ev.seq}`}
                      className="inline-flex items-center gap-1 rounded-md border border-[#f4f1ea]/15 bg-[#12171f] px-2 py-1 text-[11px] font-medium text-[#f4f1ea]/85 hover:border-[#2dd4bf]/60 hover:text-[#2dd4bf] whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span>Restore</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </aside>
  );
};
