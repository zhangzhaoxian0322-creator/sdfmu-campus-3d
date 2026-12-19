"""V6 North Teaching, V5 other landmarks. Local grid x east, y south, z up. All dimensions are visual estimates."""
from meshlib import *
from pathlib import Path
import json
from PIL import Image
D=Path('../library-v4/blender')
with open(D/'blocks.bin','rb') as f:
 nv,nf,nt=np.fromfile(f,'<u4',3)
 V=np.fromfile(f,'<f4',3*nv).reshape(-1,3);F=np.fromfile(f,'<u4',3*nf).reshape(-1,3)
 C=np.fromfile(f,'u1',nf*4).reshape(-1,4);T=np.fromfile(f,'<f4',nt*6).reshape(-1,6)
assert (nv,nf,nt)==(332139,287604,20485)
# Remove complete V4 placeholder objects only, not their surroundings.
mask=np.ones(nv,bool)
for i,j in [(5591,17431),(18071,32639),(17431,18071),(52831,53551),(53791,54255)]:mask[i:j]=False
keep=mask[F].all(1)
assert np.array_equal(keep,mask[F].any(1))
x,y,z=V[F].mean(1).T
keep &= ~((x>988)&(x<1078)&(y>567)&(y<591)&(z<3))
iv=(210,204,186);cement=(157,151,141);grey=(145,139,134);base=(112,109,100);metal=(182,192,198);an=(60,66,69);g=(57,85,97);blk=(31,42,47);slate=(90,91,87);glass=(71,95,109)
rand.seed(135);R=rand.uniform
def B(x,y,z,w,d,h,c,m=0):box(x,y,z,w,d,h,c,m=m)
def q(p,c,m=0):build(p,[(0,1,2,3)],c,m)
def post(x,y,z,r,h,c,m=0,n=12):cyl(x,y,z,r,h,c,n,m)
def hedge(x,y,w,d):
 B(x,y,0,w,d,.27,grey);B(x,y,.27,w-.34,d-.34,.45,(55,84,38))
 for j in range(int(w*.6)):B(x+R(-1,1)*(w*.5-.5),y+R(-.22,.22)*d,.59,.8,d*.43,R(.2,.56),tint((68,103,48),R(.75,1.24)))
def direction(x,y,dx,dy):
 L=hypot(dx,dy);u=dx/L;v=dy/L
 def p(t,k,z):return (x+t*u-v*k,y+t*v+u*k,z)
 def bar(t,k,z,w,d,h,c,m=0):box(*p(t,k,z),w,d,h,c,atan2(v,u),m)
 def face(a,b,k,z,h,c,m=0):q([p(a,k,z),p(b,k,z),p(b,k,z+h),p(a,k,z+h)],c,m)
 return L,bar,face,p
def classwall(x,y,dx,dy,levels=5,rich=True):
 L,A,W,p=direction(x,y,dx,dy)
 bays=max(2,round(L/3.54));step=L/bays
 A(L/2,.071,0,L,.18,.62,base)
 for j in range(levels):
  z=.94+j*4.04
  A(L/2,.067,z-.25,L,.31,.22,iv)
  A(L/2,.14,z+2.55,L,.54,.19,iv)
  if rich:A(L/2,.19,z+2.76,L,.43,.11,slate)
  for k in range(bays):
   a=step*k;w=step-.54
   W(a+.18,a+w+.18,.103,z,2.48,blk)
   for i in range(3):
    left=a+.24+i*(w-.09)/3
    W(left,left+(w-.09)/3-.068,.127,z+.06,2.36,tint(glass if i!=1 else g,R(.61,1.36)),1)
   W(a+.19,a+w+.18,.132,z+1.77,.093,metal,2)
   if rich:
    A(a+.165,.17,z,.094,.21,2.48,metal,2)
    if (j*17+k*11)%16==2:
     A(a+.74,.41,z-.55,.81,.53,.53,(174,177,168))
     W(a+.45,a+1.03,.686,z-.48,.37,slate)
 for j in range(0,bays+1,3):
  A(j*step-.11,.22,0,.52,.78,levels*4.04+.2,iv)
 if rich:
  for a in [1.7,L-1.65]:A(a,.29,.13,.116,.21,levels*4.04,base)
