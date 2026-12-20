import type { ArcadeGameInstance, ArcadeGameModule } from './types';

/**
 * Birthy Mario Adventure (v30 + MediaPipe/Mobile/TV fixes)
 * Imported complete from https://github.com/kishore583583/mario
 * Mounted directly from /public/games/birthy-mario/index.html to preserve
 * 100% of the original artwork, 14 themed worlds, characters, animations,
 * power-ups, collisions, sound, and level progression.
 */
export const game18BirthyMario: ArcadeGameModule = {
  meta: {
    id: 'birthy-mario-v13',
    title: 'Birthy Mario',
    subtitle: '14 Worlds · 1–4P Motion & TV',
    genre: 'Platformer',
    players: '1–4 Players',
    supportsTwoPlayerCamera: true,
    maxCameraPoses: 4,
    description:
      'Latest Birthy Mario Adventure: 14 themed worlds, 77 selectable heroes with unique powers, independent motion gestures, and a smoother wide co-op camera.',
    controlsSummary: [
      'Built-in 1–4P Camera',
      'Touch & Keyboard',
      'TV body / Phone hands',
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
