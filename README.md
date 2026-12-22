# What determines us?

![A frame of the wall: soft white and yellow cells of Conway's Game of Life on black, with a small retro window titled What determines us?](web/og.png)

A code-art piece by Daan van der Zwaag¹ about where we start and which rules we live under, played out in Conway's Game of Life.

**See it live:** [the web piece](https://determination-nine.vercel.app) · [the wall](https://determination-nine.vercel.app/gallery.html)

- **The web piece:** your computer's own description decides where your life starts, or which of 512 laws it lives under. You can also draw a start of your own and export it.
- **The wall:** a shared, fullscreen Game of Life for a large touchscreen. Every touch is a birth. Visitors take their part of the wall home with a QR code.
- **The 2023 installation:** the original desktop version, in Python.

Everything runs in the browser. The pages make no network requests after loading and use no trackers, outside fonts or libraries.

## Run it

```bash
python3 tools/serve.py
```

Then open <http://127.0.0.1:8023> for the web piece, or <http://127.0.0.1:8023/gallery.html> for the wall.

Tests need Node, plus a Python environment in `.venv` with `numpy` and `pillow`:

```bash
sh tests/run.sh
```

[GUIDE.txt](GUIDE.txt) covers everything else: the desktop version, gallery options (opening hours, sound, printing, a second screen), palette sources and deployment. The background research is in [reports](reports) and [research_notes](research_notes).

¹ Developed with Gregory Schweickert for Applied Technopoetics, Cornell Tech, New York, May 2023.