def wing(x,y,w,d,rich=1,h=20.35,custom=0):
 B(x,y,0,w,d,h,grey)
 B(x,y,h,w+2,d+2,.44,iv);B(x,y,h+.45,w-.34,d-.34,.12,slate)
 for s in [-1,1]:
  B(x,y+s*(d/2-.17),h+.41,w,.23,.53,cement)
  B(x+s*(w/2-.17),y,h+.41,.23,d,.53,cement)
  if s==custom:
   if w>d:north_wall(x-w/2,y+d/2,w,0,False)
   else:north_wall(x+s*w/2,y+s*d/2,0,-d*s,True)
  elif w>d:classwall(x-s*w*.5,y+s*d*.5,w*s,0,5,rich)
  else:classwall(x+s*w*.5,y+s*d*.5,0,-d*s,5,rich)
 for i in range(int(max(w,d)/6)):
  a=(i+.5)*6-max(w,d)*.5
  B(x+(a if w>d else 0),y+(0 if w>d else a),h+.57,.055 if w>d else w-.8,d-.8 if w>d else .055,.036,base)
 for i in range(2):
  a=(i-.5)*.66
  xx=x+w*a;yy=y+d*a
  B(xx,yy,h+.58,2.41,1.98,.77,cement)
  for u in [-.68,.68]:post(xx+u,yy,h+1.35,.48,.23,an,2)
def tower(x,y,s,north):
 # projecting stair head, stone bands and raised sunshade canopy
 B(x,y,0,9.34,7.21,24.4,(143,137,130))
 for i in range(6):
  z=1.06+i*4.01
  B(x,y+s*3.61,z-.62,9.76,.68,.31,iv)
  for t in [-1,1]:
   u=x+t*3.42
   B(u,y+s*3.68,z,.94,.18,2.78,blk,1)
   B(u,y+s*3.81,z+1.77,.93,.12,.075,metal,2)
   B(x+t*4.61,y+s*3.2,z-.89,.48,2,4.18,cement)
 for t in [-1,1]:
  for v in [-1,1]:B(x+3.42*t,y+2.24*v,24.4,.49,.62,3.19,iv)
  B(x+t*4.38,y,20.7,.32,10.86,4.26,cement)
 B(x,y,27.57,9.8,11.28,.39,iv);B(x,y,27.96,9.19,10.68,.09,slate)
 B(x,y+s*3.65,20.9,4.71,.26,3.21,g,1)
 for j in range(6 if north else 15):B(x,y+s*3.87,21.03+j*(.54 if north else .22),4.86,.26,.087,metal,2)
 for i in [-1,0,1]:B(x+1.4*i,y+s*3.87,20.9,.074,.2,3.21,an)
 if not north:
  for t in [-1,1]:
   for i in range(13):B(x+t*3.27,y+s*4.06,19.9+i*.34,1.94,.51,.114,iv)
def plaza(y,s):
 B(766,y+s*6,.015,43,12,.164,stone)
 for i in range(8):B(766,y+s*(.4+i*.42),.18,32,.45,.95-.118*i,tint(cement,R(.97,1.1)))
 for t in [-1,1]:
  hedge(766+t*23,y+s*4,9,3.85)
  for j in range(5):post(766+t*(5+j*2.55),y+s*9,.18,.16,.78,slate,2,8)
 for j in range(12):B(746+j*3.62,y+s*6,.18,.06,11.9,.018,base)
def verandah(x,y,w,s):
 B(x,y,0,w,1.25,4.3,g,1)
 for i in range(17):B(x+(i-8)*w/16,y+s*.69,0,.102,.15,4.21,metal,2)
 B(x,y+s*1.4,4.22,w+2.7,4.7,.38,iv)
 for t in [-1,1]:post(x+t*w*.428,y+2.97*s,0,.29,4.29,cement)
def north_v5():
 for t in [-1,1]:
  x=766+t*51.5
  for y in (445,477):wing(x,y,65,13.6)
  for u in (766+t*23.92,766+t*86.4):wing(u,461,10.4,45,0)
  tower(766+t*31.85,482.32,1,True)
  verandah(x,483.99,14,1)
  hedge(x,461,19.5,6)
  for v in [-1,1]:
   post(766+t*8.4,475+3.41*v,0,.79,20.49,metal,2,16)
   for z in range(1,21,2):post(766+t*8.4,475+3.41*v,z,.81,.074,an,2,16)
 for y in [445,475]:
  for t in [-1,1]:B(766,y+t*4,19.95,48,.7,1.1,cement)
  for j in range(25):B(742+j*2,y,20.8,.34,9.45,.42,iv)
  B(766,y,20.5,48,2.23,.51,slate)
  if y==445:
   B(766,y,19.36,39,6,.62,iv)
   for i in range(20):B(747+i*2,y,19.91,.14,6.32,.38,metal,2)
   for t in [-1,1]:post(766+t*11,y,0,.89,19.36,cement)
  else:
   B(766,y+4.37,20.7,49,.36,.55,iv)
   for j in range(30):B(742+j*1.65,y+4.36,21.23,.046,.068,.52,an)
   B(766,y+4.36,21.72,48,.08,.064,an)
 B(766,460,.01,34,51,.15,stone)
 B(766,487,.033,37,5,.13,stone)
 for i in range(-5,6):B(766+i*3,463,.162,.059,52,.022,base)
 for i in range(12):B(766,438+i*4.3,.162,32,.072,.018,base)
 for i in [-1,1]:
  hedge(766+i*12.7,482.5,7.82,6.13)
  for j in range(5):post(766+i*(3.4+j*1.24),488.3,.16,.147,.74,an,2,8)
  for j in range(4):hedge(766+i*(25+j*15),505.5,9,3)
  for j in range(3):hedge(766+i*(32+j*15),644,9,2.84)
 for t in [-1,1]:hedge(766+t*13,459,6.22,12.8)
 for j in [-1,1]:B(766+j*4,459,.183,.26,48,.031,base)
