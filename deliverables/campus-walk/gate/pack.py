"""Encode the four Blender renders for the single-file, offline campus walk."""
from pathlib import Path
from PIL import Image

out = Path(__file__).resolve().parent / 'renders'
for name in ('east', 'detail', 'aerial', 'approach'):
    with Image.open(out / f'{name}.png') as im:
        if im.size != (3840, 2160):
            raise ValueError(f'{name} expected UHD: {im.size}')
        photo = im.convert('RGB')
        photo.save(out / f'{name}.webp', quality=92, method=5)
        if name == 'east':
            photo.resize((1440, 810), Image.Resampling.LANCZOS).save(
                out / 'east-preview.jpg', quality=93, subsampling=0)
        print(name, photo.size, flush=True)
