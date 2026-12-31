#!/bin/sh
set -eu
for test in junction19 budget19 perf19 pacing13 retune13 tactics19 exterior19 carving19 frame19 attack19 wreckage14 salvageShaders14
do
  node --expose-gc "tests/$test.mjs"
done
CHECK_BEAM=1 node --expose-gc tests/stream19.mjs
ROUTE_ONLY=1 LENGTH=6 STEP=17 STEPS=120 node tests/stream19.mjs
for t in craft18 botany18 fjord18 inside18 score17 intensity17 armory17 fit15 handling15 guns17 racks17 quality13; do
 node --expose-gc "tests/$t.mjs"
done
node tests/replay19.mjs