def north_wall(x,y,dx,dy,inside):
 # Replace, rather than overlay, the standard classroom facade.
 L,A,W,_=direction(x,y,dx,dy)
 n=round(L/(4.48 if inside else 5.4))
 pitch=(L-.76)/n
 edge=(202,198,185);sash=(41,53,53)
 A(L/2,.04,0,L,.20,.72,base)
 for level in range(4):
  z=1.12+4.02*level
  A(L/2,.1,z-.22,L,.52,.20,edge)
  A(L/2,.12,z+2.47,L,.64,.21,edge)
  A(L/2,.12,z+2.68,L,.36,.09,(99,96,87))
  for j in range(n):
   u=.38+j*pitch;w=pitch-(.16 if inside else .48)
   start=u+(pitch-w)*.5
   # Dark reveals, independently shaded panes and transom.
   W(start,start+w,.044,z,2.46,(24,34,33))
   for k in range(4):
    left=start+k*w/4+.045
    idx=(j*13+level*3+k*7)%17
    col=[(57,81,84),(60,83,87),(47,69,74),(70,90,95)][idx%4]
    if idx in (2,13):col=(103,128,144)
    if idx==8:col=(35,46,47)
    W(left,left+w/4-.08,.078,z+.05,2.36,col,1)
    if not inside and idx in (2,6,9,13,16):
     # Partially drawn cool curtains behind the broad classroom windows.
     section=(w/4-.10)*(.22 if idx==6 else .46 if idx==16 else .72)
     for pleat in range(7):
      offset=left+.012+pleat*section/7
      W(offset,offset+section/7,.088,z+.055,1.89,tint((78,104,126) if idx in (6,13) else (123,143,151),.89+.065*((pleat*7)%4)),1)
   A(start+w/2,.105,z+1.96,w,.115,.061,sash,2)
   if not inside:
    A(u,.18,z-.16,.48,.52,2.8,edge)
 # Projecting cornice above the deeply shaded gallery and low parapet.
 z=16.86
 W(.10,L-.10,.05,z,3.47,(43,44,40))
 A(L/2,.53,16.64,L,1.18,.25,edge)
 A(L/2,.68,z,L,.48,.69,(177,174,162))
 for h in (.72,1.07):A(L/2,.78,z+h,L,.07,.052,(103,110,110),2)
 for j in range(n):
  u=.38+j*pitch
  W(u+.23,u+pitch-.23,.10,z+.37,2.1,(33,44,44),1)
  for k in range(1,6):A(u+k*pitch/6,.78,z+.71,.041,.05,.35,metal,2)
  if j:A(u,.48,z,.44,1.05,3.5,edge)
  if j and j%3==0:A(u,.36,0,.54,.9,16.86,edge)
 A(L/2,.82,20.03,L+.85,1.74,.35,(112,111,101))
 A(L/2,1.46,20.37,L+.85,.47,.43,edge)
 for u in (.17,L-.17):A(u,.35,0,.68,1.06,20.35,edge)

def north_tower(x):
 tower(x,482.32,1,True)
 # Shallow running bond facing, narrow side lights and guards.
 L,A,W,_=direction(x-2.69,485.925,5.38,0)
 for row in range(164):
  for col in range(-1,16):
   p=col*.35+(row%2)*.175
   left=max(.002,p);right=min(L,p+.339)
   if left<right:W(left,right,.015,.04+.125*row,.116,tint((119,113,109),.94+.012*((row*41+col*17+col*row)%11)))
 for side in [-1,1]:
  u=x+side*3.42
  for level in range(5):
   z=1.06+level*4.01
   B(u,486.115,z,.91,.042,2.77,(47,74,77),1)
   B(u,486.16,z,.051,.076,2.78,an,2)
   B(u,486.16,z+2.22,.97,.096,.062,an,2)
   B(u,486.23,z+.69,1.05,.084,.054,an,2)
   for k in range(6):B(u+(k-2.5)*.158,486.22,z-.12,.033,.042,.83,an,2)
 B(x,482.32,27.44,9.78,11.24,.13,(103,98,89))

