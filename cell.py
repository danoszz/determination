import tkinter as tk
import random
import numpy as np
import math
import json
import hashlib
from pathlib import Path

# TODO: TITLE, DECIDE ON BACKGROUND, BUTTON NAMES

# Legacy ID -> rule pairs from the 2023 demo (e.g. dv239 -> 803, as shown on the slides).
# Read-only: new IDs are never written to disk; their rule is derived from a hash of the ID.
LEGACY_RULES_FILE = Path(__file__).resolve().parent / "idRuleMap.txt"

NUMBER_OF_RULES = 1024  # totalistic, k=2, Moore neighbourhood incl. centre: 2^10 rules
# Odd rules switch on every empty cell (bit 0 = "0 live cells around -> alive"), so the
# whole tile turns black or flashes. Hashed IDs only get one of the 512 even rules.
NUMBER_OF_EVEN_RULES = NUMBER_OF_RULES // 2

# Two ways to read "what determines us?":
#   MODE_OWN_START: everyone lives under the same laws (Conway's B3/S23);
#                   the ID decides where you start (your "place of birth").
#   MODE_OWN_RULE:  the 2023 version: everyone starts from the same single cell;
#                   the ID decides which of the 512 even rules you live under.
MODE_OWN_START = "start"
MODE_OWN_RULE = "rule"
MODE_LABELS = {MODE_OWN_START: "OWN START, SHARED RULE", MODE_OWN_RULE: "SHARED START, OWN RULE"}

# Conway's Game of Life: a dead cell with 3 live neighbours is born,
# a live cell with 2 or 3 live neighbours survives, every other cell dies.
LIFE_BIRTH = {3}
LIFE_SURVIVE = {2, 3}
LIFE_TIMESTEPS = 150
START_QUADRANT = 7  # the ID fills a 7x7 quadrant, mirrored into a 13x13 patch at the centre


def normalizeId(id):
    return id.strip().lower()


def idDigest(id):
    return hashlib.sha256(normalizeId(id).encode("utf-8")).digest()


def loadLegacyRules():
    try:
        with open(LEGACY_RULES_FILE) as f:
            raw = json.load(f)
    except (OSError, json.JSONDecodeError):
        return {}
    return {normalizeId(k): v for k, v in raw.items() if normalizeId(k)}


def startFromId(id, size):
    """The ID's 'place of birth': a mirror-symmetric patch of live cells at the centre.

    Bits come from the end of the ID's hash, so they don't overlap the bits
    used for the rule in MODE_OWN_RULE."""
    q = START_QUADRANT
    bits = np.unpackbits(np.frombuffer(idDigest(id)[-8:], dtype=np.uint8))[:q*q]
    quadrant = bits.reshape(q, q)
    # mirror around a shared centre row/column, so the patch is odd-sized and
    # centred on the tile's middle cell (like the single seed of MODE_OWN_RULE)
    top = np.hstack([quadrant, np.fliplr(quadrant)[:, 1:]])
    patch = np.vstack([top, np.flipud(top)[1:, :]])
    grid = np.zeros((size, size), dtype=np.uint8)
    offset = size // 2 - (q - 1)
    grid[offset:offset+patch.shape[0], offset:offset+patch.shape[1]] = patch
    return grid


def lifeStep(grid):
    # cells outside the tile count as dead: each tile is a world with walls
    padded = np.pad(grid, 1)
    h, w = grid.shape
    neighbours = sum(padded[1+dy:1+dy+h, 1+dx:1+dx+w]
                     for dy in (-1, 0, 1) for dx in (-1, 0, 1) if (dy, dx) != (0, 0))
    born = (grid == 0) & np.isin(neighbours, list(LIFE_BIRTH))
    survives = (grid == 1) & np.isin(neighbours, list(LIFE_SURVIVE))
    return (born | survives).astype(np.uint8)


def evolveLife(start, timesteps):
    frames = [start]
    for _ in range(timesteps - 1):
        frames.append(lifeStep(frames[-1]))
    return np.array(frames)


def totalisticStep(grid, rule):
    # Same as cellpylib's totalistic_rule(k=2) with a Moore neighbourhood:
    # sum the 3x3 block (centre included); the new cell is bit `sum` of the rule number.
    # Edges wrap around, as in cellpylib's evolve2d.
    padded = np.pad(grid.astype(np.int64), 1, mode="wrap")
    h, w = grid.shape
    total = sum(padded[1+dy:1+dy+h, 1+dx:1+dx+w] for dy in (-1, 0, 1) for dx in (-1, 0, 1))
    return ((rule >> total) & 1).astype(np.uint8)


