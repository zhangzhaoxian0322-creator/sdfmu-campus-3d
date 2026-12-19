"""Library facade study. V3 grid: x east, u north from the middle axis, h up.
Dimensions are graphic estimates derived from visible ratios, NOT surveyed lengths."""
from meshlib import *
from pathlib import Path
from math import sqrt
import json
D=Path(__file__).resolve().parent
with open(D.parent/'aerial-v3/blender/blocks.bin','rb') as f:
 nv,nf,nt=np.fromfile(f,'<u4',3)
 V=np.fromfile(f,'<f4',3*nv).reshape(-1,3);F=np.fromfile(f,'<u4',3*nf).reshape(-1,3)
 C=np.fromfile(f,'u1',nf*4).reshape(-1,4);T=np.fromfile(f,'<f4',nt*6).reshape(-1,6)
assert (nv,nf,nt)==(270943,214028,20485),'Expected V3 master cache'
# remove the complete old library, entrance props and overlapping placeholders
center=V[F].mean(1);xx,yy,zz=center.T
remove=((F[:,0]>=5951)&(F[:,0]<30215))|((xx>523)&(xx<653.7)&(yy>525)&(yy<631))|((xx>653.69)&(xx<700)&(abs(yy-578)<23)&(zz>.1)&(zz<1.8))
assert not np.any((F[~remove]>=5951)&(F[~remove]<30215))
Vkeep,I=np.unique(F[~remove].ravel(),return_inverse=True)
V0=V[Vkeep];F0=I.reshape(-1,3);C0=C[~remove]
# Keep all tree positions. No issue with roof encroachment in revised footprint.
rand.seed(4612);R=rand.uniform
iv=(208,204,188);gran=(161,152,136);buff=(187,171,148);tile=(184,176,156)
dark=(40,46,45);an=(70,74,73);chrome=(181,190,197);zinc=(145,151,155)
skin=(178,176,165);charcoal=(70,69,66);red=(164,28,30);gold=(224,166,29)
aqua=(32,103,98);blue=(65,99,111);deep=(36,54,62);warm=(133,122,109)
def pt(x,u,z):return (x,578-u,z)
def B(x,u,z,wx,wu,h,c,m=0):
 box(x,578-u,z,wx,wu,h,c,m=m)
def ROD(a,b,d,c,m=0):rod(pt(*a),pt(*b),d,c,m)
def P(x,u,z,r,h,c,m=0,n=20):cyl(x,578-u,z,r,h,c,n,m)
def Q(pts,c,m=0):build([pt(*p) for p in pts],[(0,1,2,3)],c,m)
def fr(x,u,z,w,h,c,m=0):Q([(x,u,z),(x,u+w,z),(x,u+w,z+h),(x,u,z+h)],c,m)
def side(x,u,z,w,h,c,m=0):Q([(x+w,u,z),(x,u,z),(x,u,z+h),(x+w,u,z+h)],c,m)
def cylinder_arc(x,u,r,a,b,z0,z1,c,n=40,m=0,joint=0):
 for i in range(n):
  a0=a+(b-a)*i/n;a1=a+(b-a)*(i+1)/n
  p=x+r*cos(a0),u+r*sin(a0);q=x+r*cos(a1),u+r*sin(a1)
  Q([(*p,z0),(*q,z0),(*q,z1),(*p,z1)],tint(c,R(.79,1.15)) if m==1 else c,m)
  if joint:ROD((*p,z0),(*p,z1),joint,zinc,2)
def annulus(x,u,r,z,thick,c,a=-pi/2,b=pi/2,n=46):
 cylinder_arc(x,u,r,a,b,z,z+thick,c,n)
 for i in range(n):
  s=a+i*(b-a)/n;t=s+(b-a)/n
  Q([(x+rr*cos(h),u+rr*sin(h),z+thick) for rr,h in [(r,s),(r,t),(r-.52,t),(r-.52,s)]],c)
def ringcol(x,u,r=.57,top=24.72,start=.75):
 P(x,u,start,r+.14,.42,dark,2)
 P(x,u,start+.42,r,top-start-.42,chrome,2,28)
 for z in np.arange(start+1.55,top-.55,1.13):P(x,u,z,r+.018,.042,(75,78,81),2,20)
 for z,rr,h in [(top-.78,r+.03,.19),(top-.59,r*.78,.47),(top-.13,r+.18,.14)]:P(x,u,z,rr,h,an,2)
