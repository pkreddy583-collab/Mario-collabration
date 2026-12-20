import { game1Rayman } from './games/game1-rayman';
import { game2SpartanX } from './games/game2-spartanx';
import { game3SkyGauntlet } from './games/game3-skygauntlet';
import { game4MetalSlug } from './games/game4-metalslug';
import { game5MetalGear } from './games/game5-metalgear';
import { game6Mario25d } from './games/game6-mario25d';
import { game7Chess } from './games/game7-chess';
import { game8Checkers } from './games/game8-checkers';
import { game9IceClimber } from './games/game9-iceclimber';
import { game10Contra4p } from './games/game10-contra4p';
import { game11Sonic } from './games/game11-sonic';
import { game12CarRace2p } from './games/game12-carrace2p';
import { game13MarioRun } from './games/game13-mariorun';
import { game14WinterVillage } from './games/game14-wintervillage';
import { game15TurtleRooftops } from './games/game15-turtlerooftops';
import { game16TurtleHeroes } from './games/game16-turtleheroes';
import { game17AaravBirthday } from './games/game17-aaravbirthday';
import { game18BirthyMario } from './games/game18-birthymario';
import { gameTemplate } from './games/game-template';
import type { ArcadeGameCallbacks, ArcadeGameInstance, ArcadeGameModule } from './games/types';

/**
 * Central Arcade Hub Registry.
 * Add new game modules here to automatically generate launcher cards and mount/unmount support.
 */
export const ARCADE_GAMES: ArcadeGameModule[] = [
  game17AaravBirthday,
  game18BirthyMario,
  game16TurtleHeroes,
  game15TurtleRooftops,
  game6Mario25d,
  game13MarioRun,
  game14WinterVillage,
  game1Rayman,
  game2SpartanX,
  game3SkyGauntlet,
  game4MetalSlug,
  game5MetalGear,
  game7Chess,
  game8Checkers,
  game9IceClimber,
  game10Contra4p,
  game11Sonic,
  game12CarRace2p,
  gameTemplate,
];

export function mountArcadeGame(
  gameId: string,
  container: HTMLElement,
  callbacks: ArcadeGameCallbacks
): ArcadeGameInstance | null {
  const mod = ARCADE_GAMES.find((g) => g.meta.id === gameId);
  if (!mod) return null;
  return mod.mount(container, callbacks);
}
