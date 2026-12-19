"""Changcheng Road, Radiology. Metre-scale visual reconstruction, not a survey.
Origin: round lobby. x east, y south; angle zero faces SE toward the entrance.
"""
from pathlib import Path
import numpy as np,sys,json,gzip
from math import radians,sqrt
D=Path(__file__).resolve().parent
base=D.parents[1]/'north-v6'
sys.path.insert(0,str(base))
from meshlib import *
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
import shapely as sh
rand.seed(619)
R=rand.uniform
X,Y=1604,495
S=2**-.5
iv=(224,219,202); cream=(231,228,213); edging=(213,211,198);wall=(211,208,192)
shade=(159,159,151); stone=(186,178,162); plinth=(160,150,136)
tile=(205,202,185); roof=(179,177,166); ash=(124,124,116)
blue=(18,150,177);dark=(32,63,69);green=(33,100,90); canopy=(183,214,212)
steel=(164,174,176); charcoal=(61,68,67);bronze=(161,101,70);gold=(187,139,45)
glass=(61,92,111);chalk=(233,230,219);concrete=(173,169,158)
def B(x,y,z,w,d,h,c,m=0,a=0):box(X+x,Y+y,z,w,d,h,c,a,m)
def C(x,y,z,r,h,c,m=0,n=20):cyl(X+x,Y+y,z,r,h,c,n,m)
def rod3(a,b,r,c=steel,m=2):rod((X+a[0],Y+a[1],a[2]),(X+b[0],Y+b[1],b[2]),r,c,m)
def sheet(points,c,m=0):
 build([(X+x,Y+y,z) for x,y,z in points],[(0,1,2,3)],c,m)
def poly(pts,z,h,c,m=0):extrusion([(X+x,Y+y) for x,y in pts],z,h,c,m,True)
def point(a,r,z):
 t=radians(45-a);return r*cos(t),r*sin(t),z
def local(u,d,z):return ((u+d)*S,(d-u)*S,z)
def line(a,r,h,a2,r2,h2,w,c=steel):rod3(point(a,r,h),point(a2,r2,h2),w,c)
def ann(a,b,r1,r2,z,h,c,m=0):
 poly([point(v,r,0)[:2] for v,r in [(a,r1),(a,r2),(b,r2),(b,r1)]],z,h,c,m)
def arcplate(a,b,r1,r2,z,h,c,m=0,n=44):
 for j in range(n):ann(a+(b-a)*j/n,a+(b-a)*(j+1)/n,r1,r2,z,h,c,m)