def north_v6():
 for t in [-1,1]:
  x=766+t*51.5
  for y in (445,477):wing(x,y,65,13.6,custom=int(y==477))
  for u in (766+t*23.92,766+t*86.4):wing(u,461,10.4,45,0,custom=-t if abs(u-766)<30 else 0)
  north_tower(766+t*31.85)
  verandah(x,483.99,14,1)
  hedge(x,461,19.5,6)
  for offset,span in [(28,17),(40.5,7),(71,20)]:
   hedge(766+t*offset,487.46,span,1.42)
  for v in [-1,1]:
   B(766+t*8.4,475+3.41*v,.69,2.33,2.31,.96,(59,65,64))
   post(766+t*8.4,475+3.41*v,1.6,.79,18.89,metal,2,40)
   for z in range(3,21,2):post(766+t*8.4,475+3.41*v,z,.803,.038,an,2,40)
 # dark, deep eave: flat panels wrapping a curved-ended central opening
 for face_sign in (-1,1):
  for k in range(32):
   x0=742+k*1.50;x1=x0+1.50
   ds=lambda x: 3.15*max(0,1-((x-766)/10.7)**2)**.5
   extrusion([(x0,475+face_sign*5.18),(x1,475+face_sign*5.18),(x1,475+face_sign*ds(x1)),(x0,475+face_sign*ds(x0))],20.42,.72,(69,74,73),base=True)
  B(766,475+5.19*face_sign,20.87,48.3,.25,.37,(156,157,149))
  B(766,475+5.37*face_sign,20.40,48.34,.19,.47,(77,83,82))
  for i in range(33):
   x=742+i*1.5;d=ds(x)
   B(x,475+face_sign*(5.12+d)/2,20.40,.03,5.12-d,.022,(47,53,53))
 for j in range(-5,6):
  x=766+1.79*j
  B(x,475,20.40,.29,2*ds(x)+.31,.72,(94,102,101))
 # raised gray forecourt, central shallow risers and side planter cheeks
 B(766,452,.024,34,34,.146,stone)
 B(766,479,.015,33.7,20,.685,(158,155,146))
 for i in range(4):
  B(766,489.19+i*.45,.02,19.6,.47,.69-.17*i,(147+i*5,147+i*5,139+i*5))
  B(766,489.409+i*.45,.676-.17*i,19.6,.052,.038,(107,113,110))
 for i in range(-5,6):
  B(766+i*3,479,.701,.04,19.9,.014,(102,111,108))
 for i in range(9):
  B(766,470+i*2.24,.701,33.5,.038,.014,(103,109,106))
 for t in [-1,1]:
  x=766+t*13.6
  B(x,487,.17,5.7,6.95,.79,(145,143,132))
  B(x,487,.96,5.82,7.03,.13,(181,174,155))
  B(x,485.7,1.09,4.73,3.40,.032,(90,105,63))
  for k in range(8):
   B(x+(k-3.5)*.57,485.67,1.12,.55,2.29,.27+.09*(k%3),tint((78,106,57),.92+.034*k))
  for k in range(11):
   B(x+(k-5)*.51,490.49,.195,.05,.035,.72,(123,124,116))
  for j in range(4):hedge(766+t*(25+j*15),505.5,9,3)
  for j in range(2):B(766+t*49.6,489+j*1.27,.018,65.2,1.27,.067,(147,98,82) if j==0 else (180,149,92))
  for j in range(100):
   px=766+t*(17.3+.65*j)
   for ky in (488.7,489.21,489.72,490.21,490.68):
    B(px,ky,.088,.029,.48,.012,(110,94,81))

def north():
 rng=rand.getstate()
 start=(len(vs),len(fs),len(cs),len(ms))
 north_v5()
 # Preserve exactly the old RNG state for subsequent campus groups.
 endrng=rand.getstate()
 for seq,k in zip((vs,fs,cs,ms),start):del seq[k:]
 rand.setstate(rng);north_v6();rand.setstate(endrng)

