// The team's game — one scene written against the contract in ../core.
// TEMPLATE: replace this file with the game your stickies describe (and
// delete `template: true`). See ../README.md.
/* eslint-disable @typescript-eslint/no-unused-vars -- template: fill these in */
import { defineGame } from "../core";

export default defineGame({
  id: "team-game",
  template: true,
  create(scene, ctx) {
    // Build the world here: background, player, anything that moves.
    return {
      showQuestion(question) {
        // Place one answer target per question.choices item (createTarget).
      },
      select(choiceIndex) {
        // Number key N: highlight / aim / steer toward choice N.
      },
      act() {
        // Enter / Space: play your action, then call ctx.answer(question.id, choice.key).
      },
      update(time, delta) {
        // Move things every frame.
      },
    };
  },
});