def fbox(u,d,z,w,t,h,c,m=0):B(*local(u,d,z),w,t,h,c,m,-pi/4)
def pillar(a,r,z,radius,h,c,m=0):C(*point(a,r,z),radius,h,c,m)
# Four levels; two wings with distinct bay counts and window proportions.
def wing(east):
 # Right (east-facing) wing runs north, left (south-facing) wing runs west.
 L,back,front,count=(41.7,-10.8,6.55,5) if east else (54,-11.6,6.45,10)
 def A(s,d,z,w,t,h,c,m=0):
  if east:B(d,-s,z,t,w,h,c,m)
  else:B(-s,d,z,w,t,h,c,m)
 def frame(s,d,z,w,h,reverse=False,tall=False):
  k=-1 if reverse else 1
  A(s,d,z-.08,w+.19,.14,h+.16,shade)
  A(s,d+.083*k,z,w,.105,h,tint(green if tall else glass,R(.81,1.18)),1)
  for j in range(4 if tall else 3):
   A(s-w*.5+j*w/(3 if tall else 2),d+k*.157,z,.064,.058,h,cream if tall else steel,2)
  for j in ([0,.16,.33,.5,.67,.84,1] if tall else [0,.72,1]):
   A(s,d+k*.164,z+h*j-.025,w+.07,.049,.063,cream if tall else steel,2)
  A(s,d+k*.12,z-.132,w+.29,.28,.12,edging)
 mid=(L+2.5)/2;length=L-2.5;depth=front-back;d=(front+back)/2
 A(mid,d,0,length,depth,18.34,wall)
 A(mid,front+.04,.04,length,.15,1.39,plinth)
 A(mid,front+.094,1.41,length,.22,.147,edging)
 start=8.45 if east else 10.5
 pitch=(L-start-.84)/count
 for j in range(count):
  u=start+(j+.5)*pitch
  # Lower double-height glass bays on the northern leg; recessed loggia to the west.
  if east:
   frame(u,front,1.63,pitch-1.07,7.19,tall=True)
   A(u,front+.141,.67,1.1,.085,.41,ash,2)
   for slot in range(4):A(u,front+.20,.72+slot*.09,1.01,.043,.024,steel,2)
  else:
   frame(u,front,1.99,2.56,2.35)
   frame(u,front,5.89,2.56,2.48)
   A(u,front+.71,5.22,pitch,1.52,.26,cream)
   A(u,front+.7,9.2,pitch,1.48,.33,cream)
   for z in (5.73,6.08,6.48):A(u,front+1.38,z,pitch,.048,.047,steel,2)
   for k in [-.33,0,.33]:A(u+k*pitch,front+1.38,5.48,.04,.042,1.05,steel,2)
  for row in range(2):
   z=10.02+4.13*row
   if east:
    for sign in [-1,1]:frame(u+sign*pitch*.22,front,z,1.57,2.75 if row==0 else 2.32)
   else:frame(u,front,z,pitch-1.31,2.49)
  if (j in (1,3,4) and east) or (not east and j in (3,7)):
   A(u+.59,front+.47,9.28,1.04,.52,.74,(194,191,178),2)
   for k in range(6):A(u+.52,front+.748,9.37+.092*k,.71,.055,.046,ash,2)
  A(u,front+.04,16.67,pitch,.2,1.52,tint(iv,R(.953,1.035)))
 for j in range(count+1):
  u=start+j*pitch
  A(u,front+.28,1.35,.75 if east else .55,.59 if east else 1.53,8.13,iv)
  if east or j%2==0:
   A(u,front+.58,13.6,.68,1.39,4.77,cream)
  if east:A(u,front+.08,9.4,.66,.23,4.29,iv)
 for u in (L-.38,start-.22):A(u,front+.14,0,.86,.39,18.28,iv)
 for z in (1.43,5.29,9.32,13.61,16.68):
  if z!=5.29 or not east:A((start+L)/2,front+.12,z,L-start,.12,.09,edging)
 # Less documented return and back walls.
 nw=7 if east else 10
 for j in range(nw):
  u=12+(j+.5)*(L-12)/nw
  for k in range(4):frame(u,back,2.1+k*4.04,2.52,2.19,True)
 for k in range(4):
  for u in [-6.4,-1.8,2.8]:
   A(L+.042,u,2.17+4.05*k,.14,2.2,2.22,glass,1)
   A(L+.13,u,2.17+4.05*k,.068,.061,2.2,steel,2)
   A(L+.14,u,3.74+4.05*k,.08,2.25,.061,steel,2)
 # Slender deep eaves, inset roof and raised coping.
 A(mid,d,18.28,length+1.63,depth+2.72,.265,cream)
 A(mid,d,18.545,length+.04,depth+.26,.12,roof)
 for off in (front,back):
  A(mid,off,18.56,length,.22,.52,iv)
  A(mid,off,19.08,length,.32,.076,cream)
 A(L,d,18.57,.23,depth,.55,iv)
 for j in range(1,int(length/3.2)):
  A(2.6+j*3.2,d,18.665,.025,depth,.021,shade)
 for j in range(1,int(depth/3.2)):
  A(mid,back+j*3.2,18.666,length,.022,.019,shade)
