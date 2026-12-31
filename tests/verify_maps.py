"""Check every shipped map independently of the generator's search algorithm."""
import json
from math import isqrt
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from generate_boards import Logic, canonical

data = (ROOT / "app/src/main/assets/boards.js").read_text()
bank = json.loads(data.split("globalThis.DOG_DOKU_BOARDS = ", 1)[1].strip().removesuffix(";"))


def verify_map(terrain, columns, size):
    n = isqrt(len(terrain))
    assert n == size and len(terrain) == n*n and len(columns) == n
    assert set(terrain) == {chr(65+k) for k in range(n)}
    for region in set(terrain):
        cells = {i for i, value in enumerate(terrain) if value == region}
        reached = {next(iter(cells))}
        frontier = list(reached)
        while frontier:
            cell = frontier.pop()
            r, c = divmod(cell, n)
            for x, y in ((r+1,c),(r-1,c),(r,c+1),(r,c-1)):
                at = x*n+y
                if 0 <= x < n and 0 <= y < n and at in cells and at not in reached:
                    reached.add(at)
                    frontier.append(at)
        assert reached == cells, "Disconnected region"

    # Fixed row order with independent column and habitat masks. Stop on ambiguity.
    def search(row, last, used_cols, used_regions, prefix):
        if row == n:
            results.append(prefix)
            return
        for col in range(n):
            region = ord(terrain[row*n+col])-65
            if abs(last-col) <= 1 or used_cols & (1<<col) or used_regions & (1<<region):
                continue
            search(row+1, col, used_cols|(1<<col), used_regions|(1<<region), prefix+str(col))
            if len(results) == 2:
                return

    results = []
    search(0, -n-2, 0, 0, "")
    assert results == [columns], (results, columns)


def main():
    total = 0
    assert set(bank) == set(map(str, range(5,11)))
    for size, groups in bank.items():
        assert set(groups) == {"direct","layered","deep"}
        seen = set()
        for expected, entries in groups.items():
            assert len(entries) >= 12
            for terrain, cols in entries:
                verify_map(terrain, cols, int(size))
                assert Logic(terrain).grade() == expected
                key = canonical(terrain,int(size))
                assert key not in seen, "Duplicate map under symmetry"
                seen.add(key)
                total += 1
    print(f"{total} distinct maps: connected colour regions, correct unique solutions and verified difficulty labels.")


if __name__ == "__main__":
    main()
