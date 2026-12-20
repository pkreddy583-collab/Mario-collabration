# Birthy Mario Adventure — V30
Canonical playable source: `../public/games/birthy-mario/`. This is the same game mounted by the existing Gemini arcade card. Preserve the other arcade titles and root React/Vite project. The earlier GEMINI_HANDOFF.md describes the archived V13 workflow, not the current version.

## Current source
- 77 playable original heroes, 14 themed worlds, hero powers, rides, companions and level challenges.
- Independent 1–4-player TV body motion, close-up phone-hand mode, touch and keyboard.
- V30: 15% multiplayer zoom-out, smooth shared camera and gradual spread braking; single-player scale stays unchanged.
- V29: stand to walk, look left to reverse, one hand up to jump, both hands up to leap, wide arms for power, bend to duck; P1/P2 action indicators.

## Run
From this handoff folder: `npm start`; open http://localhost:4173. Or deploy the entire canonical public game directory over HTTPS. Use the root arcade's normal Vite build to retain its other games. Camera needs HTTPS (or localhost), front-camera permission and an initial MediaPipe model download. Inference is local in the browser.

## Tests
Run `npm test` from this folder. 62 automated checks passed in the source workspace; real iPhone/TV two-person validation is still pending.

Published ChatGPT reference: https://birthy-mario-adventure.qysnsx888b.chatgpt.site (V29 at the time of this GitHub-first sync). V30 is not yet published there. Gemini should publish the synced version from the collaboration repository.
