"""Bake an outdoor walking surface from the updated game mesh in local x (east), y (south)."""
from pathlib import Path
import numpy as np, cv2 as cv, gzip
root=Path('../north-v6')
with Path('radiology/blender/blocks.bin').open('rb') as stream:
    n,f,t=map(int,np.fromfile(stream,'<u4',3))
    vertices=np.fromfile(stream,'<f4',3*n).reshape(-1,3)
    tris=vertices[np.fromfile(stream,'<u4',3*f).reshape(-1,3)]
    stream.seek(4*f,1)
    trees=np.fromfile(stream,'<f4',6*t).reshape(-1,6)
S=5
xmin,ymin=116,166
a=np.zeros((833*S,1602*S),np.uint8)
lo=tris[:,:,2].min(1)
hi=tris[:,:,2].max(1)
# Sort upward: the highest reachable floor wins. Taller walls are impassable.
for i in np.argsort(hi):
    if hi[i]<.01 or lo[i]>1.98:continue
    level=255 if hi[i]>1.97 else int(round(50*hi[i]))
    pts=np.rint((tris[i,:,:2]-[xmin,ymin])*S).astype(np.int32)
    cv.fillConvexPoly(a,pts,level)
water=cv.imread(str(root/'web/public/air/lake.png'),cv.IMREAD_GRAYSCALE)
ix=((np.arange(a.shape[1])/S+xmin+160)*water.shape[1]/2340).astype(int)
iy=((np.arange(a.shape[0])/S+ymin+220)*water.shape[0]/1570).astype(int)
lake=water[np.ix_(iy,ix)]>100
a[lake & (a<5)]=255
# The underside of Tongli Bridge overlaps the ground in plan. Replace it with
# the actual traversable deck, two footways, ramps, parapets and pylon bases.
def xy(x,y):return round((x-xmin)*S),round((y-ymin)*S)
for ix in range(963*S+3,1100*S+3):
    x=ix/S
    factor=min(1,max(0,(68.5-abs(x-1032))/25))
    for j in range(-52,53):
        d=abs(j)/S
        z=.04+factor*(2.81+(.2 if d>=7 else 0))
        stop=(d>=9.9 and factor>.11) or (abs(x-1032)<1.32 and d>=7.65)
        if d>=8 and d<=9.1 and abs(x-1032)<35 and abs(x-1032)>10:
            stop |= abs((abs(x-1032)-10.7)/5.11-round((abs(x-1032)-10.7)/5.11))<.07
        a[(579-ymin)*S+j,ix-xmin*S]=255 if stop else round(z*50)
for x,y,r,h,kind,rot in trees:
    if h>1.3:cv.circle(a,xy(x,y),max(1,round(.048*r*S)),255,-1)
# A clearance margin around impassable surfaces.
a[cv.dilate((a==255).astype('uint8'),cv.getStructuringElement(cv.MORPH_ELLIPSE,(3,3)))>0]=255
a[:2]=255;a[-2:]=255;a[:,:2]=255;a[:,-2:]=255
Path('terrain.gz').write_bytes(gzip.compress(a.tobytes(),compresslevel=6,mtime=0))
for x,y in [(766,507),(766,500),(766,498),(766,489),(766,479),(766,470),(766,465),(766,450),(766,430),(766,579),(1032,579)]:
    print(x,y,a[xy(x,y)[::-1]])
preview=np.where(a==255,0,210-np.minimum(a,160)).astype(np.uint8)
cv.imwrite('review/paths.png',cv.resize(preview,(1000,520),interpolation=cv.INTER_AREA))
cv.imwrite('review/spawn.png',preview[1260:1930,2860:3640])


# One metre roof clearance and a landing mask connected to the North approach.
roof=np.zeros((833,1602),np.uint8)
for i in np.argsort(hi):
    if hi[i]<3.6: continue
    pts=np.rint(tris[i,:,:2]-[xmin,ymin]).astype(np.int32)
    cv.fillConvexPoly(roof,pts,min(126,int(np.ceil(hi[i]))))
clear=cv.erode((a<255).astype(np.uint8),np.ones((5,5),np.uint8))
_,regions=cv.connectedComponents(clear,connectivity=4)
safe=(regions[::S,::S]==regions[xy(765,501)[::-1]]) & (roof<4)
# Landing must leave room to move, not just permit the centre of the feet.
# Reuse the 0.39 m step limit over a wider landing patch and reject elevated
# hedge/planter tops. The long bridge and North entrance have raised decks.
kernel=np.ones((9,9),np.uint8)
patch=cv.dilate(a,kernel)[::S,::S]-cv.erode(a,kernel)[::S,::S]
deck=np.zeros_like(safe)
deck[570-ymin:589-ymin,964-xmin:1101-xmin]=True
deck[470-ymin:489-ymin,750-xmin:783-xmin]=a[::S,::S][470-ymin:489-ymin,750-xmin:783-xmin]<=38
safe &= (patch<=19)&((a[::S,::S]<=24)|deck)
safe[:2]=False;safe[-2:]=False;safe[:,:2]=False;safe[:,-2:]=False
print('max height, landing cells:',roof.max(),safe.sum())
Path('roof.gz').write_bytes(gzip.compress((roof+128*safe.astype(np.uint8)).tobytes(),mtime=0))