# Set-back east forecourt. Three steps/landings, lightly warm grid and grass islands
B(581,0,-.04,107,89,.53,gran)
B(639,0,-.05,17.6,99,.86,stone)
B(623,0,.48,34,44,1.13,buff)
for i in range(6):B(640+i*.41,0,.55,.435,43.8,1.05-i*.137,tint(gran,.98+.04*(i%2)))
for j in range(-5,6):B(624,j*3.92,1.612,31,.32,.021,(120,119,107))
for i in range(7):B(610+i*4.5,0,1.614,.19,43,.022,warm)
for u in [-36.2,36.2]:
 B(649.4,u,.005,5.8,15.2,.55,gran);B(649.4,u,.555,5.67,15.12,.16,(65,106,42))
# broad stair below front columns
for k in range(8):
 x=647+k*.69
 for u,w in [(-19,16.6),(0,19),(19,16.6)]:
  B(x,u,.015,.72,w,.81-k*.099,tint((159,157,150),1-.03*(k%2)))
  B(x+.345,u,.775-k*.099,.04,w,.052,(110,110,105))
for u in [-10.1,10.1,-27.7,27.7]:
 B(649.4,u,.02,5.95,1.28,.88,gran)
 for i in range(6):B(647.15+.9*i,u,.91,.97,1.33,R(.41,.71),(65,104,37))
# West and side wings. Four strongly horizontal reading bands above a recessed ground floor
B(574.5,0,.41,66,76,20.7,(141,132,119))
for sign in (-1,1):
 B(578,sign*31,.45,80,21,4.7,(111,109,96))
 B(578,sign*31,5.14,82,22,14.14,(154,146,130))
 B(576,sign*31,19.28,55,18,4,(138,128,116))
 for f0 in range(4):
  z=2.05+f0*4.41
  v0=sign*(42 if f0 else 41.5)
  B(578,v0,z-.31,82,.81,.29,(185,179,165))
  for k in range(46):
   x0=537.1+k*1.77
   side(x0,v0+sign*.03,z,1.736,2.48,tint(blue,R(.55,1.2)),1)
   side(x0,v0+sign*.04,z+1.72,1.74,.06,an)
   B(x0,v0+sign*.064,z,.073,.17,2.49,zinc,2)
  for x in [541,566,587,616]:B(x,v0+sign*.37,1.11,1.05,1.3,18.53,gran)
 # solid service tower with slot windows
 B(580,sign*41.8,.4,8.35,5.63,23.1,(152,143,126))
 for j in range(6):
  for offset in (-2.4,2.4):side(579.4+offset,44.63*sign,3+j*3.37,1.3,1.6,deep,1)
 # side red frame, with round open center instead of invented signage
 for j in range(48):
  def frame(k,r):
   a=k*pi/24
   return (560+r*cos(a),10.5+r*sin(a))
  r1=5.5/max(abs(cos(j*pi/24)),abs(sin(j*pi/24)))
  r2=5.5/max(abs(cos((j+1)*pi/24)),abs(sin((j+1)*pi/24)))
  pts=[frame(j,r1),frame(j+1,r2),frame(j+1,3.73),frame(j,3.73)]
  Q([(x,sign*43.25,z) for x,z in pts],(154,36,43))
  Q([(x,sign*t,z) for (x,z),t in zip(pts[2:]+pts[2:][::-1],[43.25,43.25,42.4,42.4])],(105,22,26))
 # four external stair landings on NE and matching balcony edges on S
 for j in range(4):
  z0=1.04+j*4.37;B(589,sign*43.45,z0,8.7,3.17,.32,(187,177,156))
  if sign==1:
   if j<3:
    for t in range(15):
     x=585.1+t*.533 if j%2==0 else 593.1-t*.533
     B(x,43.57,z0+.24+t*.29,.553,1.93,.24,gran)
     if t%2==0:P(x,44.57,z0+.39+t*.29,.047,1.05,an,2,6)
    x1,x2=(585,593) if j%2==0 else (593,585)
    ROD((x1,44.57,z0+1.43),(x2,44.57,z0+5.7),.079,an)
   else:B(589,44.81,z0+.32,8.5,.13,1,an)
 # lower window wall facing the entrance forecourt
 for f0 in range(4):
  for j in range(9):
   x=611+j*2.28;u=sign*21.55;z=2.3+f0*4.11
   side(x,u,z,2.22,2.68,tint(aqua,R(.56,.88)),1);B(x,u,z,.086,.27,2.7,an)
  B(621,sign*21.56,5.12+4.11*f0,21,.6,.22,iv)
