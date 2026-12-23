# Determinations

![A frame of the wall: soft white and yellow cells of Conway's Game of Life on black, with a small retro window titled Determinations](web/og.png)

A code-art piece by Daan van der Zwaag¹ about where we start and which rules we live under, played out in Conway's Game of Life.

**See it live:** [determinations.vercel.app](https://determinations.vercel.app)

It is a wall made for a large touchscreen, and it runs in any browser. Every touch is a birth. What happens next is decided by a rule that every life on the wall shares, and that anyone can change. Visitors take their part of the wall home with a QR code.

The original 2023 desktop version, in Python, is in [cell.py](cell.py).

Everything runs in the browser. The pages make no network requests after loading and use no trackers, outside fonts or libraries.

## Run it

```bash
python3 tools/serve.py
```

Then open <http://127.0.0.1:8023>.

Tests need Node, plus a Python environment in `.venv` with `numpy` and `pillow`:

```bash
sh tests/run.sh
```

[GUIDE.txt](GUIDE.txt) covers everything else: the desktop version, gallery options (opening hours, sound, printing, a second screen), palette sources and deployment. The background research is in [reports](reports) and [research_notes](research_notes).

¹ Developed with Gregory Schweickert for Applied Technopoetics, Cornell Tech, New York, May 2023.
