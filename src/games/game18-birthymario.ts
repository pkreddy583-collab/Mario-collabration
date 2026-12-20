import type { ArcadeGameInstance, ArcadeGameModule } from './types';

/**
 * Birthy Mario Adventure (v13 + MediaPipe/Mobile/TV fixes)
 * Imported complete from https://github.com/kishore583583/mario
 * Mounted directly from /public/games/birthy-mario/index.html to preserve
 * 100% of the original artwork, 5 themed worlds, characters, animations,
 * power-ups, collisions, sound, and level progression.
 */
export const game18BirthyMario: ArcadeGameModule = {
  meta: {
    id: 'birthy-mario-v13',
    title: 'Birthy Mario v13',
    subtitle: '5-World Co-op · 1–4P MediaPipe & TV',
    genre: 'Platformer',
    players: '1–4 Players',
    supportsTwoPlayerCamera: true,
    maxCameraPoses: 4,
    description:
      'Complete imported Birthy Mario Adventure with all 5 themed worlds (Meadow, Snow, Christmas, Coral Coast, Lava Workshop), repaired decoupled 1–4 player MediaPipe tracking, smooth mobile FPS, and non-distorting TV/AirPlay fullscreen.',
    controlsSummary: [
      'Built-in 1–4P Camera',
      'Touch & Keyboard',
      'Standing / Couch',
      'TV / AirPlay Ready',
    ],
    accentColor: 'cyan',
  },
  mount(container: HTMLElement): ArcadeGameInstance {
    const iframe = document.createElement('iframe');
    iframe.title = 'Birthy Mario Adventure';
    iframe.src = '/games/birthy-mario/index.html';
    iframe.allow = 'camera; microphone; fullscreen; autoplay; wake-lock';
    iframe.setAttribute('allowfullscreen', 'true');
    iframe.setAttribute('webkitallowfullscreen', 'true');
    iframe.className = 'h-full w-full border-0 bg-[#13acdb]';

    container.innerHTML = '';
    container.appendChild(iframe);

    return {
      unmount: () => {
        iframe.src = 'about:blank';
        iframe.remove();
      },
      setSoundEnabled: () => {
        // Controlled inside the standalone game's native HUD
      },
      setControlMode: () => {
        // Controlled inside the standalone game's native lobby/camera flow
      },
    };
  },
};