wing(False);wing(True)
# Slender stair tower with vertical slit and open roof trellis, west of the drum.
B(-11.6,4.12,0,5.8,6.33,19.64,cream)
B(-10.36,7.32,1.88,1.35,.17,16.91,glass,1)
for j in range(8):
 B(-10.36,7.43,2.27+j*2.04,1.48,.18,.31,iv)
 B(-12.6,7.37,2.48+j*1.8,1.17,.2,.57,dark,1)
 B(-12.6,7.47,2.48+j*1.8,.058,.09,.57,steel,2)
for x in (-14.06,-9.17):
 for y in (1.44,7.07):B(x,y,18.51,.45,.46,3.42,cream)
 B(x,4.16,21.55,.46,6.42,.48,cream)
for j in range(8):B(-11.61,.92+j*.93,21.66,5.86,.214,.31,iv)
B(-11.6,7.21,21.4,5.57,.44,.55,chalk)
# Service penthouses and plant, not generic solar panels.
for x,y,w,d,h in [(-29.4,-3.2,7.8,8.6,3.12),(-43.5,1.74,4.4,4.61,1.43),(-4.6,-37.5,8.,6.6,2.29)]:
 B(x,y,18.64,w,d,h,wall);B(x,y,18.62+h,w+.43,d+.48,.22,edging)
 for i in range(8):B(x,y+d/2+.04,19+.084*i,w*.64,.11,.049,ash,2)
for j in range(4):
 B(-51.95,5-j*2.95,18.65,2.11,1.72,1.19,steel,2)
 C(-51.95,5-j*2.95,19.84,.61,.074,charcoal,2)
 for k in range(4):
  B(-51.95,5-j*2.95,19.92,1.24,.047,.049,steel,2,k*pi/4)
# Lower northern utility block.
B(-.9,-57.82,.01,21.3,10.8,5.68,wall)
B(-.9,-57.82,5.68,21.7,11.22,.27,cream)
B(-.9,-57.82,5.95,20.97,10.49,.04,roof)
B(6.38,-51.78,0,6.65,3.75,4.16,edging)
for i in range(6):B(-9.7+i*2.42,-52.37,1.35,1.81,.17,2.26,glass,1)

# Round lobby. Continuous lightweight glazing bands separated by real stone panels.
C(0,0,.08,8.32,18.34,dark,n=80)
for z,r,h,c in [(0,8.85,1.53,plinth),(1.53,8.47,.22,cream),(5.26,8.95,.32,ash),
                (5.59,8.76,2.04,iv),(8.68,8.76,3.08,iv),(12.84,8.76,1.70,iv),
                (14.56,8.58,.18,shade),(17.39,8.73,1.46,iv),(18.86,9.42,.23,cream),
                (19.09,8.93,.14,edging),(19.23,8.64,.06,roof)]:
 C(0,0,z,r,h,c,n=96)
for z in (5.65,7.59,8.66,11.74,12.84,14.52,17.36,18.88):
 C(0,0,z,8.98,.092,edging,2,n=96)
for low,high in [(5.7,7.57),(8.77,11.74),(12.91,14.49),(17.51,18.83)]:
 for i in range(28):
  a=-84+6*i
  ann(a+.045,a+5.955,8.67,8.884,low,high-low,tint(cream,R(.966,1.012)))
 for z in [low+1.33,low+2.69]:
  if high-z>.18:arcplate(-84,84,8.87,8.898,z,.018,tile)
# Angled reflections and narrow metal divisions in curved ribbon windows.
for z0,z1,r,c in [(1.72,5.33,8.45,(42,72,81)),(7.66,8.66,8.78,(22,128,143)),(11.84,12.84,8.78,(31,132,154)),(14.66,17.36,8.42,blue)]:
 for j in range(-14,14):
  a=j*6
  ann(a,a+6,r-.08,r,z0,z1-z0,tint(c,R(.89,1.11)),1)
  line(a,r+.007,z0,a,r+.007,z1,.035 if z0>5 else .058,steel if z0>=14 else dark)
 for z in ([15.52,16.38] if z0>14 else [4.7] if z0<2 else []):
  arcplate(-84,84,r-.036,r+.035,z,.055,steel,2)
