// The team's game settings — words and numbers from your game stickies.
// TEMPLATE: replace everything here (and delete `template: true`) when you
// write your game. See ../README.md.
import { defineGameConfig } from "../core";

export default defineGameConfig({
  template: true,
  title: "Our game",
  howToPlay: ["How you answer (from the stickies)", "What happens when you're right", "What happens when you're wrong"],
  rightMessages: ["Nice!"],
  wrongMessages: ["Not quite — try the next one."],
  gameOverMessage: "Out of lives!",
  finishedMessage: "You finished the round!",
  lives: 3,
  points: { right: 10, comboBonus: 5 },
  difficulty: "normal",
  colors: {},
  addedRules: [],
});