# facing west the bay count is inferred from wing widths
B(540,0,1,6,63,19,(159,150,135))
for j in range(4):
 for i in range(31):fr(536.95,-30+i*1.95,3+j*4.25,1.67,2.35,tint(blue,R(.59,.93)),1)
# Recessed east elevation and inner wing walls
B(608,0,1,5.8,78,22.9,warm)
for sign in [-1,1]:
 for f0 in range(6):
  z=1.87+f0*3.63
  for j in range(14):
   u=sign*(8.4+j*2.06)
   fr(610.94,u-1,z,2,2.38,tint(blue,R(.67,1.08)),1)
   B(610.99,u-1,z,.145,.092,2.37,zinc,2)
   B(611.01,u,z+1.76,.14,2,.067,an)
  B(611.1,sign*21,z-.39,.5,28,.48,gran)
 for u in (10,16.55,20.1,36):B(611.25,sign*u,1.61,.82,1,22.4,skin)
 B(621.4,sign*31.65,.02,20.8,19.65,19.04,(137,132,116))
 for f0 in range(4):
  z=2.41+f0*4
  for j in range(10):
   x0=611.5+2*j
   side(x0,sign*21.78,z,1.96,2.41,tint(blue,R(.5,1.06)),1)
   B(x0,sign*21.76,z,.07,.16,2.4,zinc)
  B(621.25,sign*21.71,z-.32,20,.39,.23,iv)
# Rotunda, alternating glass spandrels, double doors and scalloped canopy
P(604.5,0,.83,12,24,(65,91,100),1,80)
for i in range(6):
 z=1.78+3.67*i
 cylinder_arc(604.5,0,12.06,-1.16,1.16,z,z+3.34,(51,81,87),24,1,.07)
 annulus(604.5,0,12.19,z+2.64,.98,(114,123,119),-1.16,1.16)
 annulus(604.5,0,12.18,z+1.92,.09,chrome,-1.16,1.16)
for a in [-1.08,-.69,-.28,.28,.69,1.08]:
 x=604.5+12.24*cos(a);u=12.24*sin(a);P(x,u,1.61,.29,22.6,(161,160,146))
P(616.4,0,1.6,3.44,3.3,deep,1,36)
B(618.4,0,1.62,2.1,9.8,3.1,deep,1)
for j in range(8):
 B(619.5,-4.5+j*1.29,1.63,.085,.073,3.05,chrome)
B(620,0,4.46,.2,10.24,.37,(157,44,31))
B(618,0,4.97,6,16,.39,gran)
for u in (-6.7,6.7):P(620,u,1.62,.27,3.36,chrome,2)
# South (left) arc: floor set in behind silver piers; translucent green wall on the upper storeys
P(625,-32.05,.76,8.95,4.29,deep,1,56)
for j in range(8):
 a=-1.44+j*.41
 P(625+10.51*cos(a),-32.05+10.51*sin(a),1.17,.29,4.3,iv)
P(625,-32.05,4.94,11.22,.82,skin,0,64)
for j in range(3):
 z=5.73+j*3.04
 cylinder_arc(625,-32.05,11,-pi/2,pi/2,z,z+3.075,(31,103,90),37,1,.066)
 annulus(625,-32.05,11.04,z+.045,.103,zinc)
annulus(625,-32.05,11.26,14.84,.87,chrome)
P(625,-32.05,14.84,11.03,.86,(110,118,112),0,64)
for j in range(19):
 a=-1.54+j*.172
 P(625+10.8*cos(a),-32.05+10.8*sin(a),15.72,.047,.54,dark,0,6)
annulus(625,-32.05,10.88,16.18,.055,dark)
# red northern (right) end, cladding joints and two different recessed window groupings
B(625.7,31.11,.05,17.7,18.46,18.62,red)
for k in range(12):
 for j in range(10):
  x=634.59;u=21.91+1.531*k;z=1.31+j*1.72
  fr(x,u,z,1.508,1.69,tint(red,R(.94,1.045)))
for i in range(1,12):B(634.65,21.91+i*1.531,1.13,.026,.042,17.41,(100,27,26))
for j in range(1,10):B(634.65,31.1,1.31+j*1.72,.037,18.4,.036,(99,26,22))
for u,z,w,h in [(25.33,13.14,.91,3.07),(25.33,11.56,.91,1.12),(34.47,13.51,2.1,2.68)]:
 B(634.73,u,z-.06,.165,w+.18,h+.14,an);fr(634.83,u-w/2,z,w,h,blue,1)
 B(634.86,u,z,.086,.064,h,zinc);B(634.86,u,z+.72*h,.075,w,.051,zinc)
