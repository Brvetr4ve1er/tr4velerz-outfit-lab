import struct,json,numpy as np
from PIL import Image,ImageDraw
from pathlib import Path
def load(path):
 b=path.read_bytes(); n=struct.unpack_from('<I',b,12)[0]; doc=json.loads(b[20:20+n]); buf=memoryview(b)[28+n:]
 def arr(i):
  a=doc['accessors'][i]; v=doc['bufferViews'][a['bufferView']]; typ={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']]; cols={'VEC2':2,'VEC3':3,'SCALAR':1}[a['type']]
  return np.frombuffer(buf,dtype=typ,count=a['count']*cols,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,cols).copy()
 pr=doc['meshes'][0]['primitives'][0]
 p=arr(pr['attributes']['POSITION']); p=p[:,[0,2,1]]*[1,-1,1] # from z up via +90 around x
 uv=arr(pr['attributes']['TEXCOORD_0'])
 v=doc['bufferViews'][doc['images'][0]['bufferView']]; start=v.get('byteOffset',0); im=Image.open(__import__('io').BytesIO(buf[start:start+v['byteLength']])).convert('RGB')
 return p,uv,arr(pr['indices']).reshape(-1,3),im,doc
if __name__=='__main__':
 out=Image.new('RGB',(1350,900),'#dedbd1'); d=ImageDraw.Draw(out)
 for i,n in enumerate(['body','parka','garment-sheet']):
  p,uv,f,im,doc=load(Path('source/'+n+'-original.glb'))
  print(n,p.min(0),p.max(0),len(p),len(f),im.size,doc['nodes'])
  colors=np.array(im)[np.clip((uv[:,1]*(im.height-1)).astype(int),0,im.height-1),np.clip((uv[:,0]*(im.width-1)).astype(int),0,im.width-1)]
  for j,(hor,depth) in enumerate([(0,2),(2,0)]):
   w,h=435,420; origin=(i*450+6,j*450+27)
   scale=min((w-10)/np.ptp(p[:,hor]),(h-10)/np.ptp(p[:,1])); pts=np.round(np.stack([(p[:,hor]-np.mean([p[:,hor].min(),p[:,hor].max()]))*scale+w/2,(p[:,1].max()-p[:,1])*scale+7],axis=1)).astype(int)
   if hor==2: pts[:,0]=w-pts[:,0]-1
   z=p[:,depth]
   if j: z=-z
   ids=np.argsort(z)
   canvas=np.full((h,w,3),[222,219,209],np.uint8)
   for dx,dy in [(0,0),(1,0),(0,1),(1,1),(-1,0),(0,-1)]:
    x=np.clip(pts[ids,0]+dx,0,w-1); y=np.clip(pts[ids,1]+dy,0,h-1); canvas[y,x]=colors[ids]
   out.paste(Image.fromarray(canvas),origin); d.text((origin[0]+5,origin[1]-16),f'{n} - {"front +Z" if j==0 else "side -X"}',fill='black')
 out.save('source/projection.jpg',quality=90)
