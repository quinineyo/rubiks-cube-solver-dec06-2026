// Rubik's Cube solver for make.fun's rubiks-cube-solver-01-run-20261206.
// One program, one run, ten scrambled 3x3x3 cubes in /input/<id>/cube.txt
// (54-letter facelet strings, Kociemba order U,R,F,D,L,B); it writes a
// space-separated move string to /output/<id>/solution.txt for each.
//
// Method: Herbert Kociemba's two-phase algorithm as cubejs 1.3.2 implements
// it (cube.mjs / twophase.mjs, copied verbatim from this kit's
// baselines/two-phase/). The house baseline stops at the solver's first
// solution (first:true, ~21-22 moves, ~565,000 points). This entry instead
// searches with first:false and a fixed 50,000,000-node budget per cube, so
// it keeps looking for shorter solutions after the first one until the
// budget is spent — typically 16-20 moves, ~670,000 points on practice.
//
// Budgeting by work, not by the clock: the node budget is fixed, so the
// search is fully deterministic — no randomness, no wall-clock reads, no
// environment-dependent variation. Two runs write identical bytes.
// 50M nodes takes ~21s for 10 cubes on this machine, well inside the 60s
// wall budget and with room for a slower grading container; 100M would
// take ~42s for only ~+6k points, too close to the limit.
//
// Every cube always gets an answer: if the long search ever returns no
// moves, fall back to the solver's first solution; if a cube.txt is
// unreadable, write an empty solution rather than aborting the run.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const MAX_LENGTH = 22;
const NODES = 50_000_000;

initTables();
for (const id of readdirSync(I).sort()) {
  let moves = null;
  try {
    const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
    if (cube !== null) {
      ({ moves } = solve(cube, { maxLength: MAX_LENGTH, nodes: NODES, first: false }));
      if (!moves) {
        // Practically never happens at maxLength 22; keep the cube answered.
        ({ moves } = solve(cube, { maxLength: MAX_LENGTH, first: true }));
      }
    }
  } catch {
    // A bad cube.txt must not abort the whole run; fall through with no moves.
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (moves ?? []).map(moveName).join(' ') + '\n');
}