def south():
 for t in [-1,1]:
  for y in (687,729):wing(766+t*52,y,71.1,14)
  wing(766+t*79.1,707,16.62,57.9,0)
  classwall(766+t*79.1+8.32,678.03,-16.64,0,5,True)
  tower(766+t*17.55,680,-1,False)
  hedge(766+t*47,708,21,4.5)
 wing(766,712,18,46,0)
 B(766,686,0,30,14,20.35,grey)
 classwall(781,679,-30,0,5,True)
 B(766,678.04,0,27,.9,4.8,g,1)
 B(766,686,20.3,33,18.52,.64,iv)
 for i in range(11):B(766,677.8,18.45+i*.24,27,.74,.104,an)
 for i in range(7):B(754+i*4,677.53,4.35,.38,2,15.4,iv)
 verandah(766,677.5,22,-1);plaza(676.88,-1)
 wing(766,728,34,14)
 for t in [-1,1]:
  B(766+t*16.8,752,12.12,5.44,34,3.94,g,1)
  for sy in (748,762):
   for sx in [-1,1]:post(766+t*16.8+sx*1.95,sy,0,.42,12.36,cement)
  B(766+t*16.8,752,16.06,6.23,34,.39,iv)
  B(766+t*16.8,752,11.88,6.12,34,.33,iv)
  for k in range(16):B(766+t*16.8,737+k*2,12.17,5.65,.107,3.86,metal,2)
 # segmented arc facing the south square
 def arc(a,r):return (766+r*sin(a),1015-r*cos(a))
 for k in range(14):
  a=(k-7)*.036;b=a+.036
  u,v,w,o=arc(a,229),arc(b,229),arc(b,248),arc(a,248)
  extrusion([u,v,w,o],.01,16.43,grey)
  extrusion([arc(a,227.8),arc(b,227.8),arc(b,249),arc(a,249)],16.44,.53,iv,0,True)
  extrusion([arc(a,229.3),arc(b,229.3),arc(b,247.7),arc(a,247.7)],16.97,.13,slate)
  classwall(*u,v[0]-u[0],v[1]-u[1],4)
  classwall(*w,o[0]-w[0],o[1]-w[1],4,False)
 for a in [-.252,.252]:
  u=arc(a,229);v=arc(a,248)
  if a<0:u,v=v,u
  classwall(*u,v[0]-u[0],v[1]-u[1],4)
 verandah(766,786.44,15,1)



