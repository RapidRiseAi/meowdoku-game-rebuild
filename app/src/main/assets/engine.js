/* Pure puzzle rules shared by the Android screen and the test runner. */
(() => {
  "use strict";
  const presets = {
    Easy:   { size: 5, logic: "direct",  lives: 5, hints: 3, auto: true },
    Medium: { size: 7, logic: "layered", lives: 3, hints: 1, auto: true },
    Expert:  { size: 9, logic: "deep",    lives: 1, hints: 0, auto: false }
  };
  const logicNames = { direct: "Direct", layered: "Layered", deep: "Lookahead" };
  const allowed = (value, list, fallback) => list.includes(value) ? value : fallback;

  function settings(value = {}) {
    return {
      size: allowed(value.size, [5, 6, 7, 8, 9, 10], 5),
      logic: allowed(value.logic, Object.keys(logicNames), "direct"),
      lives: allowed(value.lives, [1, 3, 5, 0], 5),
      hints: allowed(value.hints, [0, 1, 3, -1], 3),
      auto: typeof value.auto === "boolean" ? value.auto : true
    };
  }
  function presetName(config) {
    return Object.keys(presets).find(name => Object.keys(presets[name]).every(k => presets[name][k] === config[k])) || "Custom";
  }
  function shuffle(items, random = Math.random) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }
  function drawMap(bank, config, bags, random = Math.random) {
    const key = config.size + "-" + config.logic;
    const entries = bank[config.size][config.logic];
    const bag = bags[key] || { left: [], last: -1 };
    if (!Array.isArray(bag.left) || !bag.left.every(i => Number.isInteger(i) && i >= 0 && i < entries.length)) bag.left = [];
    if (!bag.left.length) {
      bag.left = shuffle(entries.map((_, i) => i), random);
      const end = bag.left.length - 1;
      if (end > 0 && bag.left[end] === bag.last) [bag.left[0], bag.left[end]] = [bag.left[end], bag.left[0]];
    }
    bag.last = bag.left.pop();
    bags[key] = bag;
    const orientation = Math.floor(random() * 8);
    return { index: bag.last, orientation };
  }
  function mapFrom(bank, cfg, ref) {
    const n = cfg.size;
    const [regions, solution] = bank[n][cfg.logic][ref.index];
    const names = new Map(), cells = Array(n * n), found = [];
    for (let cell = 0; cell < n * n; cell++) {
      let row = Math.floor(cell / n), col = cell % n;
      for (let k = 0; k < (ref.orientation & 3); k++) [row, col] = [n - 1 - col, row];
      if (ref.orientation & 4) col = n - 1 - col;
      const id = regions[row * n + col];
      if (!names.has(id)) names.set(id, names.size);
      cells[cell] = names.get(id);
      if (+solution[row] === col) found.push(cell);
    }
    return { size: n, cells, solution: found };
  }
  function createRound(cfg, ref) {
    return { config: settings(cfg), ref, placed: [], marks: [], misses: [], hintsUsed: 0, hint: null, ms: 0, status: "playing", markHistory: [] };
  }
  function conflict(map, a, b) {
    const n = map.size, ar = Math.floor(a / n), br = Math.floor(b / n), ac = a % n, bc = b % n;
    return ar === br || ac === bc || map.cells[a] === map.cells[b] || (Math.abs(ar-br) === 1 && Math.abs(ac-bc) === 1);
  }
  function autoExcluded(map, round, cell) {
    return round.config.auto && round.placed.some(p => p !== cell && conflict(map, p, cell));
  }
  function isOpen(map, round, cell) {
    return round.status === "playing" && Number.isInteger(cell) && cell >= 0 && cell < map.cells.length &&
      !round.placed.includes(cell) && !round.misses.includes(cell) && !(round.givenMarks || []).includes(cell);
  }
  function toggleMark(map, round, cell) {
    if (!isOpen(map, round, cell)) return "occupied";
    const already = round.marks.indexOf(cell);
    if (already < 0 && autoExcluded(map, round, cell)) return "occupied";
    round.markHistory.push({cell, wasMarked: already >= 0});
    if (round.markHistory.length > 200) round.markHistory.shift();
    if (already >= 0) {
      round.marks.splice(already, 1);
      return "cleared";
    }
    round.marks.push(cell);
    return "marked";
  }
  function undoMark(round) {
    if (round.status !== "playing" || !round.markHistory.length) return false;
    const step = round.markHistory.pop();
    round.marks = round.marks.filter(i => i !== step.cell);
    if (step.wasMarked) round.marks.push(step.cell);
    return true;
  }
  function clearMarksAt(round, cell) {
    round.marks = round.marks.filter(i => i !== cell);
    round.markHistory = round.markHistory.filter(step => step.cell !== cell);
  }
  function placeDog(map, round, cell) {
    if (!isOpen(map, round, cell) || autoExcluded(map, round, cell)) return "occupied";
    clearMarksAt(round, cell);
    if (map.solution.includes(cell)) {
      round.placed.push(cell);
      if (round.hint && round.hint.cell === cell) round.hint = null;
      if (round.placed.length === map.size) round.status = "won";
      return round.status === "won" ? "won" : "dog";
    }
    round.misses.push(cell);
    if (round.config.lives && round.misses.length >= round.config.lives) round.status = "lost";
    return round.status === "lost" ? "lost" : "miss";
  }

  // The first tap always marks immediately. A second tap on the same tile replaces
  // only that provisional change with placement, including when the tile was marked.
  function taps() {
    let previous = null;
    function reset() { previous = null; }
    function tap(map, round, cell, now, place = placeDog) {
      const second = previous && previous.round === round && previous.cell === cell &&
        now >= previous.time && now - previous.time <= 350;
      if (second) {
        const changed = previous.changed;
        reset();
        if (changed) undoMark(round);
        return place(map, round, cell);
      }
      const result = toggleMark(map, round, cell);
      previous = {round, cell, time: now, changed: result === "marked" || result === "cleared"};
      return result;
    }
    return {tap, reset};
  }
  function hint(map, round) {
    if (round.status !== "playing") return null;
    if (round.hint) return round.hint;
    if (round.config.hints !== -1 && round.hintsUsed >= round.config.hints) return null;
    const n = map.size, groups = Array.from({ length: 3 * n }, () => []);
    for (let i = 0; i < map.cells.length; i++) {
      if (round.misses.includes(i) || round.placed.some(at => conflict(map, at, i))) continue;
      groups[Math.floor(i/n)].push(i);
      groups[n + i%n].push(i);
      groups[2*n + map.cells[i]].push(i);
    }
    const singleGroup = groups.findIndex(list => list.length === 1);
    let cell, reason;
    if (singleGroup !== -1) {
      cell = groups[singleGroup][0];
      let group;
      if (singleGroup < n) group = "row " + (singleGroup + 1);
      else if (singleGroup < 2*n) group = "column " + String.fromCharCode(65 + singleGroup % n);
      else group = "colour group " + String.fromCharCode(65 + singleGroup % n);
      reason = "Only one possible cell remains in " + group + ".";
    } else {
      cell = map.solution.find(i => !round.placed.includes(i));
      reason = "The dog for colour group " + String.fromCharCode(65 + map.cells[cell]) + " belongs on this tile.";
    }
    round.hintsUsed++;
    clearMarksAt(round, cell);
    round.hint = { cell, reason };
    return round.hint;
  }

  const api = { presets, logicNames, settings, presetName, drawMap, mapFrom, createRound, conflict, autoExcluded, toggleMark, undoMark, placeDog, taps, hint };
  globalThis.DogDoku = api;
  if (typeof module !== "undefined") module.exports = api;
})();
