import React, { useEffect, useRef, useState } from 'react';
import { Camera, Play, Sparkles } from 'lucide-react';
import type { ArcadeGameModule } from '../games/types';
import { CardThumbnail } from './CardThumbnails';

interface ArcadeLobbyProps {
  games: ArcadeGameModule[];
  controlMode: 'touch' | 'camera';
  onLaunchGame: (gameId: string) => void;
  onOpenTraining?: () => void;
}

export const ArcadeLobby: React.FC<ArcadeLobbyProps> = ({
  games,
  controlMode,
  onLaunchGame,
  onOpenTraining,
}) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        setSelectedIndex((prev) => {
          const next = (prev + 1) % games.length;
          buttonRefs.current[next]?.focus();
          return next;
        });
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        setSelectedIndex((prev) => {
          const next = (prev - 1 + games.length) % games.length;
          buttonRefs.current[next]?.focus();
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [games.length]);

  const accentClasses = (accent: 'amber' | 'rose' | 'cyan' | 'emerald', selected: boolean) => {
    if (accent === 'rose') {
      return {
        border: selected ? 'border-rose-400 ring-2 ring-rose-400/40' : 'border-white/12 hover:border-rose-400/60',
        kicker: 'text-rose-300',
        button: 'bg-rose-500 text-white hover:bg-rose-400',
      };
    }
    if (accent === 'cyan') {
      return {
        border: selected ? 'border-cyan-400 ring-2 ring-cyan-400/40' : 'border-white/12 hover:border-cyan-400/60',
        kicker: 'text-cyan-300',
        button: 'bg-cyan-400 text-slate-950 hover:bg-cyan-300',
      };
    }
    if (accent === 'emerald') {
      return {
        border: selected ? 'border-emerald-400 ring-2 ring-emerald-400/40' : 'border-white/12 hover:border-emerald-400/60',
        kicker: 'text-emerald-300',
        button: 'bg-emerald-400 text-slate-950 hover:bg-emerald-300',
      };
    }
    return {
      border: selected ? 'border-amber-400 ring-2 ring-amber-400/40' : 'border-white/12 hover:border-amber-400/60',
      kicker: 'text-amber-300',
      button: 'bg-amber-400 text-slate-950 hover:bg-amber-300',
    };
  };

  return (
    <div
      data-lobby-scroll="true"
      className="safe-landscape-x h-full w-full touch-pan-y overflow-y-auto bg-[radial-gradient(ellipse_at_top,_rgba(30,41,59,0.75)_0%,_#020617_70%)] py-4 sm:py-8 [@media(max-height:540px)]:py-2.5"
    >
      <div className="mx-auto max-w-6xl pb-24">
        {/* Lobby Intro Header */}
        <div className="mb-4 flex flex-col justify-between gap-2 sm:mb-7 sm:flex-row sm:items-end [@media(max-height:540px)]:mb-3">
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-amber-300 uppercase sm:text-xs">
              Select a Cartridge
            </p>
            <h1 className="font-display mt-0.5 text-2xl font-extrabold tracking-tight text-white sm:text-4xl [@media(max-height:540px)]:text-xl text-balance">
              3D Arcade Game Hub
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {controlMode === 'camera' ? (
              <div className="rounded-xl border border-cyan-400/40 bg-cyan-950/60 px-3 py-1.5 text-xs font-semibold text-cyan-200">
                Face Cursor ON: Aim at a game &amp; hold a <strong className="text-amber-300">FIST for 1.5s</strong> to launch!
              </div>
            ) : (
              <p className="text-xs text-slate-400 sm:text-sm">
                Switch between <strong className="text-amber-300">Touch Dongle</strong> &amp;{' '}
                <strong className="text-cyan-300">Camera Motion</strong> in the top bar
              </p>
            )}
            {onOpenTraining && (
              <button
                type="button"
                onClick={onOpenTraining}
                className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-3 py-1.5 text-xs font-bold text-cyan-200 whitespace-nowrap transition-colors hover:bg-cyan-500/25 focus-visible:outline-2 focus-visible:outline-cyan-300"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>Kids Motion Training (1–4P)</span>
              </button>
            )}
          </div>
        </div>

        {/* Horizontal-First Arcade Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 [@media(max-height:540px)]:grid-cols-3 [@media(max-height:540px)]:gap-3">
          {games.map((game, idx) => {
            const { meta } = game;
            const isSelected = idx === selectedIndex;
            const styles = accentClasses(meta.accentColor, isSelected);

            return (
              <article
                key={meta.id}
                data-motion-card="true"
                onMouseEnter={() => setSelectedIndex(idx)}
                className={`group flex flex-col overflow-hidden rounded-2xl border bg-slate-900/90 shadow-xl transition-transform duration-150 hover:-translate-y-0.5 ${styles.border}`}
              >
                {/* Animated Thumbnail Preview */}
                <div className="relative aspect-video w-full overflow-hidden border-b border-white/10">
                  <CardThumbnail gameId={meta.id} />
                  {meta.isTemplate && (
                    <div className="absolute top-2.5 right-2.5 rounded-md bg-slate-950/85 px-2 py-0.5 text-[11px] font-semibold text-cyan-300 border border-cyan-400/35">
                      Starter Template
                    </div>
                  )}
                </div>

                {/* Card Details */}
                <div className="flex flex-1 flex-col justify-between p-4 sm:p-5 [@media(max-height:540px)]:p-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs [@media(max-height:540px)]:text-[11px]">
                      <span className={`font-bold tracking-wide uppercase ${styles.kicker}`}>
                        {meta.genre}
                      </span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="text-slate-400">{meta.players}</span>
                    </div>

                    <h2 className="font-display mt-1 text-lg font-bold text-white sm:text-xl [@media(max-height:540px)]:text-base">
                      {meta.title}
                    </h2>

                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300 sm:text-sm [@media(max-height:540px)]:line-clamp-2 [@media(max-height:540px)]:text-[11px]">
                      {meta.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-white/10 [@media(max-height:540px)]:mt-2.5 [@media(max-height:540px)]:pt-2">
                    <div className="mb-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-400 [@media(max-height:540px)]:hidden">
                      {meta.controlsSummary.map((item, cIdx) => (
                        <React.Fragment key={item}>
                          {cIdx > 0 && <span aria-hidden="true" className="text-slate-600">·</span>}
                          <span>{item}</span>
                        </React.Fragment>
                      ))}
                    </div>

                    <button
                      ref={(el) => {
                        buttonRefs.current[idx] = el;
                      }}
                      type="button"
                      data-motion-launch="true"
                      data-motion-label={`Play ${meta.title}`}
                      onClick={() => onLaunchGame(meta.id)}
                      onFocus={() => setSelectedIndex(idx)}
                      className={`flex min-h-[42px] [@media(max-height:540px)]:min-h-[36px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold shadow-md transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-white ${styles.button}`}
                    >
                      {meta.isTemplate ? (
                        <Sparkles className="h-4 w-4" />
                      ) : (
                        <Play className="h-4 w-4 fill-current" />
                      )}
                      <span>{meta.isTemplate ? 'PREVIEW SLOT' : 'PLAY'}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
};