for a in (-72,-36,0,36,72):
 pillar(a,8.55,14.64,.302,2.78,cream)
for a in (-49,-22,0,22,49):
 pillar(a,8.66,1.49,.412,3.97,bronze)
 for z in (1.49,1.76,3.21,4.69,5.23):pillar(a,8.66,z,.422,.044,(128,84,61),2)
for j in range(64):
 a=j*360/64
 pillar(a,8.43,19.27,.03,.93,steel,2)
 for z in (19.54,19.88,20.21):line(a,8.43,z,a+360/64,8.43,z,.04)
# Double doors, kick plates, pull handles and transom.
for sign in (-1,1):
 for i in range(4):
  a=sign*(2.77+i*4.14);b=a+sign*4.14
  ann(a,b,8.408,8.52,1.55,2.64,(39,67,79),1)
  line(a,8.57,1.57,a,8.57,4.27,.078,charcoal)
  for z,w,col in [(1.59,.135,steel),(2.58,.086,(150,186,91)),(4.20,.112,charcoal)]:
   line(a,8.58,z,b,8.58,z,w,col)
  v=a+sign*(3.46 if i%2==0 else .67)
  line(v,8.63,2.06,v,8.63,2.91,.037)
 for a in (2.42,19.74):line(sign*a,8.53,1.55,sign*a,8.53,4.84,.09,charcoal)
 ann(sign*2.72,sign*19.48,8.45,8.54,4.32,.47,(182,142,70),2)
# Door frames and small information plaques, without fictitious slogans.
for sign in (-1,1):
 for j in range(3):
  a=sign*(2.88+j*5.49)
  ann(min(a,a+sign*5.48),max(a,a+sign*5.48),8.54,8.575,4.31,.38,(194,149,69),2)
 for h in (2.85,3.43):
  a=sign*22
  ann(a-2.22,a+2.22,9.035,9.14,h,.344,(215,208,188),2)
  for j in range(3):ann(a-1.51,a+1.51,9.139,9.15,h+.07+.085*j,.026,(107,107,100))
# Glass fan canopy, radial framing, paired tie rods and outer drip edge.
for j in range(36):
 a=-83+j*166/36;b=a+166/36
 r=12.31
 for t in (8.79,10.47,12.2):
  line(a,t,5.39,b,t,5.39,.109,steel)
 ann(a,b,8.63,r,5.404,.062,canopy,1)
 line(a,8.49,5.31,a,12.26,5.31,.153 if j%2==0 else .07)
 if j%2==0:
  line(a,8.94,8.83,a,12.08,5.486,.043)
  pillar(a,12.05,5.42,.099,.13,steel,2)
  pillar(a,10.7,5.23,.127,.063,chalk,2)
# Use local Chinese outline geometry for the four upright brass characters.
class Pen(BasePen):
 def __init__(self,gs):super().__init__(gs);self.loops=[]
 def _moveTo(self,p):self.loops.append([p])
 def _lineTo(self,p):self.loops[-1].append(p)
 def _qCurveToOne(self,a,b):
  p=self.loops[-1][-1]
  for j in range(1,5):
   t=j/4
   self._lineTo(tuple((1-t)**2*p[k]+2*t*(1-t)*a[k]+t*t*b[k] for k in (0,1)))
 def _closePath(self):pass
