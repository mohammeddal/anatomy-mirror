import {parseLesson} from './challenges.js'
import * as T from './lib/three.js'
import {load,specimen,names,style,lookup,regionShape} from './geometry.js'
import {texts,layers,views,parts} from './data.js'
import {icon,decorate} from './icons.js'

const $=id=>document.getElementById(id),$$=s=>[...document.querySelectorAll(s)],root=document.documentElement
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x)),choices=Object.keys(layers)
const url=new URLSearchParams(location.search)
let en=(url.get('lang')||localStorage.getItem('language'))==='en'?1:0
let light=localStorage.getItem('paper')==='1',key=choices.includes(url.get('layer'))?url.get('layer'):'split'
const isVessel=k=>k==='veins'||k==='arteries'
let together=url.get('both')==='1'&&isVessel(key)
const merged=()=>together&&isVessel(key)&&!model
let pair=['bones','muscles'],fraction=.5,ctx=true,model=null,view='upper',showTags=true,print=false,spin=false
let serial=0,loading=false,hasGL=true,ready=false,fbTimer,lang=()=>en?'en':'ar'
const t=k=>texts[k]?.[en]||k,label=k=>layers[k][en],ar=()=>!en
const named=(key,p)=>parts[key]?.find(row=>row[1].toLowerCase()===p.name.toLowerCase())||parts[key]?.find(row=>row[2].test(p.name))
const englishPart=p=>p.name.replace(/\.l$/,' (left)').replace(/\.r$/,' (right)').replaceAll('*','').replace(/finger of foot/gi,'toe')
const titleOf=(key,p)=>named(key,p)?.[en]||englishPart(p)
const container=$('viewer'),canvas=$('model')
const cache={},meshes={},scene=new T.Scene(),stage=new T.Group(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,10)
scene.add(stage);cam.position.z=4
let w=1,h=1,dpr=1,renderer,queued=false,last=performance.now()
const target=new T.Vector3(),center=new T.Vector3(),position=new T.Vector3()
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let rx=0,ry=0,ax=0,ay=0,zoom=1,span=.74,destSpan=.74,offsetX=0,offsetY=0,initial=false
let original=null,active=[],primary=[],anchors=[],detailMeshes=[],showCardiac=true
const cardiacParts={
 arteries:/coronary artery|circumflex artery of heart|interventricular artery|ascending aorta|aortic arch|pulmonary trunk|^(left|right) pulmonary artery$/i,
 veins:/cardiac vein|vein of left ventricle|coronary sinus|superior vena cava|pulmonary vein/i
}
const heartLabels={organs:[15,16,13,14],arteries:[0,8,9,6,7],veins:[1,7,8]}

