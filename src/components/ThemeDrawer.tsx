import React from 'react';
import { Check, Palette, RotateCcw, X } from 'lucide-react';
import {
  BOARD_THEMES,
  DEFAULT_BOARD_THEME,
  DEFAULT_SURROUND_THEME,
  SURROUND_THEMES,
  type BoardThemeId,
  type SurroundThemeId,
} from '../game/themes';

interface ThemeDrawerProps {
  open: boolean;
  boardTheme: BoardThemeId;
  surroundTheme: SurroundThemeId;
  onSelectBoardTheme: (id: BoardThemeId) => void;
  onSelectSurroundTheme: (id: SurroundThemeId) => void;
  onResetThemes: () => void;
  onClose: () => void;
}

export const ThemeDrawer: React.FC<ThemeDrawerProps> = ({
  open,
  boardTheme,
  surroundTheme,
  onSelectBoardTheme,
  onSelectSurroundTheme,
  onResetThemes,
  onClose,
}) => {
  if (!open) return null;

  const isDefault =
    boardTheme === DEFAULT_BOARD_THEME && surroundTheme === DEFAULT_SURROUND_THEME;

  return (
    <aside
      aria-label="Board and Surroundings Themes"
      className="pointer-events-auto fixed right-4 top-16 z-30 flex max-h-[78vh] w-[calc(100vw-2rem)] sm:w-[356px] flex-col rounded-xl border border-[#f4f1ea]/16 bg-[#151b24] shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-[#f4f1ea]/10 px-4 py-3">
        <div className="flex items-center gap-2">
          <Palette className="h-4 w-4 text-[#2dd4bf]" aria-hidden="true" />
          <h2 className="font-display text-sm font-semibold text-[#f4f1ea]">
            Board &amp; Worlds
          </h2>
        </div>
        <div className="flex items-center gap-1">
          {!isDefault && (
            <button
              type="button"
              onClick={onResetThemes}
              aria-label="Reset themes to default"
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-[#f4f1ea]/70 hover:bg-[#f4f1ea]/10 hover:text-[#f4f1ea] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Default</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Themes"
            className="rounded-lg p-1.5 text-[#f4f1ea]/65 hover:bg-[#f4f1ea]/10 hover:text-[#f4f1ea]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="atelier-scroll flex-1 space-y-4 overflow-y-auto p-3.5">
        {/* Surroundings World Section */}
        <section aria-labelledby="surround-themes-heading">
          <div className="mb-2 flex items-baseline justify-between">
            <h3
              id="surround-themes-heading"
              className="text-xs font-semibold tracking-wide text-[#f4f1ea]"
            >
              Surroundings World
            </h3>
            <span className="text-[11px] text-[#f4f1ea]/50">Terrain, props &amp; sky</span>
          </div>

          <div className="flex flex-col gap-1.5">
            {SURROUND_THEMES.map((theme) => {
              const selected = theme.id === surroundTheme;
              return (
                <button
                  key={theme.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelectSurroundTheme(theme.id)}
                  className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors ${
                    selected
                      ? 'border-[#f59e0b]/80 bg-[#f59e0b]/12'
                      : 'border-[#f4f1ea]/10 bg-[#1a222d] hover:border-[#f4f1ea]/30'
                  }`}
                >
                  {/* Atmosphere Swatch */}
                  <div
                    aria-hidden="true"
                    className="flex h-8 w-10 shrink-0 overflow-hidden rounded-lg border border-[#f4f1ea]/18"
                  >
                    <span
                      className="h-full w-1/2"
                      style={{ backgroundColor: theme.bgHex }}
                    />
                    <span
                      className="h-full w-1/2"
                      style={{ backgroundColor: theme.plinthPreviewHex }}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-[#f4f1ea]">
                        {theme.name}
                      </span>
                      {selected && (
                        <Check
                          className="h-3.5 w-3.5 shrink-0 text-[#f59e0b]"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-[#f4f1ea]/60">
                      {theme.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Board Craft Section */}
        <section aria-labelledby="board-themes-heading">
          <div className="mb-2 flex items-baseline justify-between">
            <h3
              id="board-themes-heading"
              className="text-xs font-semibold tracking-wide text-[#f4f1ea]"
            >
              Board Craft
            </h3>
            <span className="text-[11px] text-[#f4f1ea]/50">Frame, slate &amp; pieces</span>
          </div>

          <div className="flex flex-col gap-1.5">
            {BOARD_THEMES.map((theme) => {
              const selected = theme.id === boardTheme;
              return (
                <button
                  key={theme.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelectBoardTheme(theme.id)}
                  className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors ${
                    selected
                      ? 'border-[#2dd4bf]/80 bg-[#2dd4bf]/12'
                      : 'border-[#f4f1ea]/10 bg-[#1a222d] hover:border-[#f4f1ea]/30'
                  }`}
                >
                  {/* Tri-color Material Swatch Bar */}
                  <div
                    aria-hidden="true"
                    className="flex h-8 w-10 shrink-0 overflow-hidden rounded-lg border border-[#f4f1ea]/18"
                  >
                    <span
                      className="h-full w-1/3"
                      style={{ backgroundColor: theme.frameHex }}
                    />
                    <span
                      className="h-full w-1/3"
                      style={{ backgroundColor: theme.surfaceHex }}
                    />
                    <span
                      className="h-full w-1/3"
                      style={{ backgroundColor: theme.railHex }}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-[#f4f1ea]">
                        {theme.name}
                      </span>
                      {selected && (
                        <Check
                          className="h-3.5 w-3.5 shrink-0 text-[#2dd4bf]"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-[#f4f1ea]/60">
                      {theme.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </aside>
  );
};
