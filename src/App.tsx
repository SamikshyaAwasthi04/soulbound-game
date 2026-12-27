import { useEffect, useRef, useState } from 'react';
import {
  Ghost,
  Home,
  Play,
  RotateCcw,
  User,
  Volume2,
  VolumeX,
  ArrowRight,
} from 'lucide-react';
import { VIEW_HEIGHT, VIEW_WIDTH } from './game/constants';
import { SoulboundEngine } from './game/engine';
import { LEVELS } from './game/levels';
import { GameSnapshot } from './game/types';

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  const ds = Math.floor((seconds % 1) * 10);
  return `${m}:${s.toString().padStart(2, '0')}.${ds}`;
}

const INITIAL_SNAPSHOT: GameSnapshot = {
  screen: 'TITLE',
  mode: 'BODY',
  levelIndex: 0,
  levelCount: LEVELS.length,
  levelTitle: LEVELS[0].title,
  levelSubtitle: LEVELS[0].subtitle,
  switchesActivated: 0,
  switchesTotal: LEVELS[0].switches.length,
  inReunionRange: false,
  ghostDistance: 0,
  muted: false,
  elapsedSeconds: 0,
  levelTimes: [],
  separationsUsed: 0,
  deaths: 0,
  statusBanner: null,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SoulboundEngine | null>(null);
  const [snap, setSnap] = useState<GameSnapshot>(INITIAL_SNAPSHOT);
  const [selectedChamber, setSelectedChamber] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new SoulboundEngine(canvas, (nextSnap) => {
      setSnap(nextSnap);
    });
    engineRef.current = engine;
    engine.start();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const totalRunTime = snap.levelTimes.reduce((acc, t) => acc + (t || 0), 0);

  return (
    <div className="relative flex h-screen w-screen flex-col items-center justify-between bg-[#080c15] font-sans text-slate-100 select-none overflow-hidden px-4 py-3 sm:px-6">
      {/* Top Bar (Active play only keeps it compact & unobtrusive) */}
      <header className="z-20 flex w-full max-w-[1280px] shrink-0 items-center justify-between gap-4 pb-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => engineRef.current?.returnToTitle()}
            className="font-display text-lg font-bold tracking-[0.14em] text-amber-100 transition-opacity hover:opacity-80 whitespace-nowrap shrink-0 cursor-pointer"
          >
            SOULBOUND
          </button>
          {snap.screen !== 'TITLE' && (
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400 whitespace-nowrap truncate">
              <span aria-hidden="true">/</span>
              <span className="tabular-nums text-slate-300">
                Chamber {snap.levelIndex + 1} of {snap.levelCount}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-200 truncate">{snap.levelTitle}</span>
            </div>
          )}
        </div>

        {/* Center Live State Readout */}
        {snap.screen === 'PLAYING' && (
          <div className="flex items-center gap-4 text-xs sm:text-sm whitespace-nowrap shrink-0">
            <div
              className={`flex items-center gap-1.5 font-semibold tracking-wide transition-colors ${
                snap.mode === 'GHOST' ? 'text-cyan-300' : 'text-amber-200'
              }`}
              aria-live="polite"
            >
              {snap.mode === 'GHOST' ? (
                <Ghost className="h-4 w-4 text-cyan-300" aria-hidden="true" />
              ) : (
                <User className="h-4 w-4 text-amber-300" aria-hidden="true" />
              )}
              <span>{snap.mode === 'GHOST' ? 'GHOST' : 'BODY'}</span>
            </div>

            <span className="text-slate-600" aria-hidden="true">·</span>

            <div className="flex items-center gap-1.5 text-slate-300 tabular-nums">
              <span className="text-slate-400">Seals</span>
              <span className={snap.switchesActivated === snap.switchesTotal ? 'text-cyan-300 font-semibold' : 'text-slate-100 font-medium'}>
                {snap.switchesActivated}/{snap.switchesTotal}
              </span>
            </div>

            {snap.mode === 'GHOST' && (
              <>
                <span className="hidden md:inline text-slate-600" aria-hidden="true">·</span>
                <div
                  className={`hidden md:flex items-center gap-1.5 text-xs tabular-nums ${
                    snap.inReunionRange ? 'text-cyan-200 font-semibold' : 'text-violet-300/80'
                  }`}
                >
                  <span>
                    {snap.inReunionRange
                      ? 'Reunion ready'
                      : `Body ${snap.ghostDistance}px`}
                  </span>
                </div>
              </>
            )}

            <span className="hidden lg:inline text-slate-600" aria-hidden="true">·</span>
            <span className="hidden lg:inline font-mono text-xs text-slate-400 tabular-nums">
              {formatTime(snap.elapsedSeconds)}
            </span>
          </div>
        )}

        {/* Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => engineRef.current?.toggleMute()}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/70 text-slate-300 transition-colors hover:border-slate-700 hover:text-white cursor-pointer"
            aria-label={snap.muted ? 'Unmute audio' : 'Mute audio'}
            title={snap.muted ? 'Unmute audio' : 'Mute audio'}
          >
            {snap.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          {snap.screen === 'PLAYING' && (
            <>
              <button
                type="button"
                onClick={() => engineRef.current?.restartLevel()}
                className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/70 px-3 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                title="Restart chamber (R)"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Restart</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.returnToTitle()}
                className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/70 px-3 text-xs font-medium text-slate-300 transition-colors hover:border-slate-600 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                title="Return to title screen"
              >
                <Home className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Menu</span>
              </button>
            </>
          )}
        </div>
      </header>

      {/* Main Responsive 16:9 Canvas Stage */}
      <main className="relative flex w-full flex-1 items-center justify-center min-h-0 overflow-hidden">
        <div
          className="relative w-full aspect-video overflow-hidden rounded-xl border border-slate-800/80 bg-[#0b101d] shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
          style={{
            maxWidth: `min(1280px, 100%, calc((100vh - 104px) * ${VIEW_WIDTH} / ${VIEW_HEIGHT}))`,
          }}
        >
          <canvas
            ref={canvasRef}
            width={VIEW_WIDTH}
            height={VIEW_HEIGHT}
            className="block h-full w-full"
          />

          {/* Subtle In-Game Event Banner (top center, never blocks gameplay) */}
          {snap.screen === 'PLAYING' && snap.statusBanner && (
            <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 rounded-md border border-slate-700/70 bg-slate-950/85 px-3.5 py-1.5 text-xs font-medium tracking-wide text-slate-100 backdrop-blur-sm">
              {snap.statusBanner}
            </div>
          )}

          {/* TITLE OVERLAY */}
          {snap.screen === 'TITLE' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-[#070b14]/72 via-[#090d1a]/62 to-[#070b14]/88 p-6 sm:p-10 text-center">
              <div className="max-w-2xl">
                <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-[0.2em] text-amber-50 drop-shadow-[0_4px_24px_rgba(245,166,66,0.22)]">
                  SOULBOUND
                </h1>
                <p className="mt-3 text-sm sm:text-base text-slate-300/95 leading-relaxed max-w-lg mx-auto">
                  Separate your soul from your body to slip past spirit barriers, unseal ancient gates, and reunite before crossing the exit.
                </p>

                {/* Chamber Selector */}
                <div className="mt-6 inline-flex items-center gap-1 rounded-lg bg-slate-900/80 p-1 border border-slate-800">
                  {LEVELS.map((lvl, idx) => (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => setSelectedChamber(idx)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedChamber === idx
                          ? 'bg-slate-800 text-amber-100 shadow-sm'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {lvl.subtitle}
                    </button>
                  ))}
                </div>

                {/* Primary Play Action */}
                <div className="mt-5 flex justify-center">
                  <button
                    type="button"
                    onClick={() => engineRef.current?.startGame(selectedChamber)}
                    className="inline-flex items-center gap-2 rounded-lg bg-amber-300 px-8 py-3 text-sm font-semibold tracking-wide text-slate-950 transition-transform hover:scale-[1.02] hover:bg-amber-200 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    <span>Play</span>
                  </button>
                </div>

                {/* Clean Keyboard Controls Grid */}
                <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left border-t border-slate-800/80 pt-6">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-amber-200 mb-2.5">
                      <User className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Physical Body</span>
                    </div>
                    <dl className="space-y-1.5 text-xs text-slate-300">
                      <div className="flex items-center justify-between gap-4">
                        <dt className="text-slate-400">Move</dt>
                        <dd className="font-mono text-slate-200">← / →</dd>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <dt className="text-slate-400">Jump</dt>
                        <dd className="font-mono text-slate-200">Space</dd>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <dt className="text-slate-400">Separate Soul</dt>
                        <dd className="font-mono text-amber-200">Z</dd>
                      </div>
                    </dl>
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-cyan-300 mb-2.5">
                      <Ghost className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Ghost Form</span>
                    </div>
                    <dl className="space-y-1.5 text-xs text-slate-300">
                      <div className="flex items-center justify-between gap-4">
                        <dt className="text-slate-400">Float Freely</dt>
                        <dd className="font-mono text-slate-200">← → ↑ ↓</dd>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <dt className="text-slate-400">Reunite (near body)</dt>
                        <dd className="font-mono text-cyan-200">Z</dd>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <dt className="text-slate-400">Restart Chamber</dt>
                        <dd className="font-mono text-slate-200">R</dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* LEVEL COMPLETE OVERLAY */}
          {snap.screen === 'LEVEL_COMPLETE' && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#070b14]/78 backdrop-blur-sm p-6">
              <div className="w-full max-w-md rounded-xl border border-slate-700/80 bg-[#0d1322]/95 p-8 text-center shadow-2xl">
                <p className="text-xs font-medium tracking-widest text-amber-200/80">
                  Chamber {snap.levelIndex + 1} Complete
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-[0.08em] text-amber-50">
                  {snap.levelTitle}
                </h2>

                <div className="mt-6 flex items-center justify-center gap-6 border-y border-slate-800 py-4 text-sm tabular-nums">
                  <div>
                    <div className="text-xs text-slate-400">Time</div>
                    <div className="mt-0.5 font-mono text-base font-medium text-slate-100">
                      {formatTime(snap.elapsedSeconds)}
                    </div>
                  </div>
                  <div className="h-8 w-px bg-slate-800" aria-hidden="true" />
                  <div>
                    <div className="text-xs text-slate-400">Seals</div>
                    <div className="mt-0.5 font-mono text-base font-medium text-cyan-300">
                      {snap.switchesActivated}/{snap.switchesTotal}
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => engineRef.current?.restartLevel()}
                    className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Replay
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.nextLevel()}
                    className="inline-flex items-center gap-2 rounded-lg bg-amber-300 px-6 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-200 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Next Chamber</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* FINAL VICTORY OVERLAY */}
          {snap.screen === 'VICTORY' && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#070b14]/82 backdrop-blur-sm p-6">
              <div className="w-full max-w-lg rounded-xl border border-amber-200/25 bg-[#0d1322]/96 p-8 text-center shadow-2xl">
                <p className="text-xs font-medium tracking-widest text-amber-300">
                  Soul Reunited
                </p>
                <h2 className="mt-2 font-display text-4xl font-bold tracking-[0.14em] text-amber-50">
                  Victory
                </h2>
                <p className="mt-2.5 text-sm text-slate-300">
                  You navigated every spirit passage and crossed the final threshold whole.
                </p>

                <div className="mt-6 grid grid-cols-3 gap-4 border-y border-slate-800 py-4 text-sm tabular-nums">
                  <div>
                    <div className="text-xs text-slate-400">Total Time</div>
                    <div className="mt-0.5 font-mono text-base font-medium text-amber-100">
                      {formatTime(totalRunTime)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">Separations</div>
                    <div className="mt-0.5 font-mono text-base font-medium text-cyan-300">
                      {snap.separationsUsed}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">Resets</div>
                    <div className="mt-0.5 font-mono text-base font-medium text-slate-200">
                      {snap.deaths}
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => engineRef.current?.returnToTitle()}
                    className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Menu
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.startGame(0)}
                    className="inline-flex items-center gap-2 rounded-lg bg-amber-300 px-6 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-200 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>Play Again</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Bottom Contextual Controls Strip */}
      <footer className="z-20 flex w-full max-w-[1280px] shrink-0 items-center justify-center gap-x-5 gap-y-1 pt-2 text-[11px] sm:text-xs text-slate-400 flex-wrap">
        {snap.mode === 'BODY' ? (
          <>
            <span>
              <kbd className="font-mono text-slate-200">← →</kbd> Move
            </span>
            <span aria-hidden="true" className="text-slate-700">·</span>
            <span>
              <kbd className="font-mono text-slate-200">Space</kbd> Jump
            </span>
            <span aria-hidden="true" className="text-slate-700">·</span>
            <span className="text-amber-200">
              <kbd className="font-mono">Z</kbd> Separate soul
            </span>
            <span aria-hidden="true" className="text-slate-700">·</span>
            <span className="text-slate-600">
              <kbd className="font-mono">↑ ↓</kbd> Inactive in body mode
            </span>
          </>
        ) : (
          <>
            <span>
              <kbd className="font-mono text-slate-200">← → ↑ ↓</kbd> Float
            </span>
            <span aria-hidden="true" className="text-slate-700">·</span>
            <span className={snap.inReunionRange ? 'text-cyan-200 font-medium' : 'text-violet-300/90'}>
              <kbd className="font-mono">Z</kbd>{' '}
              {snap.inReunionRange ? 'Reunite now' : 'Reunite (move inside body ring)'}
            </span>
            <span aria-hidden="true" className="text-slate-700">·</span>
            <span className="text-slate-600">
              <kbd className="font-mono">Space</kbd> Inactive in ghost mode
            </span>
          </>
        )}
      </footer>
    </div>
  );
}