def center():
 sand=(198,180,153);cream=(218,207,186);bronze=(104,71,53);joint=(150,132,113)
 # perimeter cladding; keep an actual open western courtyard
 def poly(x,y,w,d,k):
  a=x-w/2;b=x+w/2;c=y-d/2;e=y+d/2
  return [(a+k,e),(b-k,e),(b,e-k),(b,c+k),(b-k,c),(a+k,c),(a,c+k),(a,e-k)]
 for part,(x,y,w,d,k,h) in enumerate([(1209,511,47,43,9,17.7),(1293,511,47,43,9,17.7),(1251,488,48,44,8.4,20.6)]):
  u=poly(x,y,w,d,k);inner=corners(x,y,24,23);inner=[inner[i] for i in [3,2,1,0]]
  if part==0:
   for j in range(4):
    a,b,c=u[2*j],u[2*j+1],u[(2*j+2)%8];p,r=inner[j],inner[(j+1)%4]
    for pts in [[a,b,r,p],[b,c,r]]:
     extrusion(pts,.01,h-.02,sand)
     extrusion(pts,h,.15,(123,119,109))
    L,A,W,P=direction(*r,p[0]-r[0],p[1]-r[1])
    for z in (1.02,5.21,9.21,13.21):
     W(.5,L-.5,.036,z,2.57,g,1);A(L/2,.23,z-.3,L,.47,.28,cream)
     for i in range(1,12):A(i*L/12,.09,z,.084,.26,2.6,metal,2)
    A(L/2,0,h+.05,L+.13,.45,.54,iv)
   B(x,y,0,24,23,.1,stone);hedge(x,y,13,5)
  else:
   extrusion(u,.01,h,sand);extrusion(poly(x,y,w-.91,d-.91,k),h,.17,(157,151,137))
  for j,(a,b) in enumerate(zip(u,u[1:]+u[:1])):
   L,A,W,P=direction(*a,b[0]-a[0],b[1]-a[1])
   A(L/2,.15,h-.22,L+.32,.68,.85,cream)
   A(L/2,.07,h+.63,L+.29,.62,.094,iv)
   A(L/2,.18,0,L,.54,.57,slate)
   # prominent recessed glazing with fine fins wrapping the angled returns
   panel=(j in [0,1,7]) if part!=2 else (j in [0,2,4,6])
   a0=1.32 if j in (0,2,4,6) else 0;b0=L-a0
   if panel:
    for z,hh in [(.66,2.65),(4,4.31),(8.7,4.28),(h-3.31,2.3)]:
     W(a0,b0,.087,z,hh,blk,1)
     count=round((b0-a0)/1.51)
     for i in range(count):
      dx=(b0-a0)/count
      W(a0+i*dx+.045,a0+(i+1)*dx-.045,.104,z+.038,hh-.083,tint(g,R(.46,.95)),1)
      A(a0+dx*i,.167,z,.075,.21,hh,an,2)
    if part!=2:
     for z in [3.41,8.31,13.02]:A(L/2,.58,z,b0-a0+.41,1.26,.43,cream)
     for i in range(round((b0-a0)/.436)):
      a1=a0+.18+.436*i
      A(a1,.62,3.8,.145,1.03,9.22,tint(bronze,R(.82,1.22)),2)
      A(a1,1.14,3.8,.15,.053,9.22,(149,108,82),2)
    else:
     A(L/2,.47,h-3.74,L-1.7,1.05,.46,cream)
     W(a0,b0,.142,3,12.14,sand)
     for z in range(4,16,2):A(L/2,.19,z,L-.86,.14,.038,joint)
   else:
    for k0 in range(1,int(L/1.52)):A(k0*1.52,.015,.62,.031,.04,h-.91,joint)
    for z in np.arange(1.6,h-.5,1.54):A(L*.5,.025,z,L,.046,.036,joint)
    if j%2==0:
     for z in (1.1,5,9,13.4):
      for d0 in (1.9,L-5.4):
       W(d0,d0+3.51,.08,z,2.41,g,1);A(d0+1.75,.13,z,.096,.15,2.41,metal,2)
   if j%2==0:
    for u0 in [.81,L-.81]:A(u0,.574,0,1.75,1.48,h+.46,sand)
  if part:
   for k0 in range(8):B(x-14+k0*4,y,h+.182,.07,31,.073,cement)
   for k0 in range(7):B(x,y-14.4+k0*4.8,h+.176,28,.066,.059,cement)
 # entrance portico with recessed glazed doors, raised fly tower and roof plant
 B(1251,512,.01,47,18,13.13,cement)
 B(1251,520,0,42,4.41,11.74,(107,103,93))
 for t in [-1,1]:
  B(1251+t*18.88,520,0,3.65,14.43,13.05,sand)
  B(1251+t*17,521,0,.35,12,11.3,iv)
  B(1251+t*16.76,520,0,.12,9,11.3,bronze,2)
  for j in range(6):B(1251+t*10,504.4+j*2.19,13.66,3.27,1.55,1.43,metal,2)
 B(1251,516,11.42,47,23.2,2.04,sand)
 B(1251,516,13.46,47,23.25,.26,cream)
 B(1251,521.86,.1,29,1.54,10.84,(86,91,94),1)
 for j in range(23):B(1236.72+j*1.3,522.67,.34,.071,.112,10.67,metal,2)
 for j in range(7):B(1251,522.65,1.42+j*1.41,29,.113,.087,an,2)
 B(1251,523,.36,18,.93,3.55,blk,1)
 for j in range(13):B(1242+j*1.5,523.52,.43,.083,.167,3.49,metal,2)
 B(1251,523.7,3.98,19.7,2.7,.38,cream)
 for t in [-1,1]:
  for j in range(3):
   x=1251+t*12.73;y=514.6+3.41*j
   B(x,y,13.73,4.38,2.47,1.36,cement,2)
   for i in [-1,1]:
    post(x+i*1.05,y,15.09,.87,.19,slate,2)
    for u in range(7):B(x+i*1.05,y-.6+.2*u,15.29,1.22,.052,.069,metal,2)
   for u in range(4):B(x,y+1.247,14+.21*u,4,.084,.084,an,2)
 B(1251,514.6,13.72,15.53,7.56,.82,glass,1)
 for j in range(13):B(1243.26+j*1.29,514.6,14.54,.105,7.56,.087,metal,2)
 for j in range(4):B(1251,511+j*2.34,14.54,15.6,.11,.093,metal,2)
 for j in range(6):B(1251,526+j*.48,.01,35,.51,.78-.13*j,stone)
 for t in [-1,1]:
  B(1251+t*45,538,.012,35,5,.14,cement)
  hedge(1251+t*45,538,34.89,4.61)
  hedge(1251+t*38,556,22,2.97)
 for v0 in [538,549]:
  for i in [-1,1]:B(1251+i*14,v0,.119,6,.34,.022,slate)
 B(1251,524,.01,34.5,4.2,.75,stone)
 B(1251,544,.008,49,30,.074,(185,169,149))
 for j in range(16):B(1228+j*3.08,544,.084,.093,30,.021,cement)
 for j in range(10):B(1251,530+j*3.11,.09,48.9,.123,.024,grey)
 for t in [-1,1]:
  hedge(1251+t*24,537.6,10.9,5.27)
  hedge(1251+t*65,522,3.64,4.51)
  for j in range(5):post(1251+t*17,532+j*2.25,.076,.151,.65,metal,2)
 B(1251,499,13.25,24,24,7.2,sand)
 B(1251,511.09,16.88,18,.3,2.85,g,1)
 for j in range(12):B(1242.4+j*1.57,511.36,16.88,.087,.32,2.86,an,2)
 B(1251,499,20.43,24.7,25,.67,cream)


