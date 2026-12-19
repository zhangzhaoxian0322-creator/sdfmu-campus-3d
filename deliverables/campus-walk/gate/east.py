"""East gate, Changcheng Road. Local design scale, not surveyed.
u increases to the viewer's right (north); d measures east from the centre
of the outer facade. All exports share the exact same triangle buffer.
"""
from pathlib import Path
import sys,gzip,json
D=Path(__file__).resolve().parent
base=D.parents[1]/'north-v6'
sys.path.insert(0,str(base))
from meshlib import *
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
import shapely as sh
rand.seed(1047)
R=rand.uniform
X,Y=1653.,579.
H=20.8; OPEN=17.4; SPRING=16.0; DEPTH=6.8; OUT=39.6
granite=(139,94,86);groove=(69,46,43);brown=(96,63,57)
pale=(184,142,126);seal=(65,49,45);cream=(220,211,188);gold=(255,204,104)
coal=(41,46,48);steel=(165,170,166);al=(207,207,198);glass=(52,76,82)
yellow=(227,169,47);traffic=(188,55,35);white=(227,223,203)
def arc(u):return .00355*u*u
def at(u,d,z):return X+d,Y-u,z
def B(u,d,z,w,t,h,c,m=0):
 box(*at(u,d,z),t,w,h,c,m=m)
def post(u,d,z,r,h,c,m=0,n=12):
 cyl(*at(u,d,z),r,h,c,n,m)
def beam(a,b,r,c,m=0):rod(at(*a),at(*b),r,c,m)
def slab(l,r,back,front,z0,z1,c,m=0):
 extrusion([at(u,d+arc(u),0)[:2] for u,d in ((l,back),(r,back),(r,front),(l,front))],z0,z1-z0,c,m,True)
def face(l,r,z0,z1,d,c,side=1):
 k=d if side>0 else -DEPTH-d
 p=[at(u,arc(u)+k,z) for u,z in [(l,z0),(r,z0),(r,z1),(l,z1)]]
 build(p,[(0,1,2,3) if side>0 else (3,2,1,0)],c)
def tiles(l,r,z0,z1,n,rows,d,c,side=1,cut=.027):
 w=(r-l)/n;h=(z1-z0)/rows
 for i in range(n):
  for j in range(rows):
   face(l+i*w+cut/2,l+(i+1)*w-cut/2,z0+j*h+cut/2,z0+(j+1)*h-cut/2,d,tint(c,R(.934,1.058)),side)
def relief(l,r,z0,z1,base,top,c,s=1):
 if s<0:base,top=-DEPTH-top,-DEPTH-base
 slab(l,r,base,top,z0,z1,c)
def coin(u,z,s):
 n=32
 coords=[at(u+.57*cos(2*pi*i/n),arc(u+.57*cos(2*pi*i/n))+(0 if s>0 else -DEPTH)+s*t,z+.57*sin(2*pi*i/n)) for t in (-.09,.18) for i in range(n)]
 faces=[(j,(j+1)%n,(j+1)%n+n,j+n) for j in range(n)]+[tuple(range(n,n*2))]
 build(coords,faces if s>0 else [q[::-1] for q in faces],pale)
# The beam bends in plan. The soffit stays level, not a vertical arch.
for j in range(-15,15):
 l=j*1.16;r=l+1.16
 slab(l,r,-DEPTH+.24,-.24,SPRING,H,groove)
 for s in (-1,1):
  if abs(j+.5)<13:
   relief(l,r,SPRING,H,-.25,-.016,brown,s)
   tiles(l,r,SPRING,H,1,4,.012,granite,s,.036)
  else:
   relief(l,r,SPRING,16.27,-.25,.0,granite,s)
   relief(l,r,19.85,H,-.25,.0,granite,s)
   for k in range(3):
    a=16.27+k*1.19
    relief(l,r,a,a+.176,-.24,.03,granite,s)
    relief(l,l+.16,a,a+1.19,-.24,.03,granite,s)
    face(l+.16,r,a+.18,a+1.19,-.232,brown,s)
   relief(r-.08,r,16.27,19.85,-.245,0,granite,s)
  relief(l,r,H-.12,H+.015,-.022,.058,pale,s)
 for k in range(6):
  a=-DEPTH+k*DEPTH/6
  slab(l+.014,r-.014,a+.018,a+DEPTH/6-.018,15.96,16.02,tint((134,100,87),R(.94,1.04)))
 slab(l,r,-DEPTH+.09,-.09,H-.02,H+.025,(120,112,106))
