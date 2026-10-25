import * as THREE from "three";
import { STAGES } from "@/lib/sceneStore";
import { add, CENTERS, type Vec3 } from "./sceneData";
import { smoothstep } from "./frameState";

export { VIEW_SHIFT } from "@/lib/sceneStore";

type Key = {
  stage: number;
  scene: number;
  pos: Vec3;
  target: Vec3;
  /** How the camera arrives at this key: an eased move between places, or a slow linear pan. */
  ease: "move" | "pan";
};

/** A key at `offset` from the scene's own stage, so scenes can be reordered without retuning. */
const at = (scene: number, offset: number, pos: Vec3, target: Vec3, ease: Key["ease"]): Key => ({ stage: scene + offset, scene, pos, target, ease });

// Camera choreography. Offsets are relative to the scene centre.
const KEYS: Key[] = [
  at(STAGES.hero, 0, [0, 0.2, 9.8], [0, 0, 0], "move"),
  at(STAGES.capabilities, 0, [3.5, 2.2, 10.5], [0, 0, 0], "move"),
  at(STAGES.wayfinder, -0.2, [-3.5, 8.5, 10.5], [-1, 0, 0], "move"),
  at(STAGES.wayfinder, 0.3, [1.2, 7.5, 9], [1.2, 0, -0.8], "pan"),
  at(STAGES.voice, 0, [-0.6, 1.0, 11.6], [-0.6, 0, 0], "move"),
  at(STAGES.vision, -0.2, [-2.55, 1.5, 11.6], [-0.95, 0.1, 0], "move"),
  at(STAGES.vision, 0.3, [1.05, 0.7, 10.6], [0.15, 0, 0], "pan"),
  at(STAGES.petition, -0.2, [2.0, 1.4, 11.2], [0.4, 0.1, 0], "move"),
  at(STAGES.petition, 0.3, [-1.6, 0.6, 10.4], [-0.4, 0, 0], "pan"),
  at(STAGES.sso, -0.2, [-2.6, 2.0, 11.4], [0, 0, 0], "move"),
  at(STAGES.sso, 0.3, [1.8, 1.0, 10.6], [0, 0, 0], "pan"),
  at(STAGES.stobay, -0.2, [-2.4, 1.6, 12.2], [-1.2, 0, 0], "move"),
  at(STAGES.stobay, 0.3, [1.4, 1.0, 11.2], [1.2, 0, 0], "pan"),
  at(STAGES.spatial, -0.2, [0.2, 1.3, 11.5], [-0.3, -0.4, 0], "move"),
  at(STAGES.spatial, 0.3, [0.6, 1.4, 9.6], [-0.6, -1.6, 1.2], "pan"),
  at(STAGES.stack, -0.2, [-3, 1.6, 10.8], [0, 0, 0], "move"),
  at(STAGES.stack, 0.3, [2.2, 0.6, 10.4], [0, 0, 0], "pan"),
  at(STAGES.experience, 0, [-13.6, 2.8, -0.4], [0, -0.1, -3.1], "move"),
  // Final scene: a slightly elevated view, so the orbits read as ellipses around the core.
  at(STAGES.contact, 0, [0, 5.36, 11.1], [0, 0, 0], "move"),
];

const posCurve = new THREE.CatmullRomCurve3(
  KEYS.map((k) => new THREE.Vector3(...add(CENTERS[k.scene], k.pos))),
  false,
  "centripetal",
);
const targetCurve = new THREE.CatmullRomCurve3(
  KEYS.map((k) => new THREE.Vector3(...add(CENTERS[k.scene], k.target))),
  false,
  "centripetal",
);

/** Curve parameter for a stage value: eased between places so the camera settles at each one. */
function curveParam(stage: number) {
  const last = KEYS.length - 1;
  if (stage <= KEYS[0].stage) return 0;
  if (stage >= KEYS[last].stage) return 1;
  let i = 0;
  while (i < last - 1 && stage > KEYS[i + 1].stage) i++;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const local = (stage - a.stage) / (b.stage - a.stage);
  const eased = b.ease === "pan" ? local : smoothstep(0, 1, local);
  return (i + eased) / last;
}

export function sampleCamera(stage: number, pos: THREE.Vector3, target: THREE.Vector3) {
  const u = curveParam(stage);
  posCurve.getPoint(u, pos);
  targetCurve.getPoint(u, target);
}

/** Points along the whole journey — used to scatter foreground dust the camera flies through. */
export function journeyPoints(samples: number) {
  return posCurve.getSpacedPoints(samples);
}