font=TTFont('C:/Windows/Fonts/simkai.ttf')
for i,ch in enumerate('放射学院'):
 gs=font.getGlyphSet();pen=Pen(gs);gs[font.getBestCmap()[ord(ch)]].draw(pen)
 shape=sh.Polygon()
 for loop in pen.loops:
  if len(loop)>=3:shape=shape.symmetric_difference(sh.Polygon(loop).buffer(0))
 shape=shape.buffer(5,quad_segs=2).simplify(2.2)
 x0,y0,x1,y1=shape.bounds
 def P(x,y,t):
  a=((i-1.5)*2.893+1.57*(x-(x0+x1)/2)/(x1-x0))*180/(pi*9.)
  xx,yy,z=point(a,8.89+t,9.94+1.34*(y-(y0+y1)/2)/(y1-y0))
  return X+xx,Y+yy,z
 for geom in sh.get_parts(shape):
  if geom.geom_type!='Polygon':continue
  for tri in sh.get_parts(sh.constrained_delaunay_triangles(geom)):
   build([P(x,y,.118) for x,y in list(sh.orient_polygons(tri).exterior.coords)[:-1]],[(0,1,2)],gold,2)
  for edge in [geom.exterior,*geom.interiors]:
   points=list(edge.coords)
   for u,v in zip(points,points[1:]):
    build([P(*u,0),P(*u,.118),P(*v,.118),P(*v,0)],[(0,1,2,3)],(108,79,27),2)

# Plaza, direct stairs, two curved walks and separate access from Oriental Avenue.
B(5.,22.,-.045,65.8,42.2,.111,(182,177,167))
B(22.26,-17.2,-.045,31.5,36.8,.117,(180,176,167))
B(-43.6,12.1,-.041,34.0,11.4,.11,(176,171,161))
B(-30,26.,-.032,6.1,22.2,.105,(162,160,149))
B(-40,26.99,.005,20.05,18.9,.070,(116,135,75))
B(-54.37,26.99,.005,9,18.9,.070,(116,130,72))
B(-29.73,39.9,-.019,61.72,6.48,.089,(168,166,158))
B(-64.74,6.8,-.044,8.58,133.66,.13,(155,153,144))
B(-58,11.46,-.034,5.4,10.05,.115,concrete)
B(11,-42.55,-.03,12.,15.,.094,concrete)
for k in range(8):
 B(28.5,-34.4+2.88*k,.078,5.22,.09,.013,edging)
for k in range(16):
 B(-25.+k*4.,24.9,.079,.029,36.1,.006,(141,139,128))
for k in range(9):
 B(4.98,9.+k*4.,.079,65.54,.029,.006,(142,138,129))
for x,y,w,d in [(-27.8,25.65,.3,21.4),(-44.14,36.59,31.88,.34),(-14.35,43.26,91.8,.29),(-69.08,10.64,.25,117.2),(-60.34,-20.4,.24,52.5),(-60.34,27.5,.24,16.3),(38,-4.9,.29,57.1)]:
 B(x,y,.034,w,d,.203,stone)
# Round planting bed kept to the east, leaving the central sight line clear.
C(27.95,17.85,.068,5.62,.21,edging,n=48)
C(27.95,17.85,.276,5.33,.052,(108,127,66),n=48)
fbox(0,8.07,.069,15.25,5.43,1.389,stone)
fbox(0,8.07,1.45,15.35,5.5,.077,cream)
for j in range(9):
 d=10.975+j*.355;top=1.525-.161*(j+1)
 fbox(0,d,.052,12.94,.362,top-.052,concrete)
 fbox(0,d+.138,top-.043,12.96,.086,.05,cream)
 fbox(0,d+.185,top-.082,12.94,.023,.044,ash)
 for i in range(-4,5):fbox(i*1.47,d,top,.019,.34,.006,ash)