decorate(document)
try{
 renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
 renderer.setClearColor(0,0)
}catch(e){hasGL=false}
function message(s,temporary=true){
 $('feedback').hidden=false;$('feedback').textContent=s;clearTimeout(fbTimer)
 if(temporary)fbTimer=setTimeout(()=>$('feedback').hidden=true,3300)
}
function updateLink(){
 const detail=model?.key==='organs'?parts.organs.findIndex(a=>model.items.every(p=>a[2].test(p.name))):-1
 const lesson=['heart','lungs','stomach','liver','kidneys','spleen','trachea','pancreas','intestines','gallbladder','esophagus'][detail]
 const layer=merged()?'vascular':lesson||model?.key||(key==='split'?'dual':key)
 const mk=(which)=>'mirror/?lang='+lang()+'&layer='+layer+(which?'&quiz=1':'')
 $('toMirror').href=$('camera').href=mk(false);$('toQuiz').href=mk(true)
}
function lessonURL(code){
 const next=new URL($('toQuiz').href);next.searchParams.set('challenge',code)
 return next.href
}
function replaceOptions(id,items,value,fn){
 $(id).replaceChildren(...items.map(k=>new Option(fn(k),k,k===value,k===value)))
}
function aria(id,txt){$(id).title=txt;$(id).setAttribute('aria-label',txt)}
function localize(){
 root.lang=lang();root.dir=en?'ltr':'rtl';$('lang').textContent=en?'العربية':'EN';$('lang').lang=en?'ar':'en'
 $$('[data-t]').forEach(el=>el.textContent=t(el.dataset.t))
 $$('[data-label]').forEach(el=>{el.setAttribute('aria-label',t(el.dataset.label));el.title=t(el.dataset.label)})
 $('words').placeholder=t('search');$('words').dir=root.dir
 $('studio').setAttribute('aria-label',t('title'))
 for(const id of ['left','right'])replaceOptions(id,names,pair[id==='left'?0:1],label)
 $('systems').replaceChildren()
 for(const k of choices){
  const b=document.createElement('button');b.dataset.system=k;b.innerHTML='<img alt="" src="thumb/'+k+'.png"><span>'+label(k)+'</span>'
  b.onclick=()=>{together=false;activate(k);if(matchMedia('(max-width:950px)').matches)b.scrollIntoView({block:'nearest',inline:'center',behavior:reduced.matches?'instant':'smooth'})}
  $('systems').append(b)
 }
 refresh()
}
const contextual=['veins','arteries','joints','nerves','organs','lymph']
function permitted(k){
 if(k==='organs')return ['torso','chest','belly','hip']
 if(k==='split'&&pair.includes('organs'))return ['torso','chest','belly','hip','full']
 if(k==='lymph')return ['upper','full','head','chest','belly','hip','knee','legs','torso']
 return Object.keys(views)
}
function validView(k,v){return permitted(k).includes(v)?v:permitted(k)[0]}
function revealLayer(){
 if(!matchMedia('(max-width:950px)').matches)return
 const current=$('systems').querySelector('[aria-pressed=true]')
 if(!current)return
 const r=current.getBoundingClientRect(),parent=$('systems').getBoundingClientRect()
 if(r.left<parent.left||r.right>parent.right)$('systems').scrollBy({left:r.left+r.width/2-parent.left-parent.width/2,behavior:'instant'})
}
function refresh(){
 root.classList.toggle('light',light);$('theme').innerHTML=icon(light?'moon':'sun')
 const layer=layers[key]
 for (const el of $$('#systems button'))el.setAttribute('aria-pressed',el.dataset.system===key)
 $('plate').textContent=String(choices.indexOf(key)+1).padStart(2,'0')+'   /   '+(merged()?'VESSELS':key==='split'?'CUTAWAY':layers[key][1].toUpperCase())
 $('layerTitle').textContent=merged()?(en?'Blood vessels':'الأوعية الدموية'):model?model.title():layer[2+en]
 $('layerTitle').classList.toggle('many',$('layerTitle').textContent.length>26)
 $('layerTitle').dir='auto'
 $('detail').textContent=merged()?(en?'Blue marks veins and red marks arteries. The colours do not indicate oxygen levels.':'الأزرق للأوردة والأحمر للشرايين. الألوان لا تدل على نسبة الأكسجين.'):model?(model.subtitle?model.subtitle():t('drag')):layer[4+en]
 $('left').value=pair[0];$('right').value=pair[1]
 $('compare').hidden=key!=='split'||!!model
 $('context').hidden=!!model||!(contextual.includes(key)||(key==='split'&&pair.some(k=>contextual.includes(k))))
 $('context').setAttribute('aria-pressed',ctx)
 $('back').hidden=$('restore').hidden=!model
 $('region').hidden=!!model
 replaceOptions('view',permitted(key),view,k=>views[k][en])
 $('divider').hidden=!!model||key!=='split'||!hasGL
 $('pieces').replaceChildren()
 if(model?.heart){
  const b=document.createElement('button')
  b.id='heartVessels';b.setAttribute('aria-pressed',showCardiac)
  b.innerHTML='<span>'+(showCardiac?(en?'Hide vessels':'إخفاء الأوعية'):(en?'Show vessels':'إظهار الأوعية'))+'</span>'+icon(showCardiac?'minus':'plus')
  b.onclick=()=>{showCardiac=!showCardiac;compose()};$('pieces').append(b)
  $('detail').textContent=en?'Rotate the heart. Select a chamber or vessel for a closer look.':'دوّر القلب. اختر حجرة أو وعاءً دموياً لرؤيته عن قرب.'
 }
 if(model?.parent){
  $('restore').textContent=$('back').querySelector('span').textContent=en?'Back to heart':'العودة إلى القلب'
 }else $('restore').textContent=$('back').querySelector('span').textContent=t('whole')
 if(!model&&key!=='split'){
  if(isVessel(key)){
   const b=document.createElement('button');b.id='vascular'
   b.setAttribute('aria-pressed',merged())
   const other=label(key==='veins'?'arteries':'veins')
   const text=merged()?(en?'Hide ':'إخفاء '):(en?'Add ':'إضافة ')
   b.innerHTML='<span>'+text+(en?other.toLowerCase():other)+'</span>'+icon(merged()?'minus':'plus')
   b.onclick=()=>{together=!together;activate(key,view,null,true)}
   $('pieces').append(b)
  }
  for(const row of parts[key].filter(row=>!cache[key]||lookup(cache[key],row[2])).slice(0,isVessel(key)?2:3)){
   const b=document.createElement('button')
   b.innerHTML='<span>'+row[en]+'</span>'+icon('plus');b.onclick=()=>selectName(key,row)
   $('pieces').append(b)
  }
 }
 $('poster').src='thumb/'+key+'.png';$('poster').hidden=hasGL
 document.body.dataset.view=model?'detail':view
 updateLink();updatePins();draw();requestAnimationFrame(revealLayer)
}
async function want(k){
 if(!cache[k]){
  const d=await load(k);if(cache[k])return
  cache[k]=d
  meshes[k]=specimen(d);meshes[k].visible=false;stage.add(meshes[k])
 }
}
function sides(){
 return merged()?['veins','arteries']:key==='split'?pair:[key]
}
function keysIncludeMuscle(){return key==="split"&&pair.includes("muscles")}
function compose(){
 primary=[];active=[]
 for(const m of Object.values(meshes))m.visible=false
 for(const m of detailMeshes){stage.remove(m);m.geometry.dispose();m.material.dispose()}
 detailMeshes=[]
 if(model){
  function attach(k,items){
   const mesh=specimen(regionShape(cache[k],items));mesh.userData.shown=new Set(items)
   detailMeshes.push(mesh);stage.add(mesh);primary.push(mesh);active.push({mesh,side:0,ghost:false})
  }
  attach(model.key,model.items)
  if(model.heart&&showCardiac)for(const [k,re] of Object.entries(cardiacParts))attach(k,cache[k].parts.filter(p=>re.test(p.name)))
 }else{
  const keys=sides()
  if(key==='muscles'){
   const m=meshes.bones;m.visible=true;active.push({mesh:m,side:0,base:true,ghost:false})
  }
  if(ctx&&keys.some(k=>contextual.includes(k))&&!keys.includes('bones')&&cache.bones){
   const m=meshes.bones;m.visible=true;active.push({mesh:m,side:0,ghost:true})
  }
  keys.forEach((k,i)=>{
   const mesh=meshes[k];mesh.visible=true;primary.push(mesh)
   active.push({mesh,side:key==='split'?(i===0?-1:1):0,ghost:false})
  })
 }
 for (const {mesh,side,ghost,base} of active){
  mesh.renderOrder=ghost||base?-2:primary.indexOf(mesh)+1
  mesh.onBeforeRender=(mesh===primary[0]&&active.some(x=>x.ghost))?(r=>r.clearDepth()):()=>{}
  style(mesh,{crop:model?0:view==='foot'||view==='knee'?1:view==='hand'?2:0,clipSide:mesh.name==="bones" && keysIncludeMuscle()?0:side,ghost:ghost?.73:0})
 }
 ready=true
 refresh()
}
function pose(immediate=false){
 const v=views[view]
 zoom=1;offsetX=offsetY=0;ax=0;ay=v[6]
 if(model){
  const box=new T.Box3()
  for(const p of model.items){box.expandByPoint(new T.Vector3(...p.box.slice(0,3)));box.expandByPoint(new T.Vector3(...p.box.slice(3)))}
  box.getCenter(target)
  const s=box.getSize(new T.Vector3())
  destSpan=Math.max(.015,s.y*1.68,s.x*1.45,s.z*1.48);ay=-.34;ax=.08
  if(model.heart){target.y+=.029;destSpan=.235;ay=-.22;ax=.03}
 }else{
  target.set(v[2],v[3],v[4]);destSpan=v[5];if(view==='foot')ax=.28
 }
 if(!initial||immediate||reduced.matches){center.copy(target);span=destSpan;rx=ax;ry=ay;initial=true}
 draw()
}
function collapse(){ $('info').classList.remove('expanded');$('more').setAttribute('aria-expanded','false');$('results').hidden=true }
async function activate(k,where,detail=null,hold=false){
 const ticket=++serial
 collapse();$('words').value='';$('results').hidden=true
 if(!hasGL){key=k;refresh();$('loading').hidden=true;message(t('fallback'),false);return}
 loading=true
 const timer=setTimeout(()=>{if(ticket===serial&&loading)$('loading').hidden=false},150)
 const needed=k==='split'?pair.slice():together&&isVessel(k)&&!detail?['veins','arteries']:[k]
 try{
  if(detail?.heart)needed.push('veins','arteries')
  await Promise.all([...new Set([...needed,'bones'])].map(want));if(ticket!==serial)return
  const old=key
  if(detail&&!detail.items?.length)throw Error('Empty part')
  key=k;model=detail
  view=validView(k,where||((old==='organs'&&view==='torso')?'upper':view))
  if(k==='organs'&&!where)view='torso'
  if(where&&where!==view)hold=false
  if(!hold||!initial)pose()
  if(model&&matchMedia('(max-width:950px)').matches)$('info').classList.remove('expanded')
  compose()
 }catch(e){console.error(e);message(t('failed'))}
 finally{clearTimeout(timer);if(ticket===serial){loading=false;$('loading').hidden=true}}
}
function requestView(v){view=v;activate(key,v)}
function goBack(){
 if(model?.parent){activate('organs','torso',model.parent);return}
 if(original){const {saved,where,p}=original;pair=p;original=null;activate(saved,where)}
 else activate(key,view)
}
function remember(){if(!model)original={saved:key,where:view,p:pair.slice()}}
async function selectName(k,row,anchor){
 if(!hasGL)return message(t('fallback'),false)
 await want(k)
 let hits=cache[k].parts.filter(p=>row[2].test(p.name))
 if(!hits.length)return message(t('none'))
 // Only choose one side for paired structures. Do not drop midline pieces of a multi-part organ.
 if(k!=='organs'&&hits.some(p=>p.center.x<-.006)&&hits.some(p=>p.center.x>.006)&&!['Sternum','Movable vertebrae'].includes(row[1]))hits=hits.filter(p=>anchor?.center.x<0?p.center.x<.006:p.center.x>-.006)
 remember()
 await activate(k,null,{key:k,items:hits,heart:k==='organs'&&row[1]==='Heart',parent:model?.heart?model:null,title:()=>row[en],subtitle:()=>en?label(k)+'  ·  '+t('drag'):row[1]+'   /   '+label(k)})
}
function isolate(p){
 if(!p)return
 const k=p.key
 remember()
 const a=named(k,p)
 activate(k,null,{key:k,items:[p],parent:model?.heart?model:null,title:()=>a&&!en?a[0]:englishPart(p),subtitle:()=>a&&!en?englishPart(p):label(k)+'  /  '+t('drag')})
}
function reset(){spinMode(false);if(model)return goBack();pose();setDivider(.5)}
function moveZoom(z){
 const v=clamp(z,.52,10),ratio=zoom/v
 offsetX*=ratio;offsetY*=ratio;zoom=v;draw()
}
function setDivider(v){
 fraction=clamp(v,.02,.98);$('divider').style.setProperty('--x',fraction*100+'%');$('split').value=String(fraction*100)
 draw()
}
function spinMode(v){
 spin=v;$('spin').innerHTML=icon(v?'pause':'rotate');aria('spin',t(v?'stop':'play'));$('spin').setAttribute('aria-pressed',v);draw()
}
function resize(){
 w=container.clientWidth;h=container.clientHeight
 if(w<1||h<1||!hasGL)return
 dpr=Math.min(devicePixelRatio||1,2,2400/Math.max(w,h));renderer.setPixelRatio(dpr);renderer.setSize(w,h,false)
 const size=Math.min(w*.86,h*.78)
 Object.assign($('marks').style,{width:size+'px',height:size+'px'})
 draw()
}
function draw(){
 if(!queued&&hasGL){queued=true;requestAnimationFrame(frame)}
}
function frame(now){
 queued=false;if(!ready||!h||!w)return
 const dt=clamp((now-last)/1000,.001,.058);last=now
 if(spin)ay+=dt*.41
 const factor=reduced.matches?1:1-Math.exp(-dt*11)
 center.lerp(target,factor);span+=(destSpan-span)*factor
 ry+=(ay-ry)*factor;rx+=(ax-rx)*factor
 const aspect=w/h
 const vertical=span/zoom*Math.max(1,(model?1:views[view][5]>.85?.47:.76)/aspect)
 const horizontal=vertical*aspect
 const vo=(!model&&view==='upper'?0:-.060)*vertical
 cam.top=vertical/2+vo;cam.bottom=cam.top-vertical
 cam.left=-horizontal/2;cam.right=horizontal/2;cam.updateProjectionMatrix()
 stage.rotation.set(rx,ry,0,'YXZ')
 stage.position.copy(position.copy(center).applyQuaternion(stage.quaternion)).multiplyScalar(-1)
 stage.position.x+=offsetX;stage.position.y+=offsetY
 for(const {mesh} of active){
  const thick=['veins','arteries','nerves','lymph'].includes(mesh.name)
  const bias=thick?Math.min(.0008,vertical/h*(mesh.name==='lymph'?.79:.38)):0
  style(mesh,{clipX:fraction*canvas.width,lightMode:light?1:0,ink:print?3.5*dpr:0,sizeBias:bias})
 }
 renderer.render(scene,cam)
 $('scale').textContent=Math.round(zoom*100)+'%'
 syncPins()
 if(spin||Math.abs(ry-ay)+Math.abs(rx-ax)+Math.abs(destSpan-span)+center.distanceTo(target)>.00005)draw()
}
new ResizeObserver(resize).observe(container)
function inView(p){
 if(model)return true
 if(view==='foot'||view==='knee')return p.x>=.006
 if(view==='hand')return p.x>=.175&&p.y<=.97
 return true
}
// Only pick visible structures. Use indexed ranges for the small set of parts along the ray.
const localRay=new T.Ray(),inverse=new T.Matrix4(),box=new T.Box3()
function pick(ray,u){
 if(model?.heart)return ray.intersectObjects(primary,false)[0]
 const front=key==='split'?primary[u<fraction?0:1]:primary[0]
 const bodies=merged()?primary:front.name==='muscles'&&(key==='muscles'||pair.includes('bones'))?[front,meshes.bones]:[front]
 localRay.copy(ray.ray).applyMatrix4(inverse.copy(stage.matrixWorld).invert())
 let first
 for(const mesh of bodies){
  const g=mesh.geometry
  try{
   for(const p of mesh.userData.parts){
    box.min.fromArray(p.box,0).addScalar(-.00015);box.max.fromArray(p.box,3).addScalar(.00015)
    if(!localRay.intersectsBox(box))continue
    g.setDrawRange(p.start,p.len)
    const hit=ray.intersectObject(mesh,false).find(o=>inView(stage.worldToLocal(o.point.clone())))
    if(hit&&(!first||hit.distance<first.distance))first=hit
   }
  }finally{g.setDrawRange(0,Infinity)}
 }
 return first
}
function hit(x,y){
 if(!ready||loading||(model&&!model.heart)||!hasGL)return
 const r=canvas.getBoundingClientRect(),u=(x-r.x)/w,v=(y-r.y)/h
 const ray=new T.Raycaster();ray.setFromCamera({x:u*2-1,y:1-v*2},cam)
 const obj=pick(ray,u)
 if(!obj)return
 isolate(obj.object.userData.parts[obj.object.geometry.attributes.region.getX(obj.face.a)])
}
const fingers=new Map()
let moving=false,travel=0,pinch=null
function firstPair(){const [a,b]=[...fingers.values()];return {x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,d:Math.hypot(a.x-b.x,a.y-b.y)}}
canvas.onpointerdown=e=>{
 if(e.button!==0&&e.button!==2)return
 canvas.setPointerCapture(e.pointerId)
 spinMode(false);collapse();moving=e.shiftKey||e.button===2;travel=0
 fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 if(fingers.size===2){pinch=firstPair();travel=100}
}
canvas.onpointermove=e=>{
 if(!fingers.has(e.pointerId))return
 const last=fingers.get(e.pointerId)
 const dx=e.clientX-last.x,dy=e.clientY-last.y;travel+=Math.abs(dx)+Math.abs(dy)
 fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 if(fingers.size===2&&pinch){
  const p=firstPair();offsetX+=(p.x-pinch.x)*(cam.right-cam.left)/w;offsetY-=(p.y-pinch.y)*(cam.top-cam.bottom)/h
  if(pinch.d>2)moveZoom(zoom*p.d/pinch.d);pinch=p
 }else if(moving){offsetX+=dx*(cam.right-cam.left)/w;offsetY-=dy*(cam.top-cam.bottom)/h}
 else {ay+=dx*4.6/w;ax=clamp(ax+dy*4/h,-1.52,1.52);rx=ax;ry=ay}
 draw()
}
canvas.onpointerup=e=>{
 if(!fingers.has(e.pointerId))return
 fingers.delete(e.pointerId);pinch=null;draw()
 if(travel<5&&!moving&&fingers.size===0)hit(e.clientX,e.clientY)
}
canvas.onpointercancel=e=>{fingers.delete(e.pointerId);pinch=null;draw()}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onwheel=e=>{
 e.preventDefault();const r=canvas.getBoundingClientRect(),k=zoom
 moveZoom(zoom*Math.exp(-.0016*e.deltaY))
 offsetX+=((e.clientX-r.x)/w-.5)*(cam.right-cam.left)*(k/zoom-1)
 offsetY+=(.5-(e.clientY-r.y)/h)*(cam.top-cam.bottom)*(k/zoom-1)
};canvas.ondblclick=reset
$('split').oninput=e=>setDivider(+e.target.value/100)
$('split').onpointerdown=e=>{e.preventDefault();e.target.setPointerCapture(e.pointerId)}
$('split').onpointermove=e=>{if(e.target.hasPointerCapture(e.pointerId))setDivider((e.clientX-container.getBoundingClientRect().x)/w)}
$('split').onpointerup=e=>e.target.releasePointerCapture(e.pointerId)
$('view').onchange=e=>requestView(e.target.value)
function pickPair(i,v){
 if(pair[1-i]===v)pair.reverse();else pair[i]=v
 activate('split',view,null,true)
}
$('left').onchange=e=>pickPair(0,e.target.value);$('right').onchange=e=>pickPair(1,e.target.value)
$('swap').onclick=()=>{pair.reverse();activate('split',view,null,true)}
$('home')?.addEventListener('click',reset)
$('top').onclick=()=>{pair=['bones','muscles'];original=null;setDivider(.5);spinMode(false);activate('split','upper')}
$('restore').onclick=$('back').onclick=goBack
$('reset').onclick=reset;$('scale').onclick=reset
$('in').onclick=()=>moveZoom(zoom*1.28);$('out').onclick=()=>moveZoom(zoom/1.28)
$('spin').onclick=()=>spinMode(!spin)
$('context').onclick=()=>{ctx=!ctx;compose()}
$('dot').onclick=()=>{print=!print;$('dot').setAttribute('aria-pressed',print);draw()}
$('tags').onclick=()=>{showTags=!showTags;$('tags').setAttribute('aria-pressed',showTags);updatePins();draw()}
$('lang').onclick=()=>{en=1-en;localStorage.setItem('language',lang());localize();collapse()}
$('theme').onclick=()=>{light=!light;localStorage.setItem('paper',light?'1':'0');refresh()}
$('more').onclick=()=>{const expanded=$('info').classList.toggle('expanded');$('more').setAttribute('aria-expanded',expanded);aria('more',t(expanded?'less':'more'))}
$('credits').onclick=$('about').onclick=()=>$('help').showModal()
function expand(){
 const v=document.body.classList.toggle('immersive')
 $('big').innerHTML=icon(v?'shrink':'frame');$('big').setAttribute('aria-pressed',v)
 resize()
}
$('big').onclick=expand
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if($('help').open||$('voice').open)return;if(!$('results').hidden){$('results').hidden=true;return}
  if($('info').classList.contains('expanded'))collapse()
  else if(document.body.classList.contains('immersive'))expand()
  else if(model)goBack();return}
 if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)||document.querySelector('dialog[open]'))return
 if(e.key==='/'){e.preventDefault();if($('more').offsetWidth&&!$('info').classList.contains('expanded'))$('more').click();$('words').focus()}
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){ay+=e.key==='ArrowRight'?.32:-.32;draw()}
 if(e.key==='+'||e.key==='=')moveZoom(zoom*1.15)
 if(e.key==='-')moveZoom(zoom/1.15)
 if(e.key==='0')reset()
})