for u in (-10.44,-3.48,3.48,10.44):
 B(u,arc(u)-3.4,15.87,.56,4.52,.12,seal,2)
 B(u,arc(u)-3.4,15.84,.47,4.39,.038,(240,238,215),2)
# Side masses: 3 bays each side with inset medallions and the characteristic
# relief square grids. Return elevations are deliberately simpler.
for hand in (-1,1):
 def interval(a,b):return sorted((a*hand,b*hand))
 l,r=interval(OPEN,19.8)
 slab(l,r,-DEPTH,0,0,H,groove)
 for side in (1,-1):
  tiles(l,r,0,H,2,16,.022,granite,side)
  relief(l,r,0,.44,.0,.055,brown,side)
  for z in (.47,1.81,H-.82):relief(l,r,z,z+.075,0,.044,pale,side)
 for edge in (OPEN,OUT):
  u=hand*edge;g=arc(u)
  for i in range(5):
   for j in range(16):
    B(u+(.012*hand if edge==OUT else -.012*hand),g-(i+.5)*DEPTH/5,.014+1.30*j,.032,DEPTH/5-.03,1.271,tint(granite,R(.89,1.06)))
 for b in range(3):
  a=19.8+6.60*b;l,r=interval(a,a+6.6);c=(l+r)/2
  slab(l,r,-DEPTH+.28,-.28,0,H,groove)
  slab(l,r,-DEPTH-.03,.03,H-.25,H,(161,124,109))
  for s in (-1,1):
   relief(l,r,0,2.05,-.29,.01,brown,s);tiles(l,r,0,2.05,6,5,.067,granite,s)
   relief(l,r,2.07,2.5,-.29,-.14,seal,s)
   relief(l,r,2.52,18.21,-.3,0,groove,s)
   tiles(l,r,2.52,18.21,6,12,.066,granite,s,.041)
   for j in range(13):
    z=2.52+15.69*j/12
    relief(l,r,z-.105,z+.086,0,.137,tint(brown,1.16),s)
   for u in [l+.18,r-.18]:
    relief(u-.18,u+.18,0,H,-.31,.24,brown,s)
    tiles(u-.175,u+.175,0,H,1,16,.252,tint(granite,.9),s)
   relief(l,r,19.82,20.8,-.3,0,groove,s)
   tiles(l,r,19.82,20.8,6,1,.064,granite,s)
   for u in (l+.61,r-.61):
    relief(u-.26,u+.26,18.21,19.82,-.3,.035,granite,s)
   relief(l+.86,r-.86,18.23,19.74,-.285,-.1,brown,s)
   coin(c,19.02,s)
   if s==1:
    relief(c-1.96,c+1.96,3.47,7.39,.03,.145,groove)
    for i in range(6):
     for j in range(6):
      u0=c-1.92+i*.64;z0=3.51+j*.64
      relief(u0,u0+.63,z0,z0+.63,.14,.195,tint(granite,.93))
      relief(u0+.08,u0+.55,z0+.08,z0+.55,.19,.239,tint(granite,1.12))
      relief(u0+.18,u0+.45,z0+.18,z0+.45,.23,.314,granite)
   relief(l+.25,r-.25,2.48,2.59,-.01,.17,pale,s)
  slab(l,r,-DEPTH,.09,H,H+.078,(165,141,126))
 # Thin stepped flanks and grilles extending the entrance to the boundary
 for j in range(7):
  u=hand*(OUT+3.95*j);v=hand*(OUT+3.95*(j+.5));d=arc(OUT)-2.2
  B(u,d,0,.41,.61,5.23,granite)
  B(v,d,4.86,3.95,.52,.36,pale);B(v,d,0,3.95,.49,.61,brown)
  for z in [.74,2.65,3.94]:B(v,d,z,3.94,.098,.078,(57,79,66),2)
  for k in range(16):B(v+(k-7.5)*.226,d,.58,.041,.055,3.46,(51,79,65),2)
