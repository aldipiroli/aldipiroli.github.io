"""Prepare one site's media entry in an img directory."""
import argparse
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

from PIL import Image, ImageOps, UnidentifiedImageError

from previews import preview


def make_video(source, folder):
    movie = folder / 'teaser.mp4'
    poster = folder / 'teaser.preview.webp'
    try:
        with Image.open(source) as image:
            if not getattr(image, 'is_animated', False):
                raise ValueError('Choose general image for a still picture.')
    except UnidentifiedImageError:
        # FFmpeg handles movie containers. Pillow handles animated WebP and GIF.
        subprocess.run([
            'ffmpeg', '-v', 'error', '-i', str(source), '-an',
            '-vf', "scale=w='min(640,iw)':h=-2:force_divisible_by=2:force_original_aspect_ratio=decrease",
            '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22',
            '-movflags', '+faststart', str(movie)
        ], check=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-i', str(movie),
                        '-frames:v', '1', '-quality', '88', str(poster)], check=True)
    else:
        preview(source, movie)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('file', type=Path)
    parser.add_argument('--dest', type=Path, help='Entry directory (defaults to input folder)')
    parser.add_argument('--kind', choices=['profile', 'video', 'image'])
    parser.add_argument('--force', action='store_true', help='Replace existing outputs')
    args = parser.parse_args()
    source = args.file.expanduser().resolve()
    if not source.is_file():
        parser.error(f'File not found: {source}')
    kind = args.kind
    while not kind:
        choice = input('1) Profile picture  2) Project video  3) General image\nChoose 1–3: ')
        kind = {'1': 'profile', '2': 'video', '3': 'image'}.get(choice.strip())

    parent = args.dest.expanduser().resolve() if args.dest else source.parent
    dest = parent if parent.name == 'img' else parent / 'img'
    with TemporaryDirectory() as tmp:
        folder = Path(tmp)
        if kind == 'video':
            make_video(source, folder)
        else:
            with Image.open(source) as image:
                if getattr(image, 'is_animated', False):
                    parser.error('Choose project video to preserve animation.')
                image = ImageOps.exif_transpose(image)
                if kind == 'profile':
                    edge = min(640, *image.size)
                    image = ImageOps.fit(image, (edge, edge), Image.Resampling.LANCZOS)
                else:
                    image.thumbnail((640, image.height), Image.Resampling.LANCZOS)
                image.save(folder / 'teaser.webp', quality=88)

        outputs = list(folder.iterdir())
        for file in outputs:
            target = dest / file.name
            if target.resolve() == source:
                parser.error('Choose a different --dest to preserve the input.')
            if target.exists() and not args.force:
                parser.error(f'{target} exists. Use --force to replace it.')
        dest.mkdir(parents=True, exist_ok=True)
        for file in outputs:
            target = dest / file.name
            target.write_bytes(file.read_bytes())
            print(target)
            if file.suffix == '.webp':
                with Image.open(file) as preview_image:
                    print(f'width="{preview_image.width}" height="{preview_image.height}"')


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        raise SystemExit(str(error))