// Place leaders on actual surface vertices, updating after the orbit has moved.
function updatePins(){
 anchors=[];$('labels').replaceChildren()
 if((model&&!model.heart)||!showTags||!ready)return
 for(const {mesh,ghost,side,base} of active){
  if(ghost||base)continue
  const set=mesh.name,rows=parts[set]||[]
  const priority=({bones:[1,2,5,4,7,8,10,12],muscles:[0,3,1,2,4,5],organs:[1,2,3,4,6]})[set]||[]
  const order=model?.heart?heartLabels[set]:[...new Set([...priority,...rows.map((v,i)=>i)])]
  for(const i of order){
   const row=rows[i];if(!row)continue
   for(const p of cache[set].parts.filter(p=>row[2].test(p.name)).slice(0,8)){
    if(mesh.userData.shown&&!mesh.userData.shown.has(p))continue
    const position=mesh.geometry.attributes.position
    let score=Infinity,anchor=null
    const end=Math.min(cache[set].parts[p.id+1]?.v??position.count,position.count)
    for(let j=p.v;j<end;j+=Math.max(1,Math.floor((end-p.v)/100))){
     const v=new T.Vector3().fromBufferAttribute(position,j)
     const dist=v.distanceTo(p.center)-(v.z-p.center.z)*1.2
     if(dist<score){anchor=v;score=dist}
    }
    if(anchor)anchors.push({point:anchor,p,row,set,side})
   }
  }
 }
 for(const side of [-1,1]){
  const b=document.createElement('button');b.className='pin';b.hidden=true
  const line=document.createElementNS('http://www.w3.org/2000/svg','svg');line.classList.add('lead')
  line.innerHTML='<path fill="none" stroke="currentColor" stroke-width="1" opacity=".75"/><circle r="7" stroke="white" stroke-width="1" fill="#10111377"/><circle r="2.5" fill="white"/>'
  $('labels').append(line,b);b.onclick=()=>{if(b.anchor)selectName(b.anchor.set,b.anchor.row,b.anchor.p)}
 }
}
function syncPins(){
 const chosen=[]
 for(const [i,b] of $$('.pin').entries()){
  const line=b.previousElementSibling,side=i===0?-1:1
  b.hidden=true;line.style.display='none'
  if(spin||zoom>2.1||Math.abs(ax)>.72||fingers.size||Math.abs(ry-ay)+Math.abs(rx-ax)+Math.abs(destSpan-span)+center.distanceTo(target)>.00005)continue
  for(const a of anchors){
   if(!inView(a.point)||(a.side&&a.side!==side))continue
   const v=a.point.clone().applyMatrix4(stage.matrixWorld).project(cam)
   const x=(v.x+1)*w*.5,y=(1-v.y)*h*.5
   if(y<h*.125||y>h*.72||x<0||x>w||side*v.x<-.03)continue
   if(a.side&&side*(x-fraction*w)<9)continue
   if(chosen.some(k=>k.row===a.row||Math.abs(k.y-y)<h*.14))continue
   b.textContent=a.row[en];b.hidden=false
   const bw=b.offsetWidth,by=y+(y<h*.45?-1:1)*Math.min(h*.057,46)
   const pad=w<455?12:Math.max(w*.102,30)
   const left=side<0?pad:w-pad-bw
   const end=side<0?left+bw+8:left-8
   if(side*(end-x)<(w<455?18:32)||b.scrollWidth>bw+1){b.hidden=true;continue}
   // Hide labels that would point through overlying tissue after rotation.
   const ray=new T.Raycaster();ray.setFromCamera({x:v.x,y:v.y},cam)
   const hit=pick(ray,x/w)
   const visible=hit?.object.userData.parts[hit.object.geometry.attributes.region.getX(hit.face.a)]
   if(!visible||visible.key!==a.set||!a.row[2].test(visible.name)){b.hidden=true;continue}
   b.style.top=by+'px';b.style.left=left+'px';b.anchor={...a,p:visible}
   line.style.display='block'
   const joint=x+side*Math.min(Math.abs(by-y),Math.abs(end-x)/2)
   line.querySelector('path').setAttribute('d','M'+x+' '+y+' L'+joint+' '+by+' H'+end)
   for(const c of line.querySelectorAll('circle')){c.setAttribute('cx',x);c.setAttribute('cy',y)}
   chosen.push({...a,y});break
  }
 }
}
const normalize=s=>s.toLowerCase().replace(/[أإآٱ]/g,'ا').replace(/[ً-ٟـ]/g,'').replace(/ة/g,'ه').replace(/ى/g,'ي').trim()
const shortcuts=[
 ['الوريد|الاورده|اورده|عروق|veins','veins'],['شرايين|arteries','arteries'],['عظام|هيكل|skeleton|bones','bones'],['عضلات|muscles','muscles'],['مفاصل|joints','joints'],['اعصاب|nerves','nerves'],['اعضاء|organs','organs'],['لمف|lymph','lymph'],['قارن|مقارنه|compare','split']
]
const special=[
 ['القلب|قلب|گلبي|heart','organs',0],['الرئتين|رئه|رئتان|الرئتان|lung','organs',1],['معده|stomach','organs',2],['كبد|liver','organs',3],['كليه|كليتان|كليتين|kidney','organs',4],['فك|jaw|mandible','bones',1],['ترقوه|clavicle','bones',2],['رضفه|patella','bones',8],['قوس الابهر|aortic arch','arteries',0],['امعاء|intestines','organs',8]
]
const regions=[
 ['رأس|جمجمه|skull|head','head'],['ركبه|knee','knee'],['قدم|foot|كاحل|ankle','foot'],['اليد|يدي|hand','hand'],['الساق|legs','legs'],['حوض|hip|pelvis','hip'],['الصدر|chest','chest'],['بطن|abdomen','belly'],['كامل|full body|whole body','full']
]
async function run(s){
 const q=normalize(s);if(!q)return
 $('words').blur();collapse()
 if(parseLesson(q)){location.href=lessonURL(parseLesson(q));return}
 if(/اشرح|وظيف|explain|describe|what does|دماغ|brain/.test(q)){
  const next=new URL($('toMirror').href);next.searchParams.set('command',s);location.href=next;return
 }
 const exact=Object.entries(parts).flatMap(([k,rows])=>rows.map(row=>({k,row,score:Math.max(...row.slice(0,2).map(normalize).map(a=>q.includes(a)?a.length:0))}))).sort((a,b)=>b.score-a.score)[0]
 if(exact?.score)return selectName(exact.k,exact.row)
 const whole=Object.entries(index).flatMap(([k,rows])=>rows.map(p=>({k,p}))).find(({p})=>normalize(p.name)===q)
 if(whole){await want(whole.k);return isolate(cache[whole.k].parts[whole.p.id])}
 if(/knee joint|مفصل الركبه/.test(q))return activate('joints','knee')
 if(/ankle|كاحل/.test(q))return activate('joints','foot')
 for(const [aliases,k,idx] of special)if(new RegExp(aliases).test(q))return selectName(k,parts[k][idx])
 if(/اوعيه|vessels/.test(q)||(/اورده|veins/.test(q)&&/شرايين|arteries/.test(q))){together=true;return activate('veins','upper')}
 const k=shortcuts.find(([a])=>new RegExp(a).test(q))?.[1]
 const v=regions.find(([a])=>a.split('|').some(x=>q.includes(normalize(x))))?.[1]
 if(k)together=false
 if(k||v)return activate(k||((!permitted(key).includes(v)||view==='torso')?'bones':key),v)
 if(/رجوع|رجع|back|reset/.test(q))return reset()
 if(/كبر|zoom in/.test(q))return moveZoom(zoom*1.45)
 if(/صغر|zoom out/.test(q))return moveZoom(zoom/1.45)
 if(/لف|دور|rotate/.test(q))return spinMode(!spin)
 if(/وقف|stop|pause/.test(q))return spinMode(false)
 const matched=matches(q)[0];if(matched)return matched.action()
 message(t('none'));$('words').value=''
}
function matches(q){
 const entries=[]
 if(parseLesson(q))return [{key:'split',title:(en?'Challenge ':'تحدّي ')+parseLesson(q),action:()=>{location.href=lessonURL(parseLesson(q))}}]
 const add=(key,title,words,action)=>{
  let rank=Infinity
  for(const s of words){
   const a=normalize(s),idx=a.indexOf(q)
   if(idx!==-1)rank=Math.min(rank,a===q?0:idx===0?1:2)
  }
  if(rank<3&&!entries.some(e=>e.title===title))entries.push({key,title,action,rank})
 }
 for(const k of choices)add(k,label(k),layers[k].slice(0,4),()=>activate(k))
 for(const [k,rows] of Object.entries(parts))for(const r of rows)add(k,r[en],[r[0],r[1]],()=>selectName(k,r))
 for(const [v,r] of Object.entries(views))add(key,r[en],r.slice(0,2),()=>activate(permitted(key).includes(v)?key:'bones',v))
 for(const [k,rows] of Object.entries(index)){
  for(const p of rows){
   if(!normalize(p.name).includes(q))continue
   const title=p.name.replace(/\.l$/,' (L)').replace(/\.r$/,' (R)')
   add(k,title,[p.name],async()=>{await want(k);isolate(cache[k].parts[p.id])})
  }
 }
 return entries.sort((a,b)=>a.rank-b.rank).slice(0,12)
}
const index={}
async function indexNames(){
 await Promise.all(names.map(async k=>{
  const d=cache[k]?.parts||await fetch('./atlas/'+k+'.json').then(r=>r.json())
  index[k]=d.map(({name},id)=>({name,id}))
 }))
}
function showResults(){
 const q=normalize($('words').value)
 const el=$('results');el.replaceChildren()
 const results=q?matches(q):[]
 el.hidden=!results.length
 for(const m of results){
  const b=document.createElement('button');b.innerHTML='<img alt="" src="thumb/'+m.key+'.png"><span dir="auto"></span>'
  b.lastChild.textContent=m.title;b.onclick=()=>{collapse();m.action()};el.appendChild(b)
 }
}
$('cmd').onsubmit=e=>{e.preventDefault();run($('words').value)}
$('words').oninput=showResults;$('words').onfocus=showResults
document.addEventListener('pointerdown',e=>{if(!$('finder').contains(e.target))$('results').hidden=true})
$('talk').onclick=()=>$('voice').showModal()
$('listen').onclick=()=>{
 const API=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!API)return message(t('noMic'))
 try{
  const voice=new API();voice.lang=en?'en-US':'ar-SA';voice.interimResults=false
  voice.onresult=e=>{const words=e.results[0][0].transcript;$('feedback').hidden=true;run(words)}
  voice.onerror=()=>message(t('noMic'));voice.start();message(t('listening'))
 }catch{message(t('noMic'))}
}
localize();resize();setDivider(.5);if(parseLesson(url.get('challenge')))location.replace(lessonURL(parseLesson(url.get('challenge'))));else openView()
async function openView(){
 const wanted=url.get('part')?.trim().toLowerCase()
 const row=parts[key]?.find(r=>r[1].toLowerCase()===wanted)
 const v=validView(key,url.get('view')||'upper')
 if(row&&hasGL){
  // Open a named structure straight away. Back returns to the parent system.
  view=v
  await selectName(key,row)
 }else await activate(key,v)
 if(hasGL)indexNames().catch(()=>message(t('failed')))
}

