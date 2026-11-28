import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import { LogIn, LogOut, Palette, Play, Users, ArrowRight } from 'lucide-react';
import { normalizeGameCodeInput } from '../game/validation';

interface TitleScreenProps {
  user: User | null;
  authLoading: boolean;
  authError: string | null;
  pendingJoinCode: string | null;
  busyAction: string | null;
  themeDrawerOpen: boolean;
  onStartAi: () => void;
  onCreateMultiplayer: () => void;
  onJoinByCode: (code: string) => void;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onToggleThemeDrawer: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  user,
  authLoading,
  authError,
  pendingJoinCode,
  busyAction,
  themeDrawerOpen,
  onStartAi,
  onCreateMultiplayer,
  onJoinByCode,
  onSignInGoogle,
  onSignOut,
  onToggleThemeDrawer,
}) => {
  const [joinCode, setJoinCode] = useState(pendingJoinCode ?? '');

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalizeGameCodeInput(joinCode);
    if (clean.length >= 4) {
      onJoinByCode(clean);
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 md:px-10 md:py-4">
      {/* Top quiet auth line + theme button */}
      <div className="flex items-center justify-between gap-4">
        <div className="pointer-events-auto flex items-center gap-3 rounded-lg bg-[#11161d]/78 px-3 py-1.5 text-xs text-[#f4f1ea]/85">
          {authLoading ? (
            <span>Checking account…</span>
          ) : user ? (
            <>
              <span className="font-medium text-[#f4f1ea]">
                {user.displayName || 'Player'}
              </span>
              <span aria-hidden="true">·</span>
              <span>Cloud sync active</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1 text-[#f4f1ea]/80 underline-offset-4 hover:text-[#f4f1ea] hover:underline focus-visible:outline-2 focus-visible:outline-[#2dd4bf]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </>
          ) : (
            <span>Practice offline or sign in with Google for cloud &amp; multiplayer</span>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleThemeDrawer}
          aria-label="Board and Surroundings Themes"
          aria-expanded={themeDrawerOpen}
          className={`pointer-events-auto inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            themeDrawerOpen
              ? 'border-[#2dd4bf]/70 bg-[#142426] text-[#2dd4bf]'
              : 'border-[#f4f1ea]/15 bg-[#141a23]/92 text-[#f4f1ea] hover:border-[#2dd4bf]/55'
          }`}
        >
          <Palette className="h-4 w-4 text-[#2dd4bf]" aria-hidden="true" />
          <span>Themes</span>
        </button>
      </div>

      {/* Left Negative-Space Lockup & Actions */}
      <div className="pointer-events-auto my-auto max-w-[440px] rounded-2xl border border-[#f4f1ea]/12 bg-[#11161d]/82 p-6 shadow-xl">
        {/* Bespoke inline SVG Title Emblem */}
        <svg
          viewBox="0 0 380 86"
          className="h-auto w-full max-w-[360px]"
          role="img"
          aria-label="Atelier OXO"
        >
          {/* Geometric X/O Crest */}
          <rect
            x="2"
            y="8"
            width="64"
            height="64"
            rx="12"
            fill="#18202b"
            stroke="#d4a853"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />
          <path
            d="M18 24 L34 40 M34 24 L18 40"
            stroke="#2dd4bf"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <circle
            cx="47"
            cy="52"
            r="9.5"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="4"
          />
          <line
            x1="15"
            y1="52"
            x2="31"
            y2="52"
            stroke="#f4f1ea"
            strokeOpacity="0.22"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <line
            x1="47"
            y1="22"
            x2="47"
            y2="35"
            stroke="#f4f1ea"
            strokeOpacity="0.22"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Wordmark */}
          <text
            x="84"
            y="43"
            fill="#f4f1ea"
            fontFamily="Bricolage Grotesque, sans-serif"
            fontWeight="700"
            fontSize="36"
            letterSpacing="-0.02em"
          >
            Atelier OXO
          </text>
          <text
            x="86"
            y="66"
            fill="#f4f1ea"
            fillOpacity="0.65"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="500"
            fontSize="13.5"
            letterSpacing="0.02em"
          >
            Event-sourced 3D tabletop studio
          </text>
        </svg>

        {pendingJoinCode && (
          <div className="mt-4 rounded-lg border border-[#f59e0b]/35 bg-[#18202b] px-4 py-2.5 text-sm text-[#f4f1ea]">
            Invite detected for match{' '}
            <span className="font-mono-tabular font-semibold text-[#f59e0b]">
              {pendingJoinCode}
            </span>
            {!user && ' — sign in with Google below to join.'}
          </div>
        )}

        {authError && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-rose-400/35 bg-[#24161b] px-4 py-2.5 text-xs text-rose-200"
          >
            {authError}
          </div>
        )}

        {/* Primary Action Cluster (<= 3 menu actions) */}
        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            data-start="true"
            disabled={Boolean(busyAction)}
            onClick={onStartAi}
            className="inline-flex min-h-[46px] items-center justify-center gap-2.5 rounded-xl bg-[#2dd4bf] px-5 py-3 text-sm font-semibold text-[#0b1218] transition-transform duration-150 hover:bg-[#5eead4] active:scale-[0.98] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            <span>
              {busyAction === 'create-ai'
                ? 'Preparing match…'
                : user
                  ? 'Start Match vs Minimax AI'
                  : 'Play Practice vs Minimax AI'}
            </span>
          </button>

          {user ? (
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={onCreateMultiplayer}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#f4f1ea]/16 bg-[#18202b] px-4 py-2.5 text-sm font-medium text-[#f4f1ea] transition-colors duration-150 hover:border-[#f59e0b]/55 hover:bg-[#1e2836] disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Users className="h-4 w-4 text-[#f59e0b]" aria-hidden="true" />
                <span>
                  {busyAction === 'create-mp' ? 'Creating…' : 'New Multiplayer'}
                </span>
              </button>

              <form onSubmit={handleJoinSubmit} className="flex flex-1 gap-1.5">
                <label htmlFor="title-join-code" className="sr-only">
                  Enter share code
                </label>
                <input
                  id="title-join-code"
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(normalizeGameCodeInput(e.target.value))}
                  placeholder="CODE"
                  maxLength={16}
                  className="font-mono-tabular min-h-[44px] w-full min-w-[96px] rounded-xl border border-[#f4f1ea]/16 bg-[#141a23] px-3 text-center text-sm uppercase tracking-wider text-[#f4f1ea] placeholder:text-[#f4f1ea]/35 focus:border-[#2dd4bf] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={Boolean(busyAction) || joinCode.trim().length < 4}
                  aria-label="Join match by code"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#f4f1ea]/16 bg-[#18202b] px-3.5 text-sm font-medium text-[#f4f1ea] transition-colors hover:border-[#2dd4bf]/60 hover:bg-[#1e2836] disabled:opacity-40 whitespace-nowrap shrink-0"
                >
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            </div>
          ) : (
            <button
              type="button"
              disabled={Boolean(busyAction) || authLoading}
              onClick={onSignInGoogle}
              className="inline-flex min-h-[44px] items-center justify-center gap-2.5 rounded-xl border border-[#f4f1ea]/18 bg-[#18202b] px-5 py-2.5 text-sm font-medium text-[#f4f1ea] transition-colors duration-150 hover:border-[#f59e0b]/60 hover:bg-[#1e2836] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <LogIn className="h-4 w-4 text-[#f59e0b]" aria-hidden="true" />
              <span>
                {busyAction === 'signin'
                  ? 'Signing in…'
                  : 'Sign in with Google (Cloud & Multiplayer)'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Single flat borderless control hint line */}
      <div className="self-start rounded-lg bg-[#11161d]/78 px-3 py-1.5 text-xs text-[#f4f1ea]/80">
        Click board tile or keys 1–9 · Drag to orbit · Enter or Space to start
      </div>
    </div>
  );
};