# Sign outlines in true geometry; no street photography textures.
class Flatten(BasePen):
 def __init__(self,gs):super().__init__(gs);self.loops=[]
 def _moveTo(self,p):self.loops.append([p])
 def _lineTo(self,p):self.loops[-1].append(p)
 def _qCurveToOne(self,a,b):
  p=self.loops[-1][-1]
  for j in range(1,5):
   t=j/4
   self._lineTo(tuple((1-t)**2*p[k]+2*t*(1-t)*a[k]+t*t*b[k] for k in (0,1)))
 def _closePath(self):pass
def letter(font,ch,u,z,size,d,depth,col,expand,bounds=None):
 gs=font.getGlyphSet();pen=Flatten(gs);gs[font.getBestCmap()[ord(ch)]].draw(pen)
 shape=sh.Polygon()
 for loop in pen.loops:
  if len(loop)>=3:shape=shape.symmetric_difference(sh.Polygon(loop).buffer(0))
 shape=shape.buffer(expand,quad_segs=2).simplify(1.95)
 x0,y0,x1,y1=shape.bounds;scale=size/font['head'].unitsPerEm
 sx,sz=(bounds[0]/(x1-x0),bounds[1]/(y1-y0)) if bounds else (scale,scale)
 def point(a,b,t):
  x=u+sx*(a-(x1+x0)/2)
  return at(x,arc(x)+d+t,z+sz*(b-(y0+y1)/2))
 for poly in sh.get_parts(shape):
  if poly.geom_type!='Polygon':continue
  for tri in sh.get_parts(sh.constrained_delaunay_triangles(poly)):
   tri=sh.orient_polygons(tri)
   build([point(a,b,depth) for a,b in list(tri.exterior.coords)[:-1]],[(0,1,2)],col,2)
  for line in [poly.exterior,*poly.interiors]:
   pts=list(line.coords)
   for a,b in zip(pts,pts[1:]):
    build([point(*a,0),point(*a,depth),point(*b,depth),point(*b,0)],[(0,1,2,3)],tint(col,.64),2)
f=TTFont('C:/Windows/Fonts/STXINGKA.TTF')
# Per-character extents and baseline shifts estimated in the straight-on view.
outlines=[(2.18,1.98,.10),(2.23,2.38,.05),(1.82,2.54,-.07),(.98,.30,-.28),
          (1.68,2.17,-.09),(2.29,2.84,-.12),(2.21,1.85,.04),(2.24,2.85,.11)]
for i,ch in enumerate('山东第一医科大学'):
 w,h,dz=outlines[i]
 letter(f,ch,(i-3.5)*3.58,18.46+dz,3.05,.002,.143,gold,3.5,(w,h))
# Right-side inscription, read vertically from outside looking west
u=18.56
relief(u-.58,u+.58,4.02,11.2,.02,.18,(116,94,64))
relief(u-.524,u+.524,4.08,11.14,.18,.205,(224,207,162))
kaiti=TTFont('C:/Windows/Fonts/simkai.ttf')
for j,ch in enumerate('山东省医学科学院'):
 letter(kaiti,ch,u,10.60-j*.855,.777,.206,.024,(47,39,31),8)