B(626,31.14,18.68,17.73,18.7,.27,iv)
B(626,41.54,.28,17.41,.115,18.37,red)
B(633.09,40.86,.27,2.92,1.3,18.39,red)
B(626,40.58,18.69,17.56,2.09,.26,iv)
for i in range(10):B(626,41.606,1.27+i*1.72,17.3,.035,.027,(112,29,22))
for i in range(11):B(617.5+i*1.54,41.612,1.27,.03,.025,17.28,(112,29,22))
side(628,41.64,14.2,1.96,2.48,(51,84,93),1)
# yellow and blue offset fins with stair beside the south hall
B(632,-20.77,.77,16.22,.78,11.15,gold)
for j in range(7):B(632,-20.34,1.88+j*1.45,15.8,.054,.045,(130,99,28))
B(622.12,-17.08,1.58,12,.79,9.02,(30,55,139))
for j in range(21):B(633-.48*j,-18.75,1.61,.49,2.63,.19*(j+1),stone)
ROD((633,-17.3,2.73),(623,-17.3,6.68),.083,an)
for j in range(11):P(633-.96*j,-17.3,1.79+j*.38,.042,1,an,0,6)
# Large outer roof with folded bevel fascia. Eight front posts, no centre post.
for u in [-43,-30.6,-18.3,-8.7,8.7,18.3,30.6,43]:ringcol(641.2,u)
for u in [-43,43]:
 for x in (632,620,609,598,578,566,553,540):ringcol(x,u,.48,start=.35)
for u in [-10,10,-20.6,20.6,-36,36]:ringcol(618,u,.55,start=1.62)
for sign in [-1,1]:
 B(588.5,sign*47.4,24.63,115,4.94,1.26,skin)
 B(588.5,sign*22.16,24.63,115,6.48,1.26,skin)
 # three fields of open louvres. Type of dark bands on the nadir image is uncertain, not assumed photovoltaic
 for a,b in [(531,540),(558,575),(598,614),(633,646)]:B((a+b)*.5,sign*35.15,24.63,b-a,19.63,1.26,skin)
 for a,b,num in [(540,558,5),(575,598,7),(614,633,5)]:
  step=(b-a)/num
  for j in range(num):
   x=a+(j+.5)*step
   B(x,sign*35.15,25.48,step*.46,19.9,.41,(141,150,153))
   B(x-.60,sign*35.15,25.86,.13,19.84,.133,chrome,2)
  for d in (-6,0,6):B((a+b)/2,sign*(35+d),24.49,b-a,.2,.245,an)
 for j in range(38):
  x=532.1+j*3.02
  B(x,sign*47.53,25.9,.07,4.6,.063,zinc)
  B(x,sign*22.09,25.9,.07,6.31,.063,zinc)
 # tapered dark soffit flares on all four edges
 Q([(531,sign*48.48,24.61),(646,sign*48.48,24.61),(647.6,sign*51.5,25.99),(529.4,sign*51.5,25.99)],(124,119,105))
 B(588.5,sign*51.44,25.96,118.2,.154,.23,an,2)
 B(588.5,sign*49.61,25.81,115,3.64,.128,skin)
for x,dir in [(646,1),(531,-1)]:
 Q([(x-dir*2,-48.5,24.6),(x+dir*1.6,-51.5,26),(x+dir*1.6,51.5,26),(x-dir*2,48.5,24.6)],(157,151,141))
 B(x+dir*1.61,0,25.95,.16,103,.25,an,2);B(x+dir*.8,0,25.82,1.6,100,.13,skin)
 for j in range(120):
  u=(j-59.5)*.82
  ROD((x-dir*1.86,u,24.47),(x+dir*1.61,u*1.054,25.95),.054,an)
for x,a in [(639.5,13),(570,12),(536,10)]:B(x,0,24.63,a,38,1.26,skin)
for i in range(37):B(639.5,i-18,25.91,13,.037,.041,zinc)
for j in range(6):B(617+j*2.95,0,24.62,.5,38.8,.87,chrome)
for j in range(56):B(639.5,j*.68-18.7,24.53,12.76,.097,.126,an)
# oval glass lantern, raised over the central rotunda
cx=602.9
def globe(a,b):return (cx+12.85*cos(a)*cos(b),12.85*sin(a)*cos(b),25.12+11.67*sin(b))
for j in range(48):
 a=j*pi/24
 for l in range(10):
  beta=l*pi/20
  A,B1,C1,D1=globe(a,beta),globe(a+pi/24,beta),globe(a+pi/24,beta+pi/20),globe(a,beta+pi/20)
  Q([A,B1,C1,D1],tint((119,163,177),R(.77,1.08)),1)
  ROD(A,B1,.113,an,2);ROD(A,D1,.185 if j%6==0 else .105,chrome,2)
