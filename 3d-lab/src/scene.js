import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GEAR } from './catalog.js';
const D=Math.PI/180;
export const normalizeAngle=a=>((Math.round(a/D)%360)+360)%360;
const mix=(a,b,t)=>a+(b-a)*t;
const seedRandom=(s)=>()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
function makeMesh(g,m){const o=new THREE.Mesh(g,m);o.castShadow=true;o.receiveShadow=true;return o;}
export async function createScene(el,{assetBase='./assets/',assetURL=p=>assetBase+p,onProgress=()=>{},onAngle=()=>{},onFPS=()=>{},onFailure=()=>{}}={}){
 const scene=new THREE.Scene(), clock=new THREE.Clock();
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(1.4,window.devicePixelRatio||1));renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.16;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 el.append(renderer.domElement);renderer.domElement.setAttribute('aria-label','3D mannequin, drag or use rotation controls');renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();onFailure()});
 const camera=new THREE.PerspectiveCamera(31,1,.05,130);
 const root=new THREE.Group(); scene.add(root);
 const ambient=new THREE.HemisphereLight(0xe7dfc8,0x403b35,2.35);scene.add(ambient);
 const key=new THREE.DirectionalLight(0xfff0d7,3.2);key.position.set(3.6,6,4.2);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-2.8;key.shadow.camera.right=2.8;key.shadow.camera.top=3;key.shadow.camera.bottom=-2.8;key.shadow.bias=-.00023;key.shadow.normalBias=.015;key.target.position.set(0,.7,0);scene.add(key,key.target);
 const rim=new THREE.DirectionalLight(0xf9ba78,2.3);rim.position.set(-3,2.1,-4);scene.add(rim);
 const fill=new THREE.DirectionalLight(0xc1d5d6,1.4);fill.position.set(-3,2.2,3);scene.add(fill);
 // All scenic geometry is local and independent of the wardrobe.
 const env=new THREE.Group();scene.add(env);
 const sky=new THREE.Mesh(new THREE.SphereGeometry(85,32,24),new THREE.ShaderMaterial({
  side:THREE.BackSide,depthWrite:false,uniforms:{zenith:{value:new THREE.Color('#353f34')},horizon:{value:new THREE.Color('#b29a5c')},sun:{value:new THREE.Color('#f5cf8d')}},
  vertexShader:'varying vec3 vDirection;void main(){vDirection=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 vDirection; uniform vec3 zenith,horizon,sun;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}
  void main(){vec3 dir=normalize(vDirection);float y=dir.y;float h=smoothstep(-.03,.50,y);
   vec3 base=mix(horizon,zenith,h);vec3 sunDir=normalize(vec3(-.43,.17,-1.));
   float a=max(0.,dot(dir,sunDir));float s=smoothstep(.9969,.9974,a);
   float cloud=n(vec2(dir.x*22.+y*3.,y*38.))+n(vec2(dir.x*50.,y*93.))*.38;
   base=mix(base,sun,clamp(pow(a,24.)*.38+s*.60,0.,.95));base=mix(base,zenith,smoothstep(.78,1.13,cloud)*.24);
   gl_FragColor=vec4(base,1.);
   #include <colorspace_fragment>
  }`}));
 env.add(sky);
 const mountains=[];
 const r=seedRandom(4722);
 for(let layer=0;layer<3;layer++){
  const count=46, positions=[],colors=[];const z=-22-layer*9;const base=new THREE.Color(['#787660','#9c997a','#b0aa8c'][layer]);
  let xs=[],ys=[];
  for(let i=0;i<=count;i++){let x=-58+i*116/count;let h=(Math.sin(x*.12+layer*1.3)*.85+Math.cos(x*.23-1.4)*.5+Math.sin(x*.063+2)*.95)+1.8+layer*.65+(r()-.5)*.45;xs.push(x);ys.push(h)}
  for(let i=0;i<count;i++){let verts=[[xs[i],-1,z],[xs[i+1],-1,z],[xs[i],ys[i],z],[xs[i+1],-1,z],[xs[i+1],ys[i+1],z],[xs[i],ys[i],z]];
    for(let j=0;j<6;j++){positions.push(...verts[j]);let c=base.clone().multiplyScalar(.94+r()*.08);colors.push(c.r,c.g,c.b)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();
  const mat=new THREE.MeshBasicMaterial({vertexColors:true,color:0xffffff,side:THREE.DoubleSide});
  const mountain=new THREE.Mesh(g,mat);env.add(mountain);mountains.push(mountain);
 }
 const floorGeo=new THREE.PlaneGeometry(85,75,35,35);floorGeo.rotateX(-Math.PI/2);
 const pa=floorGeo.attributes.position;for(let i=0;i<pa.count;i++){let x=pa.getX(i),z=pa.getZ(i);let d=Math.hypot(x,z);pa.setY(i,(Math.sin(x*.83+z*.43)*.08+Math.cos(z*.68-x*.4)*.075)*Math.min(1,Math.max(0,(d-2))));}floorGeo.computeVertexNormals();
 const floorMat=new THREE.MeshStandardMaterial({color:'#30372b',roughness:1});const floor=new THREE.Mesh(floorGeo,floorMat);floor.receiveShadow=true;floor.position.y=-.043;env.add(floor);
 // Flattened field dais and metallic locator rings.
 const plinthMat=new THREE.MeshStandardMaterial({color:'#262a23',roughness:.93,metalness:.13});
 const base=makeMesh(new THREE.CylinderGeometry(.79,.86,.08,96),plinthMat);base.position.y=-.043;scene.add(base);
 const ringMat=new THREE.MeshBasicMaterial({color:'#c3a665',transparent:true,opacity:.78,side:THREE.DoubleSide});
 function ring(a,b,y,mat){const rr=new THREE.Mesh(new THREE.RingGeometry(a,b,100),mat);rr.rotation.x=-Math.PI/2;rr.position.y=y;scene.add(rr)}
 ring(.711,.72,.002,ringMat);ring(.775,.777,.003,ringMat);
 const markMat=new THREE.MeshBasicMaterial({color:'#bdab77',transparent:true,opacity:.45});
 for(let i=0;i<48;i++){let a=i*Math.PI/24;const g=new THREE.PlaneGeometry(.008,i%6===0?.043:.022);g.rotateX(-Math.PI/2);const tick=new THREE.Mesh(g,markMat);tick.position.set(Math.sin(a)*.749,.004,Math.cos(a)*.749);tick.rotation.y=a;scene.add(tick)}
 const grassG=new THREE.BufferGeometry();grassG.setAttribute('position',new THREE.Float32BufferAttribute([-.007,0,0,.009,0,0,.013,.095,.015,-.006,0,.008,.005,0,.008,-.014,.085,-.014],3));grassG.computeVertexNormals();
 const grassMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,side:THREE.DoubleSide});
 const count=6200,grass=new THREE.InstancedMesh(grassG,grassMat,count);const o=new THREE.Object3D(),gcol=new THREE.Color();
 for(let i=0;i<count;i++){let x=(r()-.5)*22,z=-r()*26+.3; if(Math.hypot(x,z)<1.6){z-=2} o.position.set(x,-.03,z);o.rotation.y=r()*Math.PI*2;let s=.65+r()*1.15;o.scale.set(s,s,s);o.updateMatrix();grass.setMatrixAt(i,o.matrix);gcol.setHSL(.125+r()*.045,.19+r()*.19,.13+r()*.14);grass.setColorAt(i,gcol);}
 grass.instanceMatrix.needsUpdate=true;grass.instanceColor.needsUpdate=true;env.add(grass);
 const motesG=new THREE.BufferGeometry();let p=[];for(let i=0;i<125;i++)p.push((r()-.5)*16,r()*4,-r()*14+.4);
 motesG.setAttribute('position',new THREE.Float32BufferAttribute(p,3));const motes=new THREE.Points(motesG,new THREE.PointsMaterial({color:0xd6b47d,size:.032,transparent:true,opacity:.5,depthWrite:false}));env.add(motes);
 const textureLoader=new THREE.TextureLoader(),loader=new GLTFLoader(),cache={};
 function tex(url,projection=false){if(cache[url])return cache[url];return cache[url]=textureLoader.loadAsync(assetURL(url)).then(t=>{t.colorSpace=THREE.SRGBColorSpace;t.flipY=projection;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return t})}
 const manifest=await fetch(assetURL('models/manifest.json')).then(r=>{if(!r.ok)throw Error('Missing model manifest');return r.json()});
 let finished=0,parts={},bodyMat,matByKey={};
 const colorNeutral=new THREE.Color('#ffffff');
 function material(m,base,front,back){
  const mat=new THREE.MeshStandardMaterial({map:base,metalness:.04,roughness:.82,side:THREE.DoubleSide});
  const u={uTint:{value:new THREE.Color('#ffffff')},uPaint:{value:front? .87:0},uFront:{value:front||base},uBack:{value:back||base},uMin:{value:new THREE.Vector3(...m.bounds.min)},uMax:{value:new THREE.Vector3(...m.bounds.max)},uBody:{value:m.name==='body'?1:0},uRoll:{value:new THREE.Color('#202123')},uTopOn:{value:1},uLowerHide:{value:0},uFootHide:{value:1},uHideArms:{value:0}};
  mat.userData.u=u;mat.customProgramCacheKey=()=>'tr4-material-v6';
  mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLocal; varying vec3 vLocalNormal;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLocal = position; vLocalNormal = normal;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
     varying vec3 vLocal;varying vec3 vLocalNormal;
     uniform vec3 uTint,uMin,uMax,uRoll;
     uniform float uPaint,uBody,uTopOn,uLowerHide,uFootHide,uHideArms;
     uniform sampler2D uFront,uBack;
   `).replace('#include <map_fragment>',`#include <map_fragment>
    vec3 n=normalize(vLocalNormal);
    if(uBody>.5){
      // Cover hidden base geometry inside garments. Keep hands and face visible.
      if(uFootHide>.5 && vLocal.y<.21) discard;
      if(uLowerHide>.5 && vLocal.y<.94 && vLocal.y>.20 && abs(vLocal.x)<.186) discard;
      if(uHideArms>.5 && vLocal.y>.92 && vLocal.y<1.49 && abs(vLocal.x)>.19) discard;
      if(uTopOn>.5 && vLocal.y> .90 && vLocal.y<1.585 && (abs(vLocal.x)<.193 || vLocal.y>1.05)){
        float rib=.89+.11*sin(vLocal.x*330.);
        float shade=.78+dot(diffuseColor.rgb,vec3(.2126,.7152,.0722))*.65;
        diffuseColor.rgb=mix(diffuseColor.rgb,uRoll*shade*rib,smoothstep(.90,.98,vLocal.y)*(1.-smoothstep(1.55,1.60,vLocal.y)));
      }
    } else {
      vec2 xy=clamp((vLocal.xy-uMin.xy)/(uMax.xy-uMin.xy),vec2(.001),vec2(.999));
      vec3 frontColor=texture2D(uFront,xy).rgb, backColor=texture2D(uBack,vec2(1.-xy.x,xy.y)).rgb;
      vec3 paintColor=mix(backColor,frontColor,smoothstep(-.30,.30,n.z));
      float blend=smoothstep(.15,.72,abs(n.z))*uPaint;
      // Original UV colour stays on the sleeves and sides; painted panels follow the mesh.
      diffuseColor.rgb=mix(diffuseColor.rgb,paintColor,blend);
      float baseLuma=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*uTint,1.-smoothstep(.38,.78,baseLuma));
    }`);
  };
  return mat;
 }
 await Promise.all(manifest.map(async m=>{
  const [g,base,front,back]=await Promise.all([loader.loadAsync(assetURL('models/'+m.name+'.glb')),tex('art/'+m.texture+'.jpg'),m.paint?tex('art/'+m.paint+'-front.jpg',true):null,m.paint?tex('art/'+m.paint+'-back.jpg',true):null]);
  const mesh=g.scene.children[0];const mat=material(m,base,front,back);mesh.material=mat;mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);parts[m.name]=mesh;matByKey[m.name]=mat;if(m.name==='body')bodyMat=mat;onProgress(++finished)
 }));
 let targetAngle=0,angle=0,stepped=false,auto=false,autoEnd=0,zoom=0,targetZoom=0,focus=.95,targetFocus=.95,drag=null,raf,disposed=false;
 let targetSky=new THREE.Color('#8b7949'),targetGround=new THREE.Color('#4e5130'),targetRim=new THREE.Color('#f4be81'),targetZenith=new THREE.Color('#2a3c32');
 function applyLook(look,char){
  let eq=look.equipped;
  for(const n of ['parka','coat','cargo','denim'])parts[n].visible=Object.values(eq).includes(n);
  parts.bootL.visible=parts.bootR.visible=eq.feet==='boots';
  const u=bodyMat.userData.u;u.uLowerHide.value=eq.bottom?1:0;u.uFootHide.value=eq.feet?1:0;u.uTopOn.value=eq.top==='roll'?1:0;u.uHideArms.value=eq.outer?1:0;
  u.uRoll.value.set(GEAR.roll.colors[look.colors.roll][1]);
  const tints={parka:[null,'#9b9fb0','#e8c797'],coat:[null,'#8bae86','#777777'],cargo:[null,'#babd88'],denim:[null]};
  for(const [k,values] of Object.entries(tints)){let col=values[look.colors[k]];matByKey[k].userData.u.uTint.value.set(col||'#ffffff');}
  targetSky.set(char.sky);targetGround.set(char.ground);targetRim.set(char.id==='nour'?'#cf8faa':'#f6bc78');targetZenith.set(char.id==='nour'?'#352c3d':'#354334');
 }
 function resize(){let w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 new ResizeObserver(resize).observe(el);resize();
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 function rotateTo(a,step=stepped){auto=false;targetAngle=step?Math.round(a/(60*D))*60*D:a}
 let nFrame=0,lastFPS=0,elapsed=0;
 function render(){
  if(disposed)return;raf=requestAnimationFrame(render);const dt=Math.min(.25,clock.getDelta());elapsed+=dt;
  if(auto){targetAngle+=dt*1.7;if(targetAngle>=autoEnd){targetAngle=autoEnd;auto=false}}
  const display=stepped?Math.round(targetAngle/(60*D))*60*D:targetAngle;
  angle=stepped||reduced?display:mix(angle,display,1-Math.exp(-dt*15));root.rotation.y=angle;
  zoom=mix(zoom,targetZoom,1-Math.exp(-dt*7)); focus=mix(focus,targetFocus,1-Math.exp(-dt*8));
  const distance=4.60-zoom*1.45;camera.position.set(0,focus+.11+zoom*.015,distance);camera.lookAt(0,focus,0);
  const l=1-Math.exp(-dt*2.4);sky.material.uniforms.horizon.value.lerp(targetSky,l);sky.material.uniforms.zenith.value.lerp(targetZenith,l);
  rim.color.lerp(targetRim,l);ringMat.color.lerp(targetRim,l);floorMat.color.lerp(targetGround.clone().multiplyScalar(.66),l);
  for(let i=0;i<mountains.length;i++)mountains[i].material.color.lerp(targetSky.clone().lerp(new THREE.Color(i===0?'#656663':'#c4c0b6'),.51),l);
  grassMat.color.lerp(targetGround.clone().lerp(colorNeutral,.24),l);motes.position.y=Math.sin(elapsed*.2)*.12;motes.rotation.y=elapsed*.004;
  renderer.render(scene,camera);onAngle(normalizeAngle(-angle));nFrame++;if(elapsed-lastFPS>1){onFPS(Math.round(nFrame/(elapsed-lastFPS)),renderer.info.render.triangles);nFrame=0;lastFPS=elapsed;}
 }
 function pointerDown(e){if(e.button!==0)return;if(e.pointerType==='touch'){drag={x:e.clientX,y:e.clientY,a:targetAngle,id:e.pointerId,touch:true,active:false};return}drag={x:e.clientX,y:e.clientY,a:targetAngle,id:e.pointerId,active:true};renderer.domElement.setPointerCapture(e.pointerId);auto=false}
 function pointerMove(e){if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(drag.touch&&!drag.active){if(Math.abs(dy)>Math.abs(dx)+8){drag=null;return}if(Math.abs(dx)<7)return;drag.active=true;auto=false;renderer.domElement.setPointerCapture(e.pointerId)}if(drag.active){targetAngle=drag.a+dx*.010;auto=false}}
 function pointerUp(e){if(drag?.id!==e.pointerId)return;if(stepped)targetAngle=Math.round(targetAngle/(60*D))*60*D;drag=null}
 renderer.domElement.addEventListener('pointerdown',pointerDown);renderer.domElement.addEventListener('pointermove',pointerMove);renderer.domElement.addEventListener('pointerup',pointerUp);renderer.domElement.addEventListener('pointercancel',pointerUp);
  render();
 return {applyLook,rotateBy:deg=>rotateTo(targetAngle-deg*D),spin:()=>{auto=!auto;autoEnd=targetAngle+Math.PI*2},inspect:y=>{targetZoom=1;targetFocus=y??1.20},full:()=>{targetZoom=0;targetFocus=.95},setStepped:v=>{stepped=v;rotateTo(targetAngle,v)},reset:()=>{auto=false;targetAngle=0;targetZoom=0;targetFocus=.95},getState:()=>({angle:normalizeAngle(-angle),targetAngle:normalizeAngle(-targetAngle),stepped,zoom:targetZoom,visible:Object.fromEntries(Object.entries(parts).map(([n,o])=>[n,o.visible]))}),dispose:()=>{disposed=true;cancelAnimationFrame(raf);renderer.dispose()}};
}