def bridge():
 concrete=(209,205,193);rock=(159,154,145);steel=(86,92,93);deck=(82,84,82)
 # Elevated deck; independently generated water mask under it
 B(1032,579,1.91,87,20.7,.8,rock)
 B(1032,579,2.71,87,20,.12,deck)
 for y in [569,574,579,584,589]:
  B(1032,y,1.22,86.8,.81,.71,base)
 for x in [990,1032,1074]:
  B(x,579,-.09,3.6,19.85,1.34,(109,108,104))
  B(x,579,1.18,4.1,20.22,.47,cement)
 for t in [-1,1]:
  y=579+t*10.27
  # fascia, parapet, turned baluster rhythm
  B(1032,y,1.58,87.04,.546,1.21,cement)
  B(1032,y,2.74,87,.675,.38,concrete)
  B(1032,579+t*8.69,2.75,87,3.24,.28,stone)
  B(1032,579+t*7.04,2.82,87,.24,.245,concrete)
  B(1032,y,3.98,87,.26,.173,iv)
  B(1032,y,3.32,87,.21,.117,iv)
  for j in range(46):
   x=988.8+j*1.92
   B(x,y,3.11,.316,.41,1.17,concrete)
   B(x,y,4.26,.38,.48,.147,iv)
   B(x,y,4.39,.277,.37,.13,concrete)
   if j==45:continue
   for i in range(1,6):
    xx=x+i*.32
    B(xx,y,3.18,.086,.147,.88,concrete)
    B(xx,y,3.52,.16,.19,.254,iv)
  for j in range(16):B(991.5+j*5.4,579+t*3.46,2.834,2.82,.133,.02,iv)
  B(1032,579+t*6.74,2.833,87,.134,.022,iv)
  # tower legs splay out at the deck; repeated panel seams
  def py(z):return 579+t*(8.72-(z-2.7)*.079)
  def towerband(z0,z1,w,d,col):
   p=[(1032+u*w/2,py(z)+v*d/2,z) for z in (z0,z1) for u,v in ((-1,-1),(-1,1),(1,1),(1,-1))]
   build(p,[(j,(j+1)%4,4+(j+1)%4,4+j) for j in range(4)]+[(4,5,6,7)],col)
  towerband(2.85,32.65,2.07,1.31,concrete)
  for z in np.arange(4.46,32,.92):towerband(z,z+.022,2.083,1.33,cement)
  towerband(32.61,32.77,2.13,1.42,iv)
  for d in [-1,1]:
   for j in range(7):
    z=22.7+j*1.46;x=1032+d*(10.7+j*5.11);X=1032+d*1.02
    # stay to separate bearing and individual collar
    rod((X,py(z),z),(x,579+t*8.54,3.21),.116,steel,2)
    rod((X,py(z),z),(X+d*.61,py(z)+t*.054,z-.61*(z-3.21)/abs(X-x)),.211,slate,2)
    B(x,579+t*8.54,3.04,.73,.49,.55,rock)
  for j in range(34):
   x=990+j*2.56
   B(x,y,1.65,.043,.58,1.09,base)
 for z in (20.03,25.8):
  B(1032,579,z,1.74,14.44,1.27,concrete)
  B(1032,579,z+1.26,1.79,14.45,.08,iv)
 B(1032,579,2.835,87,.13,.02,(194,168,99))
 for sign in [-1,1]:
  x0=1032+43.5*sign;x1=x0+sign*25
  def ramp(d,w,z,c):
   q([(x0,579+d,2.83+z),(x0,579+d+w,2.83+z),(x1,579+d+w,.041),(x1,579+d,.041)],c)
  ramp(-7.1,14.2,0,deck)
  for t in [-1,1]:
   ramp(t*7.1,t*3.41,.2,stone)
   for j in range(10):
    x=x0+sign*(j+.5)*2.5
    B(x,579+t*10.28,-.08,2.53,.5,3.18-j*.29,rock)
   q([(x0,579+t*7.1,.01),(x0,579+t*7.1,2.96),(x1,579+t*7.1,.038),(x1,579+t*7.1,.01)],base)
   for i in range(9):
    x=x0+sign*i*2.5;y=579+t*10.32
    B(x,y,2.91-i*.277,.29,.32,1.12,iv)
   rod((x0,579+t*10.32,4.0),(x1,579+t*10.32,1.23),.184,concrete)