for sign in (-1,1):
 for j in range(9):
  fbox(sign*6.55,10.97+j*.355,.07,.345,.365,1.63-.158*j,edging)
 # Tangential landing joins an arc on each side of the entrance.
 def ramp(t,e):
  u=6.75+5*t+8.65*t*t
  d=9.22+10.94*t-4.64*t*t
  du=5+17.3*t;dd=10.94-9.28*t
  n=hypot(du,dd)
  return local(sign*(u-e*dd/n),d+e*du/n,1.518-1.431*t)
 for j in range(28):
  t=j/28;b=(j+1)/28
  a1,a2,b1,b2=ramp(t,-1.77),ramp(t,1.77),ramp(b,-1.77),ramp(b,1.77)
  sheet([a1,a2,b2,b1],edging)
  for e in (-1.77,1.77):
   p,q=ramp(t,e),ramp(b,e)
   sheet([p,q,(*q[:2],.065),(*p[:2],.065)],stone)
   for z,w in [(.035,.153),(.43,.03),(.73,.031),(.99,.055)]:
    rod3((*p[:2],p[2]+z),(*q[:2],q[2]+z),w)
   if not j%2:rod3(p,(*p[:2],p[2]+1),.056)
  if j%3==1:rod3(a1,a2,.019,shade,0)
 for j in range(3):
  p=local(sign*6.5,10.85+1.55*j,1.59-.68*j)
  rod3(p,(*p[:2],p[2]+.88),.065)
 rod3(local(sign*6.5,10.85,2.47),local(sign*6.5,13.95,1.11),.066)
 # Fill between the side landing, door and first ramp segment.
 pts=[local(sign*5.41,6.5,0),local(sign*7.92,6.5,0),ramp(0,-1.77),ramp(0,1.77)]
 poly([p[:2] for p in pts],.071,1.439,edging)
# Tree-lined bicycle parking strip, simple low racks on the west.
for i in range(12):
 x=-49.5+i*1.66;y=12.18+R(-.58,.58)
 for k in (-.63,.63):
  for j in range(12):
   a,b=pi*j/6,pi*(j+1)/6
   rod3((x,y+k+.305*cos(a),.39+.305*sin(a)),(x,y+k+.305*cos(b),.39+.305*sin(b)),.049,charcoal)
 for a,b in [((0,.38),(-.63,.39)),((0,.38),(.63,.39)),((-.63,.39),(-.23,.91)),((.63,.39),(.52,1.21)),((-.23,.91),(.54,.92)),((-.23,.91),(0,.38)),((0,.38),(.54,.92))]:
  rod3((x,y+a[0],a[1]),(x,y+b[0],b[1]),.054,(48,99,116) if i%2 else (136,67,43))
 B(x,y-.24,.93,.17,.31,.068,charcoal);B(x,y+.52,1.187,.55,.05,.038,charcoal)
# Cars in marked bays, never on the entrance sightline.
for j,paint in [(0,(211,208,204)),(1,(55,68,77)),(3,(137,148,148)),(5,(222,221,216))]:
 x,y=28.5,-33.0+j*2.88
 B(x,y,.28,4.47,1.83,.57,paint,2)
 B(x-.15,y,.85,2.93,1.74,.164,paint,2)
 B(x-.19,y,1.01,2.47,1.68,.46,(41,58,64),1)
 B(x-.19,y,1.47,2.41,1.67,.09,paint,2)
 for a in (-1.38,1.38):
  for q in (-.908,.908):
   B(x+a,y+q,.078,.58,.167,.54,charcoal)
   B(x,y+q*.94,.91,.099,.104,.58,paint)
   B(x+2.24,y+q*.66,.55,.034,.42,.154,(150,45,29),2)

# A permanent landscape bed instead of the temporary reunion display.
flowers=[(196,45,53),(239,185,51),(211,107,127),(240,219,197),(160,48,77),(80,88,158)]
for j in range(118):
 t=j*2*pi/118
 color=flowers[int(j/10)%len(flowers)]
 x,y=27.95+5.06*cos(t),17.85+5.06*sin(t)
 C(x,y,.32,.217,.19,tint((71,94,43),R(.77,1.12)),n=6)
 for k in range(4):
  C(x+R(-.116,.116),y+R(-.106,.106),.49,R(.063,.105),R(.067,.16),tint(color,R(.88,1.12)),n=6)
for j in range(21):
 t=j*.218+.49
 x,y=27.95+3.68*cos(t),17.85+3.68*sin(t)
 C(x,y,.329,.317,.186,(49,81,39),n=8)
 for k in range(6):
  C(x+R(-.23,.23),y+R(-.23,.23),.475,R(.094,.157),R(.161,.31),tint(flowers[0],R(.78,1.17)),n=6)