P(cx,0,24.07,13.1,1.12,(103,119,125),2,80)
for t in np.linspace(-1.5,1.5,26):
 u=sin(t)*11.87;v=sin(t+.119)*11.87
 for v0 in [0,.28,.74]:
  ROD((617.42,u,20.13+.036*u*u+v0),(617.42,v,20.13+.036*v*v+v0),.34 if v0!=.74 else .18,chrome,2)
 Q([(617.19,u,20.2+.036*u*u),(617.19,v,20.2+.036*v*v),(617.19,v,25.1),(617.19,u,25.1)],(97,137,149),1)
 ROD((617.28,u,20.2+.036*u*u),(617.28,u,25.12),.075,chrome,2)
for z in (21.4,22.53,23.66,24.79):
 u=sqrt((z-20.2)/.036);B(617.29,0,z,.09,2*u,.083,chrome,2)
for u in (-4.45,-3.2,3.2,4.45,-1.3,0,1.3):
 B(619.95,u,1.66,.098,.072,2.81,iv,2)
B(619.96,0,4.14,.11,9.78,.085,iv,2)
# inner roof drives, machinery behind the frontal canopy, no free-floating panels
for side0 in (-1,1):
 B(576,side0*31,23.28,55,17.7,.081,(79,85,85))
 B(620,side0*31,19.11,21.6,18.8,.08,(81,83,84))
 for x in (552,573,596,611):
  B(x,side0*31,19.38,4.3,3,1.83,gran)
# front bicycle ranks for scale
for s0 in [-1,1]:
 for row in range(2):
  for i in range(21):
   u=s0*(29.2+i*.78);x=653.8+row*1.48+R(-.09,.09)
   col=rand.choice([(47,121,119),(54,69,72),(85,154,149),iv])
   for ex in (-.52,.52):
    for j in range(8):
     a=j*pi/4;b=a+pi/4
     ROD((x+ex+.31*cos(a),u,.345+.31*sin(a)),(x+ex+.31*cos(b),u,.345+.31*sin(b)),.068,dark)
   ROD((x-.5,u,.32),(x+.4,u,.65),.098,col)
   ROD((x+.5,u,.33),(x+.34,u,1.02),.064,col)
   B(x+.34,u,1.02,.078,.54,.06,dark)
   B(x-.32,u,.84,.35,.21,.11,dark)
# Piloti bases / clerestory above lower hall; light openings behind facade
for u in [-43,43]:
 for x in (632,620,609,598,578,566,553,540):P(x,u,-.01,.64,.46,dark)
for sign in (-1,1):
 B(574,sign*42,.0,75,1,.58,an)
 for j in range(10):
  fr(619.35,sign*31.7-8.25+j*1.67,19.37,1.57,3.74,tint(aqua,R(.64,1.09)),1)
  B(619.4,sign*31.7-8.25+j*1.67,19.31,.083,.064,3.9,zinc,2)
 B(619.4,sign*31.7,21.72,.11,16.75,.072,an)
 B(620,sign*40.5,19.03,2.2,1.43,5.6,warm)
 B(619,sign*31.7,18.99,.5,16.8,4.22,dark)
 for k in range(4):
  for j in range(5):
   side(598+j*1.94,sign*42.035,2.06+k*4.41,1.904,2.49,tint(blue,R(.62,1.1)),1)
 B(616,sign*41.87,0,4.29,1,.63,an)
