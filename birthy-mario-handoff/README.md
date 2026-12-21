# Birthy Mario Adventure — V34
Canonical playable source: `../public/games/birthy-mario/`. The existing Gemini arcade mounts this game; preserve all other arcade titles and root React/Vite source.
- 81 original heroes, 14 original themed worlds, all existing assets, hero powers, rides, and companions.
- New original Blaster Adventure: Jungle Assault, Frozen Fortress, Molten Foundry and Orbital Citadel, six weapon upgrades, health, shields, lives, distinctive character specials, robot enemies, boss phases and gated exits.
- Shared body gesture engine for both campaigns: lean, both raised hands, forward reach, wide arms, crouch, cross arms. Independently calibrated body sizes, gesture debouncing and release-to-rearm, retained player identity matching. Phone-hands mode, touch and keyboard retained.
- V33: four original dimensional action squad heroes, 32 integrated weapon poses, eight themed robot enemies/bosses, six weapon icons, new upgrade capsules, platforms, breakable walls, outposts and panoramic environments. Action squad defaults in Blaster; all original heroes remain selectable. Weapon models are baked into hero poses; upgrade effects and HUD change. The art uses 2.5D sprites, not fully rigged 3D models.
- V34: 20–50% solo camera zone for greater forward visibility, 15–85% team zone retained. New levels, richer small ground enemies and flying scouts, three-phase machine wall bosses, automatic diagonal aiming, optional manual AIM and single-arm TV aim, crouch-running and firing, and rideable power machines with 20-second shield and boosted fire. New impact sparks and laser trails.
- V32: camera does not follow facing changes within that zone. Standard heroes 10% smaller, Bubbles 32% smaller, small companions 16–18% smaller. Growth and power reach retained.
- Five-second tutorial at game/level start; camera rounds progress automatically. Optional auto-run/auto-fire and 1–4 local cooperative players. Wider camera for multiplayer.
- Run `npm test` from this handoff folder; 83 automated checks pass. V34 browser smoke test verified single-player Molten Foundry with scoring, aim, fire, weapon pickup and two-player Orbital Citadel with no game-script errors. Wall boss completion, physical TV camera and complete real-device performance remain pending. Real phone/TV camera, AirPlay, and complete level-duration verification remain pending.
- Run `npm start` and open http://localhost:4173. Deploy entire canonical game directory over HTTPS; camera requires permission and initial MediaPipe model download. Inference runs locally.
- Public dashboard: https://birthy-mario-adventure.qysnsx888b.chatgpt.site
- Gemini should preserve the root dashboard and use the updated canonical embedded game. Other standalone Gemini games retain their own controls.