def people():
 for x0,y0,dx,dy,h,n0 in [(1032,588.39,39,.32,3.05,10),(1032,569.55,40,.289,3.05,7),(1251,543,18,10,.1,19),(766,486,14,2,.18,10),(766,668,14,2,.18,8)]:
  for k in range(n0):
   x=x0+R(-dx,dx);y=y0+R(-dy,dy);c=rand.choice([stone,an,(138,73,46),g,(89,125,140),iv])
   a=R(0,pi);f=R(.93,1.06)
   if y0==486:
    # Only the ten north portico figures: feet on paving, clear of planting beds.
    x=766+(x-766)*.72;y-=k%4*1.57;h=.714
   for t in [-1,1]:
    rod((x+.08*t,y,h+.81*f),(x+t*.24*cos(a),y+t*.226*sin(a),h+.05),.126,an)
    rod((x+t*.169,y,h+1.31*f),(x+t*.21,y-t*.17,h+.85*f),.098,c)
   post(x,y,h+.79*f,.187,.63*f,c,0,7)
   post(x,y,h+1.42*f,.119,.23*f,(164,124,93),0,7);post(x,y,h+1.59*f,.129,.12*f,blk,0,7)
segments=[]
for label,fn in [('North · Teaching',north),('South · Teaching',south),('Student Activity Center',center),('Tongli Bridge',bridge),('Street Life',people)]:
 v0=len(vs);f0=len(fs);fn()
 segments.append([label,v0,len(vs),f0,len(fs)])
i0=np.where(keep&(F[:,0]<235163))[0];i1=np.where(keep&(F[:,0]>=235163))[0]
verts=[];faces=[];cols=[];meta=[]
def group(label,v,f,c):
 offset=sum(map(len,verts));off=sum(map(len,faces))
 assert f.min()>=0 and f.max()<len(v),label
 verts.append(v);faces.append(f+offset);cols.append(c)
 meta.append([label,offset,offset+len(v),off,off+len(f)])
for title,ids in [('Campus V4',i0),('Library · Taishan V4',i1)]:
 ii,jj=np.unique(F[ids].ravel(),return_inverse=True)
 vv=V[ii].copy()
 if title=='Campus V4':
  # Existing pedestrians that the raised platform would otherwise bury.
  for k,start in enumerate([203199,203237,203351,203769,205441,205821]):
   person=vv[start:start+38]
   assert np.all(np.ptp(person,axis=0)<[.6,.6,1.75]) and np.all(abs(person[:,:2]-[766,489])<[18,4])
   person[:,:2]+=[754+4.4*k,464-2.8*(k%2)]-person[:,:2].mean(0)
   person[:,2]+=.17
 group(title,vv,jj.reshape(-1,3),C[ids])
vc=np.column_stack((cs,ms));va=np.asarray(vs);fa=np.asarray(fs)
for label,i,j,m,l in segments:group(label,va[i:j],fa[m:l]-i,vc[m:l])
v=np.vstack(verts).astype('<f4');f=np.vstack(faces).astype('<u4');c=np.vstack(cols).astype('u1')
print(meta,flush=True)
assert np.isfinite(v).all() and np.isfinite(T).all()
out=Path('blender')
# Keep instance count. Reduce canopies in the approaches; rehome obstructions in the verge.
orig=T.copy()
for j,row in enumerate(T):
 x,y,r,h,k,rot=row
 fac=1.
 if 665<x<865 and (484<y<543 or 622<y<678):
  fac=R(.36,.62)
  if abs(x-766)<18:fac=R(.26,.34)
  if abs(x-766)<14 and (y<489 or y>662):
   row[0]=766+(-1 if x<766 else 1)*(21+j%10)
   row[1]=501.2 if y<490 else 646
  if y<490 and abs(x-766)>16:row[1]=488.6
 if 1176<x<1326 and 558<y<570:
  fac=R(.24,.39)
  if abs(x-1251)<22:
   row[1]=555.5;row[0]=1251+(-1 if x<1251 else 1)*(29+(j%5)*6);fac=.5
 if 1182<x<1321 and 591<y<605:fac=R(.54,.8)
 if 975<x<1100 and (532<y<567 or 592<y<630):fac=R(.36,.73)
 if 849<x<932 and 568<y<590:
  row[1]=565 if y<579 else 593;fac=.62
 if 690<x<840 and 739<y<800:fac=.6
 if 678<x<857 and 674<y<678:row[1]=671.8;fac=.43
 if 682<x<850 and abs(row[1]-488.6)<.02 and abs(x-766)>18:
  fac=max(fac,.74)
 row[2:4]*=fac
print('tree treatment',np.sum(np.any(orig[:,:2]!=T[:,:2],axis=1)),np.sum(orig[:,3]!=T[:,3]))
with open(out/'blocks.bin','wb') as file:
 for part in [np.array([len(v),len(f),len(T)],'<u4'),v,f,c,T]:part.tofile(file)
(out/'groups.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2),'utf8')
# Restore continuous water under the new 87-unit bridge on the V3 synthetic material mask.
mask=np.array(Image.open(D/'water.png'))
mask[(566+220)*3:(592+220)*3,(990+160)*3:(1074+160)*3]=255
Image.fromarray(mask).save(out/'water.png')

