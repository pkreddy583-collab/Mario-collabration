import { createRoot, type Root } from 'react-dom/client';
import React from 'react';
import { GameHUD } from '../components/GameHUD';
import { GameEngine } from '../game/GameEngine';
import { SKY_LEVELS } from '../game/levelData';
import type { HUDState } from '../game/types';
import type {
  ArcadeGameCallbacks,
  ArcadeGameInstance,
  ArcadeGameModule,
  ControlMode,
  MotionInputFrame,
} from './types';

const INITIAL_HUD: HUDState = {
  phase: 'title',
  levelIndex: 1,
  levelCount: SKY_LEVELS.length,
  levelName: SKY_LEVELS[0].name,
  clearedLevels: [],
  lumsCollected: 0,
  totalLums: SKY_LEVELS[0].lums.length,
  cagesFreed: 0,
  totalCages: SKY_LEVELS[0].cages.length,
  health: 5,
  maxHealth: 5,
  punchCharge: 0,
  isGliding: false,
  isPointerLocked: false,
  soundEnabled: true,
  hintMessage: null,
  activePowerUps: {
    heavy_fist: 0,
    rocket_boots: 0,
    turbo_copter: 0,
    shockwave_slam: 0,
  },
  bossName: null,
  bossHp: 0,
  bossMaxHp: 10,
};

export const game1Rayman: ArcadeGameModule = {
  meta: {
    id: 'limbless-sky-islands',
    title: 'Limbless Sky Islands',
    subtitle: '10-Stage 3D Hair-Helicopter Platformer',
    genre: '3D Platformer',
    players: '1 Player',
    description:
      'Conquer 10 handcrafted floating island stages—from Whispering Meadows to the Sky Citadel Boss Arena—with telescopic punches, roundhouse & dive kicks, and 4 elemental power-ups.',
    controlsSummary: ['10 Stages + Boss', 'Punch, Kick & Glide', 'Touch & Camera Motion'],
    accentColor: 'amber',
  },

  mount(container: HTMLElement, callbacks: ArcadeGameCallbacks): ArcadeGameInstance {
    container.innerHTML = '';

    const canvasHost = document.createElement('div');
    canvasHost.style.position = 'absolute';
    canvasHost.style.inset = '0';
    canvasHost.style.width = '100%';
    canvasHost.style.height = '100%';
    container.appendChild(canvasHost);

    const hudHost = document.createElement('div');
    hudHost.style.position = 'absolute';
    hudHost.style.inset = '0';
    hudHost.style.pointerEvents = 'none';
    container.appendChild(hudHost);

    let hudState: HUDState = {
      ...INITIAL_HUD,
      soundEnabled: callbacks.soundEnabled,
    };
    let controlMode: ControlMode = callbacks.controlMode;
    let webglError: string | null = null;
    const root: Root = createRoot(hudHost);

    let engine: GameEngine | null = null;

    const renderHud = () => {
      if (webglError) {
        root.render(
          React.createElement(
            'div',
            {
              className:
                'pointer-events-auto absolute inset-0 flex items-center justify-center bg-slate-950/95 p-6 text-center',
            },
            React.createElement(
              'div',
              { className: 'max-w-md rounded-2xl border border-white/15 bg-slate-900 p-6' },
              React.createElement(
                'h2',
                { className: 'font-display text-xl font-bold text-amber-300' },
                'WebGL Unavailable'
              ),
              React.createElement(
                'p',
                { className: 'mt-2 text-sm text-slate-300' },
                webglError
              ),
              React.createElement(
                'button',
                {
                  type: 'button',
                  onClick: callbacks.onExitToLobby,
                  className:
                    'mt-4 rounded-lg bg-amber-400 px-5 py-2 text-sm font-bold text-slate-950 hover:bg-amber-300',
                },
                'Back to Lobby'
              )
            )
          )
        );
        return;
      }

      root.render(
        React.createElement(GameHUD, {
          hud: hudState,
          controlMode,
          hideHubUtilities: true,
          onChangeControlMode: (nextMode: ControlMode) => {
            controlMode = nextMode;
            callbacks.onRequestControlModeChange(nextMode);
            renderHud();
          },
          onStart: (fromTouch?: boolean) => engine?.startGame(fromTouch),
          onResume: (fromTouch?: boolean) => engine?.resumeGame(fromTouch),
          onPauseToggle: () => engine?.togglePause(),
          onRestart: (fromTouch?: boolean) => engine?.restartGame(fromTouch),
          onSelectLevel: (idx: number, fromTouch?: boolean) => engine?.selectLevel(idx, fromTouch),
          onNextLevel: (fromTouch?: boolean) => engine?.nextLevel(fromTouch),
          onToggleSound: () => engine?.toggleSound(),
          onTouchMove: (x: number, y: number) => engine?.setTouchMove(x, y),
          onTouchJump: (pressed: boolean) => engine?.setTouchJump(pressed),
          onTouchPunch: (pressed: boolean) => engine?.setTouchPunch(pressed),
          onTouchKick: (pressed: boolean) => engine?.setTouchKick(pressed),
        })
      );
    };

    engine = new GameEngine(
      canvasHost,
      (nextHud) => {
        hudState = nextHud;
        renderHud();
      },
      (err) => {
        webglError = err;
        renderHud();
      }
    );
    engine.setSoundEnabled(callbacks.soundEnabled);
    renderHud();

    return {
      setSoundEnabled(enabled: boolean) {
        engine?.setSoundEnabled(enabled);
      },
      setControlMode(mode: ControlMode) {
        controlMode = mode;
        renderHud();
      },
      applyMotionInput(frame: MotionInputFrame) {
        engine?.applyMotionInput(frame);
      },
      unmount() {
        engine?.dispose();
        engine = null;
        root.unmount();
        container.innerHTML = '';
      },
    };
  },
};
