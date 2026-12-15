import math from './math.js';
import quantum from './quantum.js';
import geometry from './geometry.js';
import dictionary from './dictionary.js';
import emergence from './emergence.js';
import blackholes from './blackholes.js';

export const chapters = [math, quantum, geometry, dictionary, emergence, blackholes];
export const leaves = chapters.flatMap((chapter, i) =>
  chapter.pages.map((page, j) => ({
    id: '#' + chapter.id + '/' + (j + 1), chapter, page, i, j
  }))
);

// Only addresses we published can become bookmarks or storage keys.
export function locate(hash, last) {
  const [id, query] = (hash || last || '').split('?');
  const found = leaves.find(leaf => leaf.id === id || (!leaf.j && '#' + leaf.chapter.id === id));
  const param = new URLSearchParams(query).get('x');
  return {
    leaf: found || leaves[0],
    value: found && param?.trim() ? tick(found.page.control, Number(param)) : undefined
  };
}

export function tick({min, max, step}, x) {
  if (!Number.isFinite(x)) return undefined;
  const index = Math.round((Math.min(max, Math.max(min, x)) - min) / step);
  return Number((min + index * step).toPrecision(12));
}

export function decode(page, json) {
  let data;
  try { data = JSON.parse(json); } catch {}
  const choice = data?.choice;
  return {
    x: tick(page.control, data?.x) ?? page.control.initial,
    choice: Number.isInteger(choice) && page.quiz.options[choice] ? choice : null
  };
}