# street scale; traffic shown for atmosphere, not observation
def sedan(x,u,col):
 start=len(vs)
 B(x,u,.205,1.84,4.46,.58,col,2)
 B(x,u,.157,1.8,4.36,.19,an)
 for y0 in [-2.24,2.24]:
  B(x,u+y0,.47,1.3,.028,.22,dark)
  B(x,u+y0,.49,.43,.043,.13,(63,108,153))
  for k in [-1,1]:B(x+k*.65,u+y0,.584,.455,.045,.137,red if y0>0 else chrome)
 for k in [-1,1]:
  for y0 in [-1.44,1.44]:
   for r0,d0,c0 in [(.361,.154,(29,31,32)),(.2,.193,chrome)]:
    for j in range(14):
     a=j*pi/7;b=a+pi/7
     Q([(x+k*t,u+y0+r0*cos(turn),.368+r0*sin(turn)) for turn,t in [(a,.83),(b,.83),(b,.83+d0),(a,.83+d0)]],c0)
     Q([(x+k*(.83+d0),u+y0+r*cos(turn),.368+r*sin(turn)) for turn,r in [(a,r0),(b,r0),(b,.001),(a,.001)]],c0)
  for a,b,c,d in [(-1.5,-.09,-.76,-.08),(0,1.64,0,1.01)]:
   Q([(x+k*.906,u+a,.79),(x+k*.906,u+b,.79),(x+k*.719,u+d,1.384),(x+k*.719,u+c,1.384)],deep,1)
  for a,b in [(-1.51,-.76),(-.053,-.053),(1.65,1.01)]:ROD((x+k*.905,u+a,.77),(x+k*.716,u+b,1.39),.095,col)
  Q([(x-.912,u+k*1.57+.07,.79),(x+.912,u+k*1.57+.07,.79),(x+.72,u+k*.89+.125,1.382),(x-.72,u+k*.89+.125,1.382)],deep,1)
 B(x,u+.125,1.37,1.46,1.84,.1,col,2)
 if x<648:
  for j in range(start,len(vs)):
   p0,p1,p2=vs[j];vs[j]=(p0,p1,p2+.823)
for x,u,c in [(658.86,-26,(39,45,53)),(658.86,-19,iv),(663.1,22,(133,145,156)),(663.1,-33,iv),(639.3,45.5,iv)]:sedan(x,u,c)
for k in range(-10,10):B(661,k*5,.039,.097,2.53,.023,(195,183,143))
# grounded walking figures, varied pose and direction
for k in range(25):
 x=R(653.28,655.66);u=R(-26.8,26.8);z=.062
 if k<7:x=R(622,637);u=R(-12,12);z=1.655
 elif k>20:x=R(670,687);u=R(-11,11);z=.02
 h=R(.91,1.027);a=R(-pi,pi);stride=R(.08,.31)
 top=rand.choice([iv,blue,(142,69,46),dark,gran,warm,an,deep]);pants=rand.choice([deep,an,dark,(58,54,52)])
 def body(dx,dy,dz):return (x+dx*cos(a)-dy*sin(a),u+dy*cos(a)+dx*sin(a),z+dz*h)
 for d in (-1,1):
  hip=body(0,d*.089,.86);knee=body(.047+d*stride*.48,d*.09,.456);foot=body(d*stride,d*.109,.091)
  ROD(hip,knee,.14,pants);ROD(knee,foot,.12,pants);ROD(foot,body(d*stride+.15,d*.109,.069),.098,an)
  elbow=body(-.09*d,.205*d,1.109)
  ROD(body(0,.172*d,1.365),elbow,.109,top);ROD(elbow,body(.05-d*stride,.19*d,.86),.082,buff)
 ROD(body(0,0,.807),body(.02,0,1.385),.308,top)
 P(x,u,z+1.38*h,.081,.115*h,gran,0,8)
 P(x,u,z+1.476*h,.115,.181*h,(153,112,88),0,10)
 P(x,u,z+1.59*h,.126,.121*h,(45,40,37),0,10)
 P(x,u,z+1.70*h,.094,.033*h,dark,0,10)
# clean/sync binary data
v=np.asarray(vs,dtype='<f4');f=np.asarray(fs,dtype='<u4')
colors=np.column_stack((cs,ms)).astype('u1')
areas=np.linalg.norm(np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]),axis=1)
keep=(areas>1e-7)
f=f[keep];colors=colors[keep]
assert np.isfinite(v).all() and f.max()<len(v)
print('removed',remove.sum(),'added',len(f),'total',len(F0)+len(f),'verts',len(V0)+len(v),'trees',len(T))
p=D/'blender'
with open(p/'blocks.bin','wb') as file:
 for data in [np.array([len(V0)+len(v),len(F0)+len(f),len(T)],'<u4'),V0,v,F0.astype('<u4'),(f+len(V0)).astype('<u4'),C0,colors,T]:data.tofile(file)
(p/'library.json').write_text(json.dumps(dict(baseVertices=len(V0),baseFaces=len(F0),libraryFaces=len(f),libraryVertices=len(v)),indent=2))



