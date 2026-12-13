"""Generate site previews from original media with Pillow and ffmpeg."""
import subprocess

from PIL import Image, ImageSequence


def preview(path, output):
    image = Image.open(path)

    canvas = (0, 0, *image.size)
    width = min(image.width, 640)
    height = round(image.height * width / image.width)
    width += width % 2
    height += height % 2
    size = (width, height)
    image.resize(size, Image.Resampling.LANCZOS).save(
        output.with_suffix('.preview.webp'), quality=88)

    # Preserve longer holds (including duplicate frames merged by WebP).
    tick = image.info.get('duration') or 100
    tick = {42: 1000 / 24, 67: 1000 / 15, 83: 1000 / 12}.get(tick, tick)
    with subprocess.Popen([
        'ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
        '-s', f'{width}x{height}', '-r', str(1000 / tick), '-i', '-',
        '-c:v', 'libx264', '-threads', '4', '-crf', '22', '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart', str(output.with_suffix('.mp4'))
    ], stdin=subprocess.PIPE) as encoder:
        elapsed = written = 0
        for frame in ImageSequence.Iterator(image):
            # Pillow expands the canvas for GIF frames outside the logical screen.
            # Clip before resizing so the visible scene doesn't shrink mid-loop.
            if frame.size != canvas[2:]:
                frame = frame.crop(canvas)
            pixels = frame.convert('RGB').resize(size, Image.Resampling.LANCZOS).tobytes()
            elapsed += frame.info.get('duration') or 100
            count = max(1, round(elapsed / tick) - written)
            encoder.stdin.write(pixels * count)
            written += count
    if encoder.returncode:
        raise RuntimeError(path)
