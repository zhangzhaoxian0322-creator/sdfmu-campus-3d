"""Compress the three UHD renders for offline viewing, preserving full size."""
from pathlib import Path
from PIL import Image
out=Path(__file__).resolve().parent/'renders'
for name in ('front','air','top'):
    with Image.open(out/(name+'.png')) as im:
        assert im.size==(3840,2160), im.size
        img=im.convert('RGB')
        img.save(out/(name+'.webp'),quality=91,method=5)
        img.resize((1440,810),Image.Resampling.LANCZOS).save(out/(name+'-preview.jpg'),quality=94,subsampling=0)
        print(name, im.size)
