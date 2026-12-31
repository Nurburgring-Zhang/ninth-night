#!/bin/sh
set -eu
for test in craft18 botany18 fjord18 inside18
do
 node --expose-gc "tests/$test.mjs"
done
exec sh tests/run17.sh
