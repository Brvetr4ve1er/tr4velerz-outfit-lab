import { CHARACTERS, SLOTS, GEAR, FAMILIES, defaultLook,validateLook,locale,copy } from './catalog.js';
import {createScene} from './scene.js';
const $=id=>document.getElementById(id);
const assetBase='./assets/';
const assetURL=p=>window.__TR4_ASSETS?.[p]||assetBase+p;
let scene=null,look=defaultLook(CHARACTERS[0]),lang='en',selectedGear='parka',tab='gear',zoomed=false,stepped=false,toastTimer,previewCharacter=null;
const STORAGE='tr4-v2-looks';
function stored(){try{let x=JSON.parse(localStorage.getItem(STORAGE)||'[]');return Array.isArray(x)?x.filter(x=>validateLook(x.look)&&typeof x.key==='string').slice(0,12):[]}catch{return []}}
function setStored(x){try{localStorage.setItem(STORAGE,JSON.stringify(x));return true}catch{return false}}
let saved=stored();
function t(k){return locale[lang]?.[k]||locale.en[k]||k}
function txt(el,text){el.textContent=text}
function nameOf(k,long=false){return lang==='en'?(long?GEAR[k].name:GEAR[k].short):copy[k][lang][0]}
function noteOf(k){return lang==='en'?GEAR[k].note:copy[k][lang][1]}
function activeCharacter(){return CHARACTERS.find(c=>c.id===look.character)}
function thumb(n){return assetURL('art/thumb-'+n+'.webp')}
function colorTriplet(hex){return hex.match(/[\da-f]{2}/gi).map(c=>parseInt(c,16)).join(',')}
function translate(){document.documentElement.lang=lang;for(const e of document.querySelectorAll('[data-t]'))e.textContent=t(e.dataset.t);document.querySelector('.gear-panel').dir=lang==='ar'?'rtl':'ltr';document.querySelector('.roster-panel').dir=lang==='ar'?'rtl':'ltr'}
function toast(msg){txt($('toast'),msg);$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2300)}
function stageIdentity(){const ch=previewCharacter||activeCharacter();const c=CHARACTERS.indexOf(ch)+1;const num=String(c).padStart(2,'0');document.documentElement.style.setProperty('--accent',activeCharacter().accent);document.documentElement.style.setProperty('--accent-rgb',colorTriplet(activeCharacter().accent));txt($('chapter'),num);txt($('loadoutId'),num);txt($('worldName'),ch.world.toUpperCase());txt($('characterClass'),ch.title.toUpperCase()+' / '+num);txt($('characterName'),ch.name);txt($('characterQuote'),ch.quote||t('preview'));}
function renderRoster(){
 let frag=document.createDocumentFragment(); CHARACTERS.forEach((c,i)=>{
  const b=document.createElement('button'); b.className='character '+(c.available?'available':'')+((previewCharacter?.id||look.character)===c.id?' active':'');b.dataset.character=c.id;b.setAttribute('aria-pressed',String((previewCharacter?.id||look.character)===c.id));
  const img=document.createElement('img');img.src=assetURL('portraits/'+c.id+'.jpg');img.alt='';img.loading='lazy';
  const info=document.createElement('div');let strong=document.createElement('b');strong.textContent=c.name;let sm=document.createElement('small');sm.textContent=c.available?c.world:t('unavailable');info.append(strong,sm);let chapter=document.createElement('span');chapter.className='chapter';chapter.textContent=String(i+1).padStart(2,'0');b.append(img,info,chapter);b.addEventListener('click',()=>selectCharacter(c));frag.append(b)
 });$('roster').replaceChildren(frag)
}
function selectCharacter(c){
 if(!c.available){previewCharacter=c;const fallback=$('stageError');fallback.hidden=false;fallback.querySelector('h2').textContent=c.name;fallback.querySelector('p').textContent=t('preview');$('fallback').src=assetURL('portraits/'+c.id+'.jpg');$('stashBtn').disabled=false;update();return}
 previewCharacter=null;if(scene)$('stageError').hidden=true;look=defaultLook(c);selectedGear=look.equipped.outer;zoomed=false;scene?.reset();tab='gear';update();
}
function renderGear(){
 const container=$('gearContent');let sections=[];
 for(const slot of SLOTS){
  const div=document.createElement('div');div.className='gear-group';
  const title=document.createElement('div');title.className='slot-title';const titleText=document.createElement('span');titleText.textContent=t(slot);const removal=document.createElement('button');removal.textContent=t('remove');removal.disabled=!!previewCharacter||look.equipped[slot]===null;removal.setAttribute('aria-label',t('remove')+' '+t(slot));removal.addEventListener('click',()=>{look.equipped[slot]=null;update()});title.append(titleText,removal);div.append(title);
  const items=document.createElement('div');items.className='items'+(FAMILIES[slot].length===1?' single':'');
  for(const k of FAMILIES[slot]){
   const item=GEAR[k],b=document.createElement('button');b.className='item'+(look.equipped[slot]===k?' active':'')+(FAMILIES[slot].length===1?' singleItem':'');b.dataset.gear=k;b.disabled=!!previewCharacter;b.setAttribute('aria-pressed',String(look.equipped[slot]===k));const im=document.createElement('img');im.src=thumb(k);im.alt='';const title=document.createElement('span');title.className='item-name';title.textContent=nameOf(k);title.append(document.createElement('i'));b.append(im,title);b.addEventListener('click',()=>{look.equipped[slot]=k;selectedGear=k;previewCharacter=null;if(scene)$('stageError').hidden=true;update();});items.append(b)
  }div.append(items);
  if(look.equipped[slot]&&GEAR[look.equipped[slot]].colors.length>1){const key=look.equipped[slot],sw=document.createElement('div');sw.className='swatches';for(const [i,[label,color]] of GEAR[key].colors.entries()){const b=document.createElement('button');b.className='swatch'+(look.colors[key]===i?' active':'');b.style.backgroundColor=color;b.title=label;b.setAttribute('aria-label',nameOf(key)+' '+label);b.setAttribute('aria-pressed',String(look.colors[key]===i));b.dataset.swatch=key+':'+i;b.disabled=!!previewCharacter;b.onclick=()=>{look.colors[key]=i;selectedGear=key;update()};sw.append(b)}div.append(sw)}
  sections.push(div);
 }
 container.replaceChildren(...sections);txt($('selectedCount'),String(Object.values(look.equipped).filter(Boolean).length).padStart(2,'0')+' '+t('equipped'));
}
function renderDetails(){const k=selectedGear||'parka',gear=GEAR[k],div=$('detailsContent');
 div.innerHTML='<img class="detail-photo" alt=""><h3 class="detail-name"></h3><p class="detail-copy"></p><div class="detail-meta"><div><span></span><strong></strong></div><div><span></span><strong></strong></div></div><button class="primary" id="detailInspect"></button>';
 div.querySelector('img').src=thumb(k);txt(div.querySelector('h3'),nameOf(k,true));txt(div.querySelector('p'),noteOf(k));let labels=div.querySelectorAll('.detail-meta span'),vals=div.querySelectorAll('.detail-meta strong');txt(labels[0],t('detailRole'));txt(vals[0],gear.world);txt(labels[1],t('detailStatus'));txt(vals[1],gear.sellable?t('status'):t('feet'));txt($('detailInspect'),t('inspect'));$('detailInspect').onclick=()=>{zoomed=true;scene?.inspect(gear.slot==='outer'?1.25:gear.slot==='bottom'?.60:gear.slot==='feet'?.20:1.36);$('zoom').classList.add('active')};
}
function switchTab(v){tab=v;$('gearTab').setAttribute('aria-selected',String(v==='gear'));$('detailsTab').setAttribute('aria-selected',String(v==='details'));$('gearContent').hidden=v!=='gear';$('detailsContent').hidden=v!=='details';if(v==='details')renderDetails()}
function update(){
 $('saveLook').disabled=!!previewCharacter; for(const id of ['previous','next','spin','zoom','motion'])$(id).disabled=!!previewCharacter;
 translate();stageIdentity();renderRoster();renderGear();switchTab(tab);scene?.applyLook(look,activeCharacter());txt($('stashCount'),saved.length);$('zoom').classList.toggle('active',zoomed);$('motion').textContent=stepped?'6 FRAME':'SMOOTH';
}
function renderStash(){const wrap=$('stashList');wrap.replaceChildren();if(!saved.length){let p=document.createElement('p');p.className='note';p.textContent=t('noLooks');wrap.append(p);return}for(const item of saved){const c=CHARACTERS.find(c=>c.id===item.look.character),row=document.createElement('div');row.className='saved-row';const info=document.createElement('div'),title=document.createElement('strong'),desc=document.createElement('p');title.textContent=c.name+' / '+c.world;desc.textContent=Object.values(item.look.equipped).filter(Boolean).map(k=>nameOf(k)).join(' · ');info.append(title,desc);const controls=document.createElement('div');controls.className='saved-controls';let restore=document.createElement('button'),remove=document.createElement('button');restore.textContent=t('restore');restore.onclick=()=>{look=structuredClone(item.look);previewCharacter=null;selectedGear=look.equipped.outer||look.equipped.bottom||'parka';if(scene)$('stageError').hidden=true;scene?.reset();zoomed=false;update();$('stashDialog').close()};remove.className='remove';remove.textContent='×';remove.setAttribute('aria-label',t('remove')+' '+c.name);remove.onclick=()=>{let next=saved.filter(x=>x.key!==item.key);if(setStored(next)){saved=next;renderStash();update()}};controls.append(restore,remove);row.append(info,controls);wrap.append(row)}}
$('language').onchange=e=>{lang=e.target.value;update();if($('stashDialog').open)renderStash()};
$('previous').onclick=()=>scene?.rotateBy(-60);$('next').onclick=()=>scene?.rotateBy(60);$('spin').onclick=()=>scene?.spin();$('zoom').onclick=()=>{zoomed=!zoomed;zoomed?scene?.inspect(1.18):scene?.full();$('zoom').classList.toggle('active',zoomed)};$('motion').onclick=()=>{stepped=!stepped;scene?.setStepped(stepped);txt($('motion'),stepped?'6 FRAME':'SMOOTH')};$('reset').onclick=()=>{scene?.reset();zoomed=false;look=defaultLook(activeCharacter());selectedGear=look.equipped.outer;previewCharacter=null;if(scene)$('stageError').hidden=true;update()};$('gearTab').onclick=()=>switchTab('gear');$('detailsTab').onclick=()=>switchTab('details');
$('saveLook').onclick=()=>{const item={key:String(Date.now())+'-'+Math.random().toString(16).slice(2),look:structuredClone(look)};let next=[item,...saved].slice(0,12);if(!setStored(next)){toast('Storage is unavailable');return}saved=next;txt($('stashCount'),saved.length);toast(t('saved'))};
$('stashBtn').onclick=()=>{renderStash();$('stashDialog').showModal()};$('closeStash').onclick=()=>$('stashDialog').close();$('stashDialog').addEventListener('click',e=>{if(e.target===$('stashDialog'))$('stashDialog').close()});
document.querySelector('.stage').tabIndex=0;document.querySelector('.stage').addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();scene?.rotateBy(e.key==='ArrowLeft'?-60:60)}});
function fail(e){if(e)console.error(e);$('loading').hidden=true;$('stageError').hidden=false;$('stageError').querySelector('h2').textContent='3D preview unavailable';$('stageError').querySelector('p').textContent='Showing the character art. Your saved loadouts remain available.';$('fallback').src=assetURL('portraits/'+look.character+'.jpg');txt($('rendererStatus'),'ILLUSTRATED PREVIEW');txt($('performance'),'3D UNAVAILABLE');}
update();
try{
 scene=await createScene($('stageScene'),{assetBase,assetURL,onProgress:n=>$('loadProgress').value=n,onAngle:a=>txt($('degrees'),String(a).padStart(3,'0')+'°'),onFPS:(fps,tris)=>{txt($('performance'),fps+' FPS / '+Math.round(tris/1000)+'K TRI')},onFailure:()=>fail()});
 scene.applyLook(look,activeCharacter());$('loading').hidden=true;txt($('rendererStatus'),'3D • INTERACTIVE');
}catch(e){fail(e)}
// Exposed only to local smoke harness, contains no user information or network actions.
if(new URLSearchParams(location.search).has('test'))window.__lab={get look(){return structuredClone(look)},get scene(){return scene?.getState()},get ready(){return !!scene}};
