#!/bin/sh
set -eu
for name in score17 intensity17 armory17 guns17 racks17 quality13 transfer16 handling15 fit15 bench16 adjacent16 stock16 displays16 exhibits16 studyShapes16 walls16 landscape15 doors16 nav16 team16 gadgets16
do
 echo "## $name"
 node --expose-gc tests/$name.mjs
done
LENGTH=6 STEP=17 STEPS=120 node tests/turn16.mjs
node tests/replay16.mjs