def evolveRule(rule, size, timesteps):
    frames = [np.zeros((size, size), dtype=np.uint8)]
    frames[0][size // 2, size // 2] = 1
    for _ in range(timesteps - 1):
        frames.append(totalisticStep(frames[-1], rule))
    return np.array(frames)


def windowCellSize(app, tilesX, tilesY, caSize):
    # biggest whole-pixel cell size that keeps the grid within ~80% of the screen
    fitW = 0.8 * app.winfo_screenwidth() / (tilesX * caSize)
    fitH = 0.7 * app.winfo_screenheight() / (tilesY * caSize)
    return max(1, min(3, int(min(fitW, fitH))))


class App(tk.Tk):
    def __init__(self, *args, **kwargs):
        tk.Tk.__init__(self, *args, **kwargs)

        self.legacyRules = loadLegacyRules()

        self.title("Game of Life: what determines us?")
        self.caSize = 71
        self.numberOfCaX = 8
        self.numberOfCaY = 4
        self.cellsize = windowCellSize(self, self.numberOfCaX, self.numberOfCaY, self.caSize)
        self.numberOfTiles = self.numberOfCaX * self.numberOfCaY
        self.caCounter = 0
        self.mode = MODE_OWN_START

        self.canvas = tk.Canvas(self, width=self.caSize*self.cellsize*self.numberOfCaX, height=self.caSize*self.cellsize*self.numberOfCaY, borderwidth=0, highlightthickness=0)
        self.canvas.pack(side="top", fill="both", expand="true")

        # in MODE_OWN_RULE growth from one cell reaches the tile edge in ceil(71/2) steps
        self.ca_timesteps = math.ceil(self.caSize/2)

        self.rect = {}
        self.animationJobs = {}  # tile position -> pending after() id
        self.shownFrames = {}    # tile position -> last frame drawn, so only changes are redrawn

        # create frame outside canvas
        input_frame = tk.Frame(self)
        input_frame.pack(side=tk.BOTTOM)

        # create input field
        entry = tk.Entry(input_frame)
        entry.pack(side=tk.LEFT)

        self.createGrid()

        def submitClick():
            id = normalizeId(entry.get())
            entry.delete(0, tk.END)
            if not id:
                return
            self.addTile(id)

        # create button
        submit = tk.Button(input_frame, text='ENTER ID', command=submitClick)
        submit.pack(side=tk.LEFT)
        entry.bind("<Return>", lambda event: submitClick())

        # create button: someone without a netID, a random passer-by
        stranger = tk.Button(input_frame, text='STRANGER', command=lambda: self.addTile(f"stranger-{random.getrandbits(64):016x}"))
        stranger.pack(side=tk.LEFT)

        def modeClick():
            self.mode = MODE_OWN_RULE if self.mode == MODE_OWN_START else MODE_OWN_START
            mode.config(text=MODE_LABELS[self.mode])

        # create button: applies to the next ID entered, tiles already drawn stay as they are
        mode = tk.Button(input_frame, text=MODE_LABELS[self.mode], command=modeClick)
        mode.pack(side=tk.LEFT)

        def clearClick():
            for pos in list(self.animationJobs):
                self.cancelAnimation(pos)
            self.shownFrames.clear()
            self.caCounter = 0
            self.resetBackground()

        # create button
        clear = tk.Button(input_frame, text='CLEAR', command=clearClick)
        clear.pack(side=tk.RIGHT)

    def createGrid(self):
        # draw every cell once; later updates only recolour these items
        for column in range(self.caSize*self.numberOfCaX):
            for row in range(self.caSize*self.numberOfCaY):
                x1 = column * self.cellsize
                y1 = row * self.cellsize
                x2 = x1 + self.cellsize
                y2 = y1 + self.cellsize
                self.rect[row,column] = self.canvas.create_rectangle(x1,y1,x2,y2, outline="white", fill="white", tags="rect")

    def resetBackground(self, type="white"):
        if type in ("white", "black"):
            self.canvas.itemconfig("rect", fill=type)
            return
        for (row, column), item_id in self.rect.items():
            if type == "random":
                fill = "white" if random.randint(0,1) else "black"
            elif type == "check":
                fill = "white" if (column + row) % 2 == 0 else "black"
            else:
                raise ValueError(f"unknown background type: {type}")
            self.canvas.itemconfig(item_id, fill=fill)

    def map_position_to_2d_array_position(self):
        row = self.caCounter // self.numberOfCaX
        col = self.caCounter % self.numberOfCaX
        return (row, col)

    def getRule(self, id):
        # Same ID -> same rule, on any machine, without storing the ID.
        # Different IDs may share a rule (there are only 512 even ones).
        # Legacy 2023 pairs are kept as they were, even though 803 and 173 are odd.
        id = normalizeId(id)
        if id in self.legacyRules:
            return self.legacyRules[id]
        return (int.from_bytes(idDigest(id)[:4], "big") % NUMBER_OF_EVEN_RULES) * 2

    def evolve(self, id, mode=None):
        mode = mode or self.mode
        if mode == MODE_OWN_START:
            return evolveLife(startFromId(id, self.caSize), LIFE_TIMESTEPS)
        return evolveRule(self.getRule(id), self.caSize, self.ca_timesteps)

    def addTile(self, id):
        pos = self.map_position_to_2d_array_position()
        self.cancelAnimation(pos)
        self.drawCA(50, pos, self.evolve(id), i=0)
        # once the grid is full, wrap around and replace the oldest tile
        self.caCounter = (self.caCounter + 1) % self.numberOfTiles

    def cancelAnimation(self, pos):
        job = self.animationJobs.pop(pos, None)
        if job is not None:
            self.after_cancel(job)

    def drawCA(self, delay, pos, cellular_automaton, i, border=True):
        self.animationJobs.pop(pos, None)
        pos_r, pos_c = pos
        n = self.caSize
        frame = cellular_automaton[i].copy()
        last = i == len(cellular_automaton) - 1
        if border and last:
            frame[0, :] = frame[-1, :] = frame[:, 0] = frame[:, -1] = 1
        # first frame of a new ID redraws the whole tile, later frames only what changed
        previous = self.shownFrames.get(pos) if i > 0 else None
        changed = zip(*np.nonzero(frame != previous)) if previous is not None else np.ndindex(n, n)
        for r, c in changed:
            item_id = self.rect[pos_r*n + r, pos_c*n + c]
            self.canvas.itemconfig(item_id, fill="black" if frame[r, c] == 1 else "white")
        self.shownFrames[pos] = frame
        if last: return
        self.animationJobs[pos] = self.after(delay, lambda: self.drawCA(delay, pos, cellular_automaton, i + 1, border))


if __name__ == "__main__":
    app = App()
    app.mainloop()
