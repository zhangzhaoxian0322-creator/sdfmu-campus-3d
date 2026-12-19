import math,random as rand,numpy as np
from math import sin,cos,pi,hypot,atan2
def ring(x,y,a,b=None,n=40):return [(x+cos(2*pi*i/n)*a,y+sin(2*pi*i/n)*(b or a)) for i in range(n)]
def tint(c,s):return tuple(int(max(0,min(255,t*s))) for t in c)
lawn=(121,138,82);stone=(176,170,158);walk=(190,185,171);tarmac=(96,98,99);land=(90,110,57);sand=(156,136,101);parking=[]
# 3D mesh batches with indexed faces and flat surface colours
vs=[];fs=[];cs=[];ms=[]
def build(v,f,c,m=0):
 i=len(vs);vs.extend(v)
 for face in f:
  for j in range(1,len(face)-1):
   fs.append([i+face[0],i+face[j],i+face[j+1]]);cs.append(c);ms.append(m)
def extrusion(P,z,t,c,m=0,base=False):
 # top in Blender is +z, y is negated on export
 if sum(a*d-b*e for (a,b),(e,d) in zip(P,P[1:]+P[:1]))>0:P=P[::-1]
 n=len(P)
 v=[(x,y,u) for u in (z,z+t) for x,y in P]
 f=[(j,(j+1)%n,(j+1)%n+n,j+n) for j in range(n)]+[tuple(range(n,n*2))]
 if base:f.append(tuple(reversed(range(n))))
 build(v,f,c,m)
def corners(x,y,a,b,rot=0):return [(x+i*cos(rot)-j*sin(rot),y+i*sin(rot)+j*cos(rot)) for i,j in [(-a/2,-b/2),(a/2,-b/2),(a/2,b/2),(-a/2,b/2)]]
def box(x,y,z,a,b,t,c,rot=0,m=0):extrusion(corners(x,y,a,b,rot),z,t,c,m,z>.1)
def rod(A,B,d,c,m=0):
 x,y,z=A;p,q,r=B
 v=np.array([p-x,q-y,r-z],float);v/=np.linalg.norm(v)
 u=np.cross(v,[0,0,1] if abs(v[2])<.9 else [0,1,0]);u/=np.linalg.norm(u);w=np.cross(v,u)
 build([(np.array(o)+d*(i*u+j*w)*.5).tolist() for o in (A,B) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]],[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)],c,m)
def cyl(x,y,z,r,t,c,n=16,m=0):extrusion(ring(x,y,r,n=n),z,t,c,m)
