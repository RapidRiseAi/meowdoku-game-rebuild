"""Generate connected, unique habitat maps and classify their required deductions."""
import argparse
from collections import defaultdict
from functools import lru_cache
import json
from pathlib import Path
import random

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "build/legacy-boards.js"
TIERS = ("direct", "layered", "deep")
SIZES = range(5, 11)


def bits(mask):
    while mask:
        lowest = mask & -mask
        yield lowest.bit_length() - 1
        mask ^= lowest


@lru_cache(maxsize=None)
def neighbours(size):
    result = []
    for index in range(size * size):
        row, col = divmod(index, size)
        result.append([r * size + c for r, c in
                       ((row - 1, col), (row + 1, col), (row, col - 1), (row, col + 1))
                       if 0 <= r < size and 0 <= c < size])
    return result


def grow_map(size, rng):
    cols = list(range(size))
    while True:
        rng.shuffle(cols)
        if all(abs(a - b) > 1 for a, b in zip(cols, cols[1:])):
            break
    seeds = [r * size + c for r, c in enumerate(cols)]
    habitat = [-1] * (size * size)
    frontiers = [[] for _ in seeds]
    adjacency = neighbours(size)
    for label, cell in enumerate(seeds):
        habitat[cell] = label
    for label, cell in enumerate(seeds):
        frontiers[label] = [adj for adj in adjacency[cell] if habitat[adj] < 0]
    # Uneven growth makes thin ridges, small pockets and larger open habitats.
    bias = [rng.uniform(0.03, 1.0) ** 2 for _ in seeds]
    for _ in range(size * size - size):
        active = [i for i, edge in enumerate(frontiers) if edge]
        label = rng.choices(active, weights=[bias[i] for i in active])[0]
        cell = rng.choice(frontiers[label])
        habitat[cell] = label
        for edge in frontiers:
            if cell in edge:
                edge.remove(cell)
        frontiers[label].extend(at for at in adjacency[cell]
                                if habitat[at] < 0 and at not in frontiers[label])
    names = {}
    return ''.join(chr(65 + names.setdefault(value, len(names))) for value in habitat)


class Logic:
    def __init__(self, data):
        self.n = n = int(len(data) ** 0.5)
        self.full = (1 << (n * n)) - 1
        groups = [0] * (3 * n)
        self.cell_groups = []
        for cell, letter in enumerate(data):
            row, col = divmod(cell, n)
            group_ids = (row, n + col, 2 * n + ord(letter) - 65)
            self.cell_groups.append(sum(1 << g for g in group_ids))
            for group in group_ids:
                groups[group] |= 1 << cell
        self.groups = groups
        self.open_groups = (1 << len(groups)) - 1
        self.peers = []
        for cell in range(n * n):
            row, col = divmod(cell, n)
            peer = 0
            for g in bits(self.cell_groups[cell]):
                peer |= groups[g]
            for r in (row-1, row+1):
                for c in (col-1, col+1):
                    if 0 <= r < n and 0 <= c < n:
                        peer |= 1 << (r * n + c)
            self.peers.append(peer)

    def options(self, groups, live):
        return [(self.groups[g] & live) for g in bits(groups)]

    def solutions(self, live, groups, limit=2):
        if not groups:
            return [()]
        choices = min(self.options(groups, live), key=int.bit_count)
        answers = []
        for cell in bits(choices):
            rest = self.solutions(live & ~self.peers[cell],
                                  groups & ~self.cell_groups[cell], limit - len(answers))
            answers.extend((cell, *other) for other in rest)
            if len(answers) >= limit:
                break
        return answers

    def grade(self):
        live, groups, used_intersection = self.full, self.open_groups, False
        while groups:
            options = self.options(groups, live)
            forced = next((mask for mask in options if mask.bit_count() == 1), 0)
            if forced:
                cell = forced.bit_length() - 1
                live &= ~self.peers[cell]
                groups &= ~self.cell_groups[cell]
                continue
            removed = 0
            for options_in_group in options:
                common = live
                for cell in bits(options_in_group):
                    common &= self.peers[cell]
                # Each candidate in a group conflicts with every other member.
                # Keep that group's own candidates, eliminate only outside it.
                removed |= common & ~options_in_group
            if not removed:
                return "deep"
            used_intersection = True
            live &= ~removed
        return "layered" if used_intersection else "direct"


def canonical(data, n):
    def normalized(cells):
        rename = {}
        return tuple(rename.setdefault(cell, len(rename)) for cell in cells)
    board = [list(data[r*n:(r+1)*n]) for r in range(n)]
    forms = []
    for _ in range(4):
        forms.append(normalized(v for row in board for v in row))
        forms.append(normalized(v for row in board for v in reversed(row)))
        board = list(zip(*board[::-1]))
    return min(forms)


def generate_size(n, count, limit):
    rng = random.Random(342981 + 3919 * n)
    maps = defaultdict(list)
    seen = set()
    for attempt in range(1, limit + 1):
        data = grow_map(n, rng)
        solver = Logic(data)
        answers = solver.solutions(solver.full, solver.open_groups)
        if len(answers) != 1:
            continue
        grade = solver.grade()
        if len(maps[grade]) >= count:
            continue
        key = canonical(data, n)
        if key in seen:
            continue
        seen.add(key)
        solution = ''.join(str(cell % n) for cell in sorted(answers[0]))
        maps[grade].append([data, solution])
        if all(len(maps[t]) == count for t in TIERS):
            break
    print(f"{n}x{n}: {[(t,len(maps[t])) for t in TIERS]} after {attempt} maps", flush=True)
    return {t: maps[t] for t in TIERS}


if __name__ == "__main__":
    from concurrent.futures import ProcessPoolExecutor
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--count", type=int, default=12)
    parser.add_argument("--limit", type=int, default=450000)
    parser.add_argument("--sizes", type=int, nargs="+", default=list(SIZES))
    parser.add_argument("--output", type=Path, default=OUTPUT)
    args = parser.parse_args()
    with ProcessPoolExecutor(max_workers=min(len(args.sizes), 4)) as pool:
        jobs = {n: pool.submit(generate_size, n, args.count, args.limit) for n in args.sizes}
        bank = {n: job.result() for n, job in jobs.items()}
    if any(len(bank[n][tier]) != args.count for n in bank for tier in TIERS):
        raise SystemExit("Generation limit reached before filling every requested pool")
    header = 'if (typeof globalThis === "undefined") window.globalThis = window;\n'
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(header + "globalThis.DOG_DOKU_BOARDS = " + json.dumps(bank, separators=(',', ':')) + ";\n")
