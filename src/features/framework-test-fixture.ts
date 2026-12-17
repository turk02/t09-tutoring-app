/** Synthetic parser/test data only. Never imported by application code or used as a fallback. */
import { domains } from "./framework";
import { parseFrameworkText } from "./framework-document";
export function syntheticFrameworkText(marker = "First test version") {
  let n = 0;
  return ["Synthetic test document", "A private test copy, not parenting advice.", ...domains.flatMap((d, i) => [
    `Domain ${i + 1}: ${d}`, `Test introduction for ${d}.`, ...Array.from({ length: [2, 4, 2, 3, 2, 2][i] }, (_, j) => [
      `${++n}. Sample ${d} strategy ${j + 1}`, `What: ${marker}: try one concrete ${d.toLowerCase()} step.`, `Why: ${marker} belongs to the test source.`,
    ]).flat(),
  ]), "Intended developmental outcomes", "Test conclusion."].join("\n");
}
export const syntheticFramework = () => parseFrameworkText(syntheticFrameworkText(), "synthetic-test-doc");
