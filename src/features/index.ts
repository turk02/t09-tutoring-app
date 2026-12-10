// Keep descriptors on the server; only their components cross the client boundary.
import { mission } from "@mission";
import { ReadAloudButton } from "./read-aloud";
import { ReflectionFeature } from "./Reflection";
import type { Feature } from "./types";

const all: Feature[] = [
  { id: "read-aloud", name: "Read aloud", Practice: ReadAloudButton },
  { id: "speaking-teen", name: "Speaking Teen reflection", Results: ReflectionFeature },
];
export const features: Feature[] = all.filter(f => mission.features.includes(f.id));
