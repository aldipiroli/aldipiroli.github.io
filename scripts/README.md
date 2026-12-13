# Media workflow

Run from the repository root with Python 3, Pillow and FFmpeg (libx264 and libwebp).

```sh
python3 scripts/prepare.py path/to/file --dest projects/my_project
```

Choose interactively or pass `--kind profile`, `--kind image` or `--kind video`.
The script creates `img/` under the destination, defaulting to the input's
directory. It reuses an existing `img/`. Use one destination per entry.
Check existing files before using `--force`.

- Profile and general images produce `img/teaser.webp` up to 640 px wide.
  Profiles are center-cropped square. Use `--dest misc` for the site portrait.
- Movies, animated WebP and GIF produce a silent H.264 `img/teaser.mp4` and
  `img/teaser.preview.webp`. Transparency is lost in video.

Use the printed dimensions in HTML. For loops, set the image's `src` to
the poster and `data-video` to the MP4, relative to the page. Ensure
`previews.js` is loaded. Lazy-load below the fold. Check playback and
pausing after scrolling. Commit the generated files and page edits.

Keep original media outside the site. Commit only the displayed files.
If video playback fails, the page keeps the WebP poster. The animation
encoder in `previews.py` is used by `prepare.py`.
