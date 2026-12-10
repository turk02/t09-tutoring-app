// LOCKED (core). Which game screen 3 plays: the team's (src/features/game/team/).
// NEXT_PUBLIC_GAME_EXAMPLE=aim-launch | move-map | catch-falling previews a
// reference game locally; `npm run check` fails while one is selected.
import type { GameConfig, GameDefinition } from "./contract";
import teamGame from "../team/TeamGame";
import teamConfig from "../team/game.config";
import * as aim from "../examples/aim-launch";
import * as map from "../examples/move-map";
import * as fall from "../examples/catch-falling";

const examples: Record<string, { game: GameDefinition; config: GameConfig }> = {
  "aim-launch": aim,
  "move-map": map,
  "catch-falling": fall,
};

export function activeGame(): { game: GameDefinition; config: GameConfig; example: string | null } {
  const name = process.env.NEXT_PUBLIC_GAME_EXAMPLE;
  if (name && examples[name]) return { ...examples[name], example: name };
  return { game: teamGame, config: teamConfig, example: null };
}
