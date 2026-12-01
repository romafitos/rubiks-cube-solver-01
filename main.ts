// Rubik's cube solver entry: reads every /input/<id>/cube.txt, writes /output/<id>/solution.txt.
// The search is limited by a fixed count of search nodes, never by the clock, so two runs give the same bytes.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fromFacelets, applyMoves, isSolved, moveName, solve, tables } from './solver.ts';

const IN = process.env.MAKEFUN_INPUT_DIR || '/input';
const OUT = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// Total work for the whole run, shared out over the cubes still to solve (unused work rolls on to the next).
// 55M nodes is about 22 s on one core locally, under half of the 60 s wall for all ten cubes (room for a slower grader).
const TOTAL_NODES = 55_000_000;

function main(): void {
  tables();
  const ids = existsSync(IN) ? readdirSync(IN).filter((d) => existsSync(join(IN, d, 'cube.txt'))).sort() : [];
  let left = TOTAL_NODES;
  ids.forEach((id, i) => {
    let text = '';
    try {
      const cube = fromFacelets(readFileSync(join(IN, id, 'cube.txt'), 'utf8').trim());
      const share = Math.max(200_000, Math.floor(left / (ids.length - i)));
      const r = solve(cube, share);
      left -= Math.min(r.nodes, share);
      // Only an answer that really solves the cube when replayed is written.
      if (isSolved(applyMoves(cube, r.moves))) text = r.moves.map(moveName).join(' ');
    } catch {
      text = '';
    }
    mkdirSync(join(OUT, id), { recursive: true });
    writeFileSync(join(OUT, id, 'solution.txt'), text + '\n');
  });
}

main();
