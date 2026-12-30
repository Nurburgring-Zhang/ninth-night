import assert from 'node:assert/strict';
import {chapters, layout, prologue, epilogue} from '../src/campaign.js';

assert.equal(chapters.length, 9);
for (const line of [prologue, epilogue]) assert(line.length > 0 && line.length <= 110);
for (const value of [0, NaN, 9.5, 10]) assert.throws(() => layout(value), RangeError);
const names = new Set(), floors = new Set();
for (const [index, chapter] of chapters.entries()) {
  const floor = index + 1;
  assert.equal(chapter.title.length, 4);
  assert.match(chapter.en, /^[A-Z]+$/);
  assert(chapter.boss.length >= 2 && chapter.boss.length <= 5);
  for (const line of [chapter.intro, chapter.mid, chapter.outro]) assert(line.length && line.length <= 45);
  assert.equal(chapter.rooms.length, 36);
  for (const name of chapter.rooms) {
    assert(name.length >= 2 && !names.has(name), name);
    names.add(name);
  }
  assert.equal(chapter.notes.length, 3);
  for (const note of chapter.notes) assert(note.title && note.text.length >= 75 && note.text.length <= 110);

  const {links, start, boss, route, kit, notes} = layout(floor);
  assert.equal(links.length, 36);
  assert.deepEqual(links[start], [start - 6]);
  if (index) assert.equal(layout(index).boss, start);
  assert.equal(links[boss].length, 1);
  assert.equal(route[0], start);
  assert.equal(route.at(-1), boss);
  let edges = 0;
  for (const [x, adjacent] of links.entries()) {
    assert.equal(new Set(adjacent).size, adjacent.length);
    for (const y of adjacent) {
      assert(links[y].includes(x));
      assert.equal(Math.abs(x % 6 - y % 6) + Math.abs(Math.floor(x / 6) - Math.floor(y / 6)), 1);
      if (y > x) edges++;
    }
  }
  assert(edges - 35 >= 2);
  assert(links.some((row, x) => row.length === 1 && !route.includes(x)));
  floors.add(JSON.stringify(links.map(row => row.toSorted())));
  const distance = Array(36).fill(Infinity), paths = Array(36).fill(0), queue = [start];
  distance[start] = 0;
  paths[start] = 1;
  for (const x of queue) {
    for (const y of links[x]) {
      if (distance[y] === Infinity) {
        queue.push(y);
        distance[y] = distance[x] + 1;
      }
      if (distance[y] === distance[x] + 1) paths[y] += paths[x];
    }
  }
  assert.equal(queue.length, 36);
  assert.equal(paths[boss], 1);
  assert.equal(distance[boss], route.length - 1);
  assert(distance[boss] >= 21);
  for (const [i, x] of route.entries()) {
    assert.equal(distance[x], i);
    if (i) assert(links[route[i - 1]].includes(x));
  }
  assert.equal(notes.length, 3);
  assert.equal(kit.length, 6);
  assert.equal(new Set([start, boss, ...notes, ...kit]).size, 11);
  for (const x of [...notes, ...kit]) assert(links[x]);
  assert.equal(notes.filter(x => route.includes(x)).length, 2);
  assert.equal(kit.filter(x => route.includes(x)).length, 4);
  assert(kit.includes(route.at(-2)));
  console.log(floor, chapter.title, 'doors', distance[boss], 'loops', edges - 35, 'notes', notes.map(x => chapter.rooms[x]));
}
assert.equal(floors.size, 9);
assert.equal(chapters.at(-1).boss, '僵尸王');
console.log('9 floors, 324 distinct rooms, 27 notes, 54 kits verified.');