# Paved forecourt. Tile joints and painted marks are actual mesh details.
B(0,30,-.045,33.9,90,.085,(103,104,104))
for t in (-1,1):
 B(t*17.35,31,-.044,.54,92,.214,(181,177,160))
 B(t*29.05,39,-.042,22.87,76,.185,(164,123,103))
 for k in range(92):
  B(t*17.35,k-14.5,.17,.53,.022,.004,(100,94,86))
 for j in range(29):
  B(t*(18.01+j*.80),39,.144,.016,75.96,.004,(131,93,83))
 for j in range(95):
  B(t*29.05,1.4+j*.8,.144,22.86,.021,.005,(119,88,80))
 for u in (1.35,8.23,12.18):
  B(t*u,13,.048,.11,35,.012,tint(white,.82))
 for j in range(10):
  B(t*4.9,3.4+j*6.03,.048,.11,2.8,.013,tint(white,.83))
 B(t*6.6,6.8,.045,10.2,.24,.011,white)
 for i in range(9):B(t*(.92+1.83*i),41,.044,1.03,4.17,.009,tint(white,.82))
 # low clipped hedging in front of the outer wall sections
 for j in range(2):
  u=t*(30.6+j*6.6);d=arc(u)+1.76
  B(u,d,.13,6.02,2.19,.25,(159,143,126))
  B(u,d,.38,5.77,1.98,.09,(70,66,45))
  for b0 in range(15):
   for b1 in range(4):
    post(u+(b0-7)*.36+R(-.08,.08),d+(b1-1.5)*.4,.46,R(.24,.33),R(.4,.69),tint((70,100,47),R(.77,1.24)),n=7)
 # Retracted scissor barriers & lane separators
 for j in range(14):
  u=t*(12.88+j*.313)
  for d in [.13,.67]:
   B(u,d,.20,.047,.066,1.79,coal,2)
   if j:
    for z in (.42,1.09):
     beam((u,d,z),(u-t*.313,d,z+.71),.033,steel,2)
     beam((u,d,z+.71),(u-t*.313,d,z),.033,steel,2)
  B(u,.4,1.89,.058,.63,.056,steel,2)
  if j%2==0:post(u,.4,.07,.11,.18,coal)
 B(t*12.57,.41,.19,.53,.71,1.8,(69,78,82),2)
 B(t*12.57,.41,1.985,.58,.76,.11,al,2)
 for j in range(4):
  h=.48+.36*j
  B(t*12.57,.779,h,.37,.021,.122,(137,151,154),2)
 for j in range(6):
  u=t*(9.14+j*.559)
  B(u,1.65,.05,.49,.65,.16,coal)
  post(u,1.65,.21,.105,1.04,coal,2)
  for z in [.38,.69,.99]:post(u,1.65,z,.108,.155,yellow)
  post(u,1.65,1.25,.122,.06,steel,2)
 for d in (-4.4,1.5,7.1):
  B(t*1.20,d,.04,.29,.34,.12,coal)
  post(t*1.2,d,.16,.074,.88,traffic)
  for z in (.68,.9):post(t*1.2,d,z,.077,.091,white)
 # symmetrical streetlights down the avenue
 for j in range(5):
  u=t*9.84;d=-12.5-j*31
  post(u,d,0,.182,1.23,coal,2)
  post(u,d,1.19,.085,7.04,steel,2)
  # Paired red lamp pennants along the avenue.
  for level in (3.05,4.57):B(u,d,level,2.17,.065,.061,steel,2)
  for sign in (-1,1):
   B(u+sign*.55,d,3.1,.84,.042,1.46,(162,23,28))
   B(u+sign*.55,d+.025,3.26,.74,.014,.04,(219,156,76),2)
  for sign in (-1,1):
   for a in range(7):
    def lamp(f):return (u+sign*1.92*(1-cos(f)),d,8.1+1.22*sin(f))
    beam(lamp(a*pi/14),lamp((a+1)*pi/14),.102,steel,2)
   B(u+2.03*sign,d,9.24,.94,.33,.17,steel,2)
   B(u+2.03*sign,d,9.20,.83,.3,.043,cream)
# Gate-side fixtures, dark cabinets and upright barrier arms.
for sign in (-1,1):
 u=sign*20.91;d=arc(u)+1.9
 post(u,d,.15,.11,5.48,(212,215,207),2)
 B(u,d,5.43,1.81,.118,.081,steel,2)
 for off in (-.69,.69):
  B(u+off,d,5.51,.25,.40,.22,cream,2)
  B(u+off,d+.212,5.555,.19,.045,.136,coal,2)
  B(u+off,d,5.732,.285,.51,.043,al,2)
 u=sign*6.52
 B(u,-1.58,.07,.50,.49,1.21,coal,2)
 B(u,-1.58,1.29,.538,.514,.07,steel,2)
 B(u,-1.323,.73,.37,.013,.23,(60,70,65),1)
 for i in range(10):
  B(u-sign*(.24+.048*i),-1.61,1.15+i*.45,.112,.087,.456,white if i%2==0 else traffic,2)