# Weathered landscaping stone with irregular outline.
for x,y,height,width in [(26.4,19.91,1.315,.912),(25.44,19.55,.669,.58),(24.56,19.42,.42,.49)]:
 layers=[]
 for q,scale in [(0,1),(.3,1.05),(.92,.81),(1.,.61)]:
  layers.append([(x+width*(.21*q+cos(i*pi/6)*scale*R(.86,1.13)),y+width*sin(i*pi/6)*scale*.61,.33+height*(q+R(-.035,.035))) for i in range(12)])
 for u,v in zip(layers,layers[1:]):
  for i in range(12):
   sheet([u[i-1],v[i-1],v[i],u[i]],tint((164,134,109),R(.88,1.1)))
 build([(X+a,Y+b,z) for a,b,z in layers[-1]],[tuple(reversed(range(12)))],(175,152,131))
# Thin planted ribbons in front of both curved ramps.
for sign in (-1,1):
 for j in range(37):
  t=.15+.77*j/36
  a,b,z=ramp(t,2.39)
  C(a,b,.075,.32,.315,tint((74,105,53),R(.8,1.17)),n=7)
  C(a,b,.39,.23,.055,tint((195,159,64),R(.86,1.21)),n=7)
  if j>0:rod3(prev,(a,b,.145),.21,stone,0)
  prev=(a,b,.145)
# Front tree grates, east border shrubs, pedestrian paving and markings.
for j in range(6):
 x=-51+5.86*j
 B(x,10.55,.075,2.68,2.68,.146,edging)
 B(x,10.55,.22,2.36,2.36,.05,(89,84,59))
for j in range(32):
 x=38.35+R(-.25,.25);y=-36+j*1.97
 C(x,y,.02,R(.7,1.19),R(.75,1.29),tint((67,102,47),R(.76,1.13)),n=8)
for j in range(9):B(28.5,-34.4+2.88*j,.084,5.5,.089,.013,cream)
for j in range(13):
 B(-24.+j*3.27,42.43,.077,2.11,.19,.026,ash)
for j in range(7):
 B(21.4+2.36*j,-35.95,.03,.172,.22,1.04,steel,2)
 B(21.4+2.36*j,-35.95,.794,.176,.223,.141,((214,161,70)),2)
# East side sports fixtures and AC condensers sit outside the glass recesses.
for y in (-29,-9):
 B(35.67,y,.064,.86,1.44,.41,(36,90,87),2)
 B(35.67,y,.42,.18,.18,3.72,(38,93,87),2)
 rod3((35.64,y,2.43),(34.35,y,3.45),.13,(45,93,77))
 B(34.34,y,2.98,.09,1.82,1.12,(184,198,191),1)
 for z in [3.,4.1]:B(34.274,y,z,.08,1.85,.048,cream,2)
 for sgn in (-1,1):B(34.274,y+sgn*.904,3.,.088,.058,1.1,cream,2)
 for j in range(12):
  a=j*pi/6;b=a+pi/6
  rod3((33.95+.232*cos(a),y+.232*sin(a),3.12),(33.95+.232*cos(b),y+.232*sin(b),3.12),.021,bronze)
# Recessed dark joints on paneled wings, deep inner reveals and small roof conduits.
for j in range(3):
 for x in [-38,-24,-18]:B(x,-8.28+j*.28,18.735,12.18,.072,.074,steel,2)
for j in range(3):
 B(-8.4+j*.39,-17.43,18.73,.085,27.9,.072,steel,2)
B(-4.3,-4.29,18.713,13.75,13.82,.115,(188,184,173))
for j in range(40):
 t=j*2*pi/40
 B(7.97*cos(t),7.97*sin(t),19.293,.17,.133,.083,ash,2,t)

# Remove the old two boxes only, without recomputing the other landmark meshes.
source=D.parent/'gate'
with (source/'blender/blocks.bin').open('rb') as f:
 n,m,k=map(int,np.fromfile(f,'<u4',3))
 v=np.fromfile(f,'<f4',n*3).reshape(-1,3)
 tris=np.fromfile(f,'<u4',m*3).reshape(-1,3)
 colors=np.fromfile(f,'u1',m*4).reshape(-1,4)
 trees=np.fromfile(f,'<f4',k*6).reshape(-1,6)
