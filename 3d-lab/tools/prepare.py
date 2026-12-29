"""Extract the independently wearable meshes from the original Hunyuan GLBs.
Source downloads live in source/ (ignored). Inputs are not modified."""
from pathlib import Path
import numpy as np, json, struct, io, sys
from PIL import Image, ImageOps, ImageFilter
from scipy.ndimage import distance_transform_edt
sys.path.insert(0,str(Path(__file__).resolve().parent.parent))
from inspect_models import load
ROOT=Path(__file__).resolve().parent.parent
SOURCE=ROOT/'source'; RAW=ROOT/'assets/raw'; ART=ROOT/'assets/art'
RAW.mkdir(parents=True,exist_ok=True); ART.mkdir(parents=True,exist_ok=True)
def normal(p,f):
 n=np.zeros_like(p)
 v=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]])
 for axis in range(3): np.add.at(n, f[:,axis],v)
 return n/np.maximum(1e-10,np.linalg.norm(n,axis=1)[:,None])
def bounds(p): return np.stack((p.min(0),p.max(0))).tolist()
def normalize(p, scale, base, center=True):
 p=p.copy()
 if center: p[:,0]-=(p[:,0].min()+p[:,0].max())/2
 p[:,1]-=p[:,1].min()
 p[:,2]-=(p[:,2].min()+p[:,2].max())/2
 return p*np.array(scale)+np.array(base)
def output(name,p,uv,f,target,texture,paint=None):
 # Compact vertices by selected triangles. Position welding retains UV seams.
 unique, f=np.unique(f.reshape(-1),return_inverse=True); p=p[unique]; uv=uv[unique]; f=f.reshape(-1,3)
 n=normal(p,f)
 arr=np.column_stack((p,n,uv)).astype('<f4'); arr.tofile(RAW/(name+'.vertices')); f.astype('<u4').tofile(RAW/(name+'.indices'))
 d={'name':name,'vertices':len(p),'triangles':len(f),'target':target,'texture':texture,'bounds':bounds(p),'paint':paint}
 (RAW/(name+'.json')).write_text(json.dumps(d))
 print(name,len(p),len(f),np.round(p.min(0),3),np.round(p.max(0),3))
def save_texture(im,name,size):
 im.thumbnail((size,size),Image.Resampling.LANCZOS); im.save(ART/(name+'.jpg'),quality=88,subsampling=0,optimize=True)
def make_paint(name,file,crops):
 im=Image.open(SOURCE/(file+'.img')).convert('RGB')
 for lab,(a,b) in crops.items():
  crop=im.crop((int(a*im.width),0,int(b*im.width),im.height))
  rgb=np.array(crop); mask=(rgb.min(2)<218)&((rgb.max(2)-rgb.min(2)>6)|(rgb.mean(2)<190))
  yy,xx=np.where(mask); box=(max(0,xx.min()-2),max(0,yy.min()-2),min(crop.width,xx.max()+3),min(crop.height,yy.max()+3))
  rgb=np.array(crop.crop(box)); mask=(rgb.min(2)<228)&((rgb.max(2)-rgb.min(2)>5)|(rgb.mean(2)<200))
  # Extend artwork outside its silhouette so projection does not produce bleached edges.
  ids=distance_transform_edt(~mask,return_distances=False,return_indices=True)
  filled=rgb[ids[0],ids[1]]
  pic=Image.fromarray(filled); pic.thumbnail((768,1024),Image.Resampling.LANCZOS)
  pic.save(ART/(name+'-'+lab+'.jpg'),quality=91,subsampling=0,optimize=True)
  print('paint',name,lab,box,pic.size)
body=load(SOURCE/'body-original.glb')
p,uv,f,im,_=body
scale=1.78/p[:,1].max(); p=p*scale; p[:,1]+=.055
# Reuse the real UV map. The mannequin's roll-neck is coloured at runtime.
save_texture(im,'body',1024); output('body',p,uv,f,36000,'body')
p,uv,f,im,_=load(SOURCE/'parka-original.glb')
save_texture(im,'parka',1024)
# Hood top at shoulder/neck, drawstring at lower thigh; sleeves fit over the relaxed hands.
p=normalize(p,(1.00,.97,.84),(0,.57,-.002))
# Narrow the hem and slightly broaden the shoulders/upper sleeve; preserve the hood.
output('parka',p,uv,f,32500,'parka','parka')
p,uv,f,im,_=load(SOURCE/'garment-sheet-original.glb'); save_texture(im,'sheet',1536)
fc=p[f,0].mean(1)
slots={'coat':(-1,-.185),'cargo':(-.185,.06),'denim':(.06,.30),'bootL':(.30,.49),'bootR':(.49,1)}
for n,(lo,hi) in slots.items():
 faces=f[(fc>lo)&(fc<=hi)]; u=np.unique(faces); pts=p[u]; f2=np.searchsorted(u,faces)
 if n=='coat':
  fit=normalize(pts,(.566/np.ptp(pts[:,0]),1.03/np.ptp(pts[:,1]),.295/np.ptp(pts[:,2])),(0,.56,.001))
 elif n in ('cargo','denim'):
  fit=normalize(pts,((.375 if n=='cargo' else .39)/np.ptp(pts[:,0]),.88/np.ptp(pts[:,1]),(.245 if n=='cargo' else .235)/np.ptp(pts[:,2])),(0,.12,-.005))
  # Follow the slight posterior shift in the standing mannequin's lower legs.
  fit[:,2]-=.035*np.clip((.75-fit[:,1])/.6,0,1)
 else:
  # Each boot is a separate real mesh. Position under the corresponding leg.
  fit=normalize(pts,(.154/np.ptp(pts[:,0]),.29/np.ptp(pts[:,1]),.315/np.ptp(pts[:,2])),(-.128 if n=='bootL' else .128,0,.035))
 output(n,fit,uv[u],f2,24000 if n=='coat' else 18000 if n in ('cargo','denim') else 8500,'sheet',n if n in ('coat','cargo','denim') else None)
make_paint('parka','parka-art',{'front':(0,.5),'back':(.5,1)})
make_paint('coat','coat-art',{'front':(0,.5),'back':(.5,1)})
make_paint('cargo','trousers-art',{'front':(0,.25),'back':(.25,.5)})
make_paint('denim','trousers-art',{'front':(.5,.75),'back':(.75,1)})
# Compact character portraits from the original full-body art, tightly cropped to head/chest.
for name in ('idir','nour','yanis','tiziri','massi','amar'):
 im=Image.open(SOURCE/(name+'.img')).convert('RGB'); im.crop((int(im.width*.25),0,int(im.width*.75),int(im.height*.42))).resize((300,460),Image.Resampling.LANCZOS).save(ROOT/'assets/portraits'/(name+'.jpg'),quality=92,optimize=True)