# Red-and-white separators leaving both traffic lanes open.
for j in range(5):
 u=-10.36+j*.56;d=1.9+1.12*j
 B(u,d,.058,.38,.39,.085,coal)
 for k in range(5):post(u,d,.144+k*.155,.105,.155,traffic if k%2==0 else white)
 if j:
  for k in range(5):
   for z in (.44,.82):
    beam((u-k*.112,d-k*.224,z),(u-(k+1)*.112,d-(k+1)*.224,z),.078,white if k%2==0 else traffic)
# centre island and glazed booth
B(0,-.3,.047,2.25,10.83,.22,(173,171,157))
for t in (-1,1):
 post(0,-.3+t*5.41,.05,1.125,.217,(177,174,160),n=28)
 B(t*1.135,-.3,.09,.06,10.79,.147,white)
for j in range(5):
 B((j-2)*.4,5.47,.27,.406,.354,.42,coal if j%2 else yellow)
B(0,-.45,.27,1.98,3.39,1.06,steel,2)
B(0,-.45,1.33,1.94,3.33,1.72,glass,1)
for t in (-1,1):
 for j in range(6):
  B(t*.99,-2.11+.666*j,1.31,.075,.085,1.76,al,2)
 for a in (1.24,-2.14):
  for k in (-.94,-.45,0,.45,.94):B(k,a,1.32,.061,.082,1.72,al,2)
 for z in (.29,1.27,2.72,3.09):
  B(0,-.45,z,2.055,3.49,.071,al,2)
B(0,-.45,3.05,2.44,3.95,.2,al,2)
B(0,-.45,3.25,2.66,4.03,.79,(49,47,49),2)
B(0,-.45,4.04,2.73,4.11,.076,steel,2)
B(0,1.32,.33,1.85,.14,.895,steel,2)
B(0,1.4,.38,1.77,.03,.79,(51,107,136),2)
for j in range(4):B(0,1.428,.50+j*.164,1.47 if j!=3 else .92,.02,.023,(188,204,196),2)
# Small covered pedestrian lane beside the northern return
for d in (-8.5,-6.0,-3.5,-1.0,.93):
 for u in (8.27,12.12):post(u,d,.04,.072,2.95,(29,80,69),2)
 for j in range(8):
  def arch(j):return (8.27+j*.48125,d,2.95+.52*sin(j*pi/8))
  beam(arch(j),arch(j+1),.073,(34,81,65),2)
for j in range(8):
 u=8.27+j*.48125;h=2.95+.52*sin(j*pi/8);k=2.95+.52*sin((j+1)*pi/8)
 build([at(u,-8.8,h),at(u,1.13,h),at(u+.48125,1.13,k),at(u+.48125,-8.8,k)],[(0,1,2,3)],(38,102,87),1)
for u in [9.24,10.48,11.72]:
 B(u,-1.64,.06,.29,1.47,1.06,steel,2)
 B(u,-1.64,1.12,.293,1.48,.09,(35,51,53),2)
# Continuous paving as it meets the curved backs of the stone wings.
for sign in (-1,1):
 B(24.6*sign,-2,-.039,14.72,9.7,.152,(158,120,104))
# Thin steel reveals inside the opening and kerb ends
for s in (-1,1):
 for j in range(4):
  u=s*(18.0+.37*j)
  for z in (2.05,2.23,2.41):
   B(u,arc(u)+.039,z,.33,.032,.052,cream)
 B(s*17.37,arc(OPEN)-3.43,5.86,.16,6.6,.15,pale)
 for j in range(3):
  B(s*.63,1.266,.45+.24*j,.57,.03,.032,(113,123,124),2)
 B(s*1.015,-.2,1.88,.06,.18,.31,coal)
 for j in range(4):
  B(s*.99,-1.6+.7*j,.4,.03,.025,.77,(118,120,119),2)
# Preserve previous geometry and all external references apart from the old gate.
with (base/'blender/blocks.bin').open('rb') as f:
 n,m,k=map(int,np.fromfile(f,'<u4',3))
 v=np.fromfile(f,'<f4',n*3).reshape(-1,3)
 tri=np.fromfile(f,'<u4',m*3).reshape(-1,3)
 color=np.fromfile(f,'u1',m*4).reshape(-1,4)
 trees=np.fromfile(f,'<f4',6*k).reshape(-1,6)