a,b,c,l=134551,136763,91018,92576
assert (tris[c:l]>=a).all() and (tris[c:l]<b).all()
assert np.allclose(v[a:b].min(0)[:2],[1556.55,472.55],atol=.1)
v=np.delete(v,np.s_[a:b],axis=0);tris=np.delete(tris,np.s_[c:l],axis=0)
assert not np.any((tris>=a)&(tris<b))
tris[tris>=b]-=b-a
colors=np.delete(colors,np.s_[c:l],axis=0)
groups=json.loads((source/'blender/groups.json').read_text('utf8'))
for g in groups:
 for j in (1,2,3,4):
  if g[j]>=(b if j<3 else l):g[j]-=(b-a if j<3 else l-c)
groups.append(['Radiology · Changcheng Road',len(v),len(v)+len(vs),len(tris),len(tris)+len(fs)])
V=np.vstack((v,vs)).astype('<f4')
F=np.vstack((tris,np.array(fs)+len(v))).astype('<u4')
M=np.vstack((colors,np.column_stack((cs,ms)))).astype('u1')
# Remove encroaching trees only. Preserve the forest and replace the avenues.
forest=[]
for row in trees:
 x,y,r,h,kind,rot=row
 u,d=x-X,y-Y
 if (-58<u<42 and -15<d<46 or -16<u<41 and -46<d<=-15 or -15<u<14 and -68<d<-46 or
     -71<u<-58 and -52<d<71 or -58<u<-14 and 45<d<63):continue
 forest.append(row)
for j in range(6):
 forest.append((X-51+5.86*j,Y+10.55,2.54+R(-.24,.4),R(10.2,12.8),3 if j%2 else 8,R(0,pi*2)))
for x in [-45,-33,-19,-6,3,14,24,33]:
 forest.append((X+x,Y+47.7,3.5,R(9,12),2,R(0,pi*2)))
for y in [-36,-28,-19,-10,-1,8,33,42]:
 forest.append((X+42,Y+y,3.75,R(10,13),8,R(0,pi*2)))
for x,y in [(-50,23),(-46,23),(-38,30),(-35,22),(-74,43),(-54,30),(-75,17),(-57,23),(-59,56)]:
 forest.append((X+x,Y+y,3.15,R(11,14),5,R(0,pi*2)))
forest.append((X+29.5,Y+16.35,2.34,7.1,3,.51))
for x,y in [(-29,-22),(-22,-30),(-45,-23),(-56,-21),(-21,-19),(-46,-35),(-38,-40),(-17,-33),(-43,-28),(-20,-45),(-42,-46),(-21,-28),(-47,-19)]:
 forest.append((X+x,Y+y,4.25,R(10.3,14.3),7,R(0,pi*2)))
for x,y in [(17,-44),(24,-53),(31,-51),(35,-42),(22,-46),(28,-45),(38,-46),(17,-51)]:
 forest.append((X+x,Y+y,3.97,R(9.8,13.),5,R(0,pi*2)))
T=np.array(forest,dtype='<f4')
for name,i,j,r,s in groups: assert F[r:s].min()>=i and F[r:s].max()<j
assert np.isfinite(V).all() and np.isfinite(T).all()
out=D/'blender'
(out/'groups.json').write_text(json.dumps(groups,ensure_ascii=False,indent=2),'utf8')
with (out/'blocks.bin').open('wb') as f:
 for item in (np.array([len(V),len(F),len(T)],'<u4'),V,F,M,T):item.tofile(f)
(D/'model.gz').write_bytes(gzip.compress((out/'blocks.bin').read_bytes(),compresslevel=6,mtime=0))
print('Radiology',len(vs),len(fs),'triangles; total',len(F),'trees',len(T))
