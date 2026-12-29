import fs from 'node:fs';
import path from 'node:path';
import { MeshoptSimplifier } from 'meshoptimizer';
const root = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const raw = path.join(root,'assets/raw'), out=path.join(root,'assets/models');
await MeshoptSimplifier.ready;
function align(n){return (n+3)&~3;}
function arrayFile(file,Ctor){let b=fs.readFileSync(file);return new Ctor(b.buffer,b.byteOffset,b.byteLength/Ctor.BYTES_PER_ELEMENT).slice();}
function writeGLB(name,verts,indices,meta){
 const data=[],views=[],accessors=[];let size=0;
 function view(arr,target){let b=Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength);const idx=views.length;views.push({buffer:0,byteOffset:size,byteLength:b.length,target});data.push(b,Buffer.alloc(align(b.length)-b.length));size+=align(b.length);return idx;}
 const v=verts.length/8, positions=new Float32Array(v*3), normals=new Float32Array(v*3), uvs=new Float32Array(v*2);
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<v;i++){for(let j=0;j<3;j++){let n=verts[i*8+j];positions[i*3+j]=n;min[j]=Math.min(min[j],n);max[j]=Math.max(max[j],n);normals[i*3+j]=verts[i*8+3+j];}uvs[i*2]=verts[i*8+6];uvs[i*2+1]=verts[i*8+7]}
 accessors.push({bufferView:view(positions,34962),componentType:5126,count:v,type:'VEC3',min,max});
 accessors.push({bufferView:view(normals,34962),componentType:5126,count:v,type:'VEC3'});
 accessors.push({bufferView:view(uvs,34962),componentType:5126,count:v,type:'VEC2'});
 const ind=v<=65535?Uint16Array.from(indices):indices;
 accessors.push({bufferView:view(ind,34963),componentType:ind.BYTES_PER_ELEMENT===2?5123:5125,count:ind.length,type:'SCALAR'});
 const doc={asset:{version:'2.0',generator:'TR4VELERZ asset preparation'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0,name}],meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1,TEXCOORD_0:2},indices:3}]}],accessors,bufferViews:views,buffers:[{byteLength:size}]};
 const str=JSON.stringify(doc),json=Buffer.alloc(align(Buffer.byteLength(str)),32);json.write(str);
 const header=Buffer.alloc(20);header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(20+json.length+8+size,8);header.writeUInt32LE(json.length,12);header.writeUInt32LE(0x4e4f534a,16);
 const bin=Buffer.alloc(8);bin.writeUInt32LE(size);bin.writeUInt32LE(0x004e4942,4);
 const glb=Buffer.concat([header,json,bin,...data]);fs.writeFileSync(path.join(out,name+'.glb'),glb);return {name,triangles:indices.length/3,vertices:v,bytes:glb.length,texture:meta.texture,bounds:{min,max},paint:meta.paint};
}
const manifest=[];
for(const file of fs.readdirSync(raw).filter(n=>n.endsWith('.json'))){
 const meta=JSON.parse(fs.readFileSync(path.join(raw,file),'utf8')),name=meta.name;
 const verts=arrayFile(path.join(raw,name+'.vertices'),Float32Array), idx=arrayFile(path.join(raw,name+'.indices'),Uint32Array), n=verts.length/8;
 let pos=new Float32Array(n*3), attr=new Float32Array(n*5);
 for(let j=0;j<n;j++){pos.set(verts.subarray(j*8,j*8+3),j*3); attr.set(verts.subarray(j*8+3,j*8+8),j*5)}
 const [simp,err]=MeshoptSimplifier.simplifyWithAttributes(idx,pos,3,attr,5,[.025,.025,.025,.22,.22],null,meta.target*3,.017,['Permissive','Regularize']);
 const [remap,count]=MeshoptSimplifier.compactMesh(simp);
 const target=new Float32Array(count*8);
 for(let old=0;old<n;old++){const j=remap[old]; if(j!==0xffffffff)target.set(verts.subarray(old*8,old*8+8),j*8)}
 const m=writeGLB(name,target,simp,meta);manifest.push(m);console.log(name,m.triangles,m.vertices,Math.round(m.bytes/1024)+' KB','error',err.toFixed(5));
}
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