a,b,c,endF=136763,137011,92576,92898
assert ((tri>=a)&(tri<b)).all(1).sum()==endF-c
assert (tri[c:endF]>=a).all() and (tri[c:endF]<b).all()
assert not ((tri<a).any(1)&(tri>=a).any(1)&(tri<b).all(1)).any()
for i,row in enumerate(trees):
 x,y,r,h,kind,rot=row
 # The avenue's first crowns sit below the lintel in the east elevation.
 if 1460<x<1649 and abs(y-Y)<38:
  blend=min(1.,(x-1460)/117.)
  row[3]=h*(1-blend)+min(h*.78,9.1+(abs(y-Y)-12)*.14+((x*.5)%1)*1.46)*blend
  row[2]=r*(1-.085*blend)
 if abs(x-1647)<.3 and abs(abs(y-Y)-14)<.3:
  row[:2]=[1635,567 if y<Y else 591]
 if x>1640 and x<1670 and abs(y-Y)>25 and abs(y-Y)<48:
  row[:2]=[1639,528 if y<Y else 630]
# Detail the two generic street vehicles standing immediately behind the checkpoint.
for start,paint in ((916,(65,84,103)),(1436,(195,196,191))):
 car=v[start:start+40]
 assert np.ptp(car,axis=0)[0]<4.6 and car[:,0].min()>1637
 x,y=car[:8,:2].mean(axis=0)
 u=Y-y;d=x-X
 car[4:8,2]=.93;car[8:12,2]=.93;car[12:16,2]=1.43
 car[12:16,0]=x+(car[12:16,0]-x)*.65
 car[12:16,1]=y+(car[12:16,1]-y)*.92
 car[16:20,2]=1.43;car[20:24,2]=1.51
 color[(tri[:,0]>=start)&(tri[:,0]<start+8),:3]=paint
 color[(tri[:,0]>=start+16)&(tri[:,0]<start+24),:3]=paint
 B(u,d+2.22,.35,1.78,.047,.26,coal)
 B(u,d+2.27,.55,.55,.032,.157,(50,82,126))
 B(u,d+2.23,.69,.77,.047,.194,coal)
 for sign in (-1,1):
  B(u+sign*.64,d+2.23,.74,.405,.058,.122,cream,2)
  B(u+sign*.64,d-2.23,.74,.405,.058,.129,(159,32,25),2)
  B(u+sign*.945,d+.71,.97,.23,.124,.1,paint)
  B(u+sign*.876,d,1.03,.05,.106,.41,coal)
  for off in (-1.35,1.35):
   B(u+sign*.908,d+off,.16,.124,.62,.39,coal)
# Place the new gate in its own editable group; all legacy indices re-based.
oldV=np.delete(v,np.s_[a:b],axis=0)
oldF=np.delete(tri,np.s_[c:endF],axis=0)
assert not np.any((oldF>=a)&(oldF<b))
oldF[oldF>=b]-=b-a
oldC=np.delete(color,np.s_[c:endF],axis=0)
V=np.vstack((oldV,vs)).astype('<f4')
F=np.vstack((oldF,np.array(fs)+len(oldV))).astype('<u4')
C=np.vstack((oldC,np.column_stack((cs,ms)))).astype('u1')
groups=json.loads((base/'blender/groups.json').read_text('utf8'))
for row in groups:
 for j in [1,2,3,4]:
  if row[j]>=(b if j<=2 else endF):row[j]-=b-a if j<=2 else endF-c
groups.append(['East Gate · Changcheng Road',len(oldV),len(V),len(oldF),len(F)])
for name,i,j,l,q in groups:
 assert F[l:q].min()>=i and F[l:q].max()<j
assert np.isfinite(V).all() and np.isfinite(trees).all()
out=D/'blender'
(out/'groups.json').write_text(json.dumps(groups,ensure_ascii=False,indent=2),'utf8')
with (out/'blocks.bin').open('wb') as f:
 for part in (np.array([len(V),len(F),k],'<u4'),V,F,C,trees):part.tofile(f)
(D/'model.gz').write_bytes(gzip.compress((out/'blocks.bin').read_bytes(),compresslevel=6,mtime=0))
print('East gate',len(vs),len(fs),'Total',len(F),'triangles')

