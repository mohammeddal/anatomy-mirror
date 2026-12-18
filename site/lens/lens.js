import * as T from '../lib/three.js'
import {icon,decorate} from '../icons.js'
import {buildHead,center,rest} from './model.js'
import {fitFace,projectFace} from '../mirror/face-fit.js'
import {capture} from './tracking.js'

const $=id=>document.getElementById(id)
const query=new URLSearchParams(location.search)
let ar=query.get('lang')!=='en',mapped=query.get('view')==='map'
const tr=pair=>pair.split('|')[ar?1:0]
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi))
const viewer=$('viewer'),canvas=$('image'),ctx=canvas.getContext('2d')
const scene=new T.Scene(),handScene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,1,6000)
cam.position.z=3000
const enabled={skull:true,brain:true,eyes:mapped,muscles:false}
const names={skull:'Skull|الجمجمة',brain:'Brain|الدماغ',eyes:'Eyes|العينان',muscles:'Facial muscles|عضلات الوجه'}
const controls={opacity:96,lens:100,size:100,width:100,height:100,horiz:0,vert:0}
let closeup=true,w=1,h=1,dpr=1,model,gl,queued=false,labels=true,yaw=mapped?1.23:.37,pitch=.08,zoom=1
let source=null,pose=null,handGroup=null,notice='',error=false
const mask=document.createElement('canvas'),mc=mask.getContext('2d')
const glow=document.createElement('canvas'),gc=glow.getContext('2d')
function schedule(){
  if(queued||!model||!gl||error)return
  queued=true
  requestAnimationFrame(()=>{queued=false;paint()})
}
function message(text=''){
  notice=text
  const content=tr(text)||''
  if($('msg').textContent!==content)$('msg').textContent=content
}
function localize(){
  document.documentElement.lang=ar?'ar':'en'
  document.documentElement.dir=ar?'rtl':'ltr'
  document.title=tr('Anatomy lens|عدسة التشريح')+' · corefoldlabs'
  document.querySelectorAll('[data-t]').forEach(el=>el.textContent=tr(el.dataset.t))
  $('language').textContent=ar?'English':'العربية'
  $('bodyLink').href=(window.bundle?'corefoldlabs.html?page=mirror&':'../mirror/?')+'lang='+(ar?'ar':'en')+'&layer=dual&v=3'
  const status=source?.live?'Live camera|مباشر':source?'Photo|صورة':'3D model|نموذج ثلاثي الأبعاد'
  $('source').textContent=tr(status)
  $('stop').querySelector('span').textContent=tr(source?.live?'Stop|إيقاف':'Close|إغلاق')
  for(const [id,label] of Object.entries({closeup:'Frame face|تقريب الوجه',reset:'Reset view|إعادة الضبط',expand:viewer.classList.contains('big')?'Exit full screen|تصغير':'Full screen|ملء الشاشة',image:'Head model. Drag or use the arrow keys to rotate.|نموذج الرأس. اسحب أو استخدم الأسهم للتدوير.'})){
    $(id).title=tr(label);$(id).setAttribute('aria-label',tr(label))
  }
  message(notice)
  schedule()
  document.fonts.ready.then(schedule)
}
function slider(id,name,min,max,parent){
  const row=document.createElement('div')
  row.className='field'
  row.innerHTML='<label for="'+id+'"><span data-t="'+name+'"></span><output for="'+id+'"></output></label><input type="range" min="'+min+'" max="'+max+'" id="'+id+'" value="'+controls[id]+'">'
  parent.append(row)
  const el=$(id)
  el.oninput=()=>{
    controls[id]=+el.value
    el.style.setProperty('--fill',100*(+el.value-min)/(max-min)+'%')
    row.querySelector('output').textContent=el.value+'%'
    schedule()
  }
  el.oninput()
}
function setRange(k,v){$(k).value=v;$(k).oninput()}
function setLayer(k,state){
  enabled[k]=state
  $(k).setAttribute('aria-pressed',state)
  if(!Object.values(enabled).some(Boolean)&&!source)message('Choose a layer to display.|اختر طبقة لعرضها.')
  else if(notice.startsWith('Choose a layer'))message()
  schedule()
}
function mode(map,initial=false){
  mapped=map
  $('xray').setAttribute('aria-pressed',!map)
  $('map').setAttribute('aria-pressed',map)
  if(!initial){
    for(const k of Object.keys(enabled))setLayer(k,k==='skull'||k==='brain'||(map&&k==='eyes'))
    if(!source){yaw=map?1.23:.37;pitch=.08;zoom=1}
    if(window.location.protocol!=='file:'){
      const url=new URL(location.href)
      url.searchParams.set('view',map?'map':'xray')
      history.replaceState(null,'',url)
    }
  }
  schedule()
}
function reset(){
  yaw=mapped?1.23:.37;pitch=.08;zoom=1
  for(const k of Object.keys(controls))setRange(k,k==='opacity'?(source?83:96):k==='horiz'||k==='vert'?0:100)
  mode(mapped)
}
function expand(){
  const big=viewer.classList.toggle('big')
  $('expand').innerHTML=icon(big?'shrink':'frame')
  localize()
}
function ui(){
  decorate(document)
  $('stop').append(document.createElement('span'))
  for(const [key,name] of Object.entries(names)){
    const row=document.createElement('button')
    row.id=key;row.className='layer'
    row.innerHTML='<canvas aria-hidden="true" width="110" height="110"></canvas><span data-t="'+name+'"></span><i aria-hidden="true"></i>'
    row.onclick=()=>setLayer(key,!enabled[key])
    $('layers').append(row);setLayer(key,enabled[key])
  }
  slider('opacity','Overlay opacity|وضوح التشريح',5,100,$('controls'))
  slider('lens','Lens size|حجم العدسة',25,145,$('controls'))
  slider('size','Overall size|الحجم الكلي',75,130,$('fit'))
  slider('width','Width|العرض',80,120,$('fit'))
  slider('height','Height|الارتفاع',80,120,$('fit'))
  slider('horiz','Left / right|أفقيًا',-24,24,$('fit'))
  slider('vert','Up / down|عموديًا',-24,24,$('fit'))
  $('xray').onclick=()=>mode(false)
  $('map').onclick=()=>mode(true)
  $('reset').onclick=reset
  $('closeup').onclick=()=>{$('closeup').setAttribute('aria-pressed',closeup=!closeup);schedule()}
  $('expand').onclick=expand
  $('labels').onclick=()=>{$('labels').setAttribute('aria-pressed',labels=!labels);schedule()}
  $('language').onclick=()=>{
    ar=!ar
    if(location.protocol!=='file:'){
      const url=new URL(location.href);url.searchParams.set('lang',ar?'ar':'en');history.replaceState(null,'',url)
    }
    localize()
  }
  const touches=new Map()
  function span(){const [a,b]=[...touches.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
  canvas.onpointerdown=e=>{
    if(source)return
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>touches.delete(e.pointerId)
  canvas.onpointermove=e=>{
    const old=touches.get(e.pointerId)
    if(!old||source)return
    const s=touches.size===2&&span()
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(s)zoom=clamp(zoom*span()/s,.62,1.85)
    else {yaw+=(e.clientX-old.x)*.009;pitch=clamp(pitch+(e.clientY-old.y)*.008,-1.4,1.4)}
    schedule()
  }
  canvas.onwheel=e=>{
    if(source||e.ctrlKey||w<570&&!viewer.classList.contains('big'))return
    e.preventDefault()
    zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.62,1.85);schedule()
  }
  canvas.ondblclick=reset
  canvas.onkeydown=e=>{
    if(source)return
    const i=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].indexOf(e.key)
    if(i<0)return
    e.preventDefault()
    if(i<2)yaw+=i?.12:-.12
    else if(i<4)pitch=clamp(pitch+(i===2?-.12:.12),-1.4,1.4)
    else zoom=clamp(zoom+(i===4?.1:-.1),.62,1.85)
    schedule()
  }
  addEventListener('keydown',e=>{if(e.key==='Escape'&&viewer.classList.contains('big'))expand()})
  localize();mode(mapped,true)
}
function resize(){
  w=viewer.clientWidth;h=viewer.clientHeight
  if(!w||!h)return
  dpr=Math.min(window.devicePixelRatio||1,source?.live?1.25:2,Math.sqrt(3400000/(w*h)))
  for(const c of [canvas,mask]){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
  glow.width=Math.round(w*.42);glow.height=Math.round(h*.42)
  for(const c of [ctx,mc])c.setTransform(dpr,0,0,dpr,0,0)
  gl.setSize(canvas.width,canvas.height,false)
  Object.assign(cam,{left:-w/2,right:w/2,top:h/2,bottom:-h/2})
  cam.updateProjectionMatrix()
  schedule()
}
// Place the same 3D object on a turntable or inside the fitted image.
function turntable(scale,rx,ry){
  return new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,0,'YXZ'))
    .scale(new T.Vector3().setScalar(scale))
    .multiply(new T.Matrix4().makeTranslation(-center.x,-center.y,-center.z))
}
function layout(frame){
  const mesh=model.head
  let scale
  if(source){
    const fit=fitFace(projectFace(pose,frame),rest,controls.size/100)
    mesh.visible=!!fit
    if(!fit)return null
    scale=fit.scale
    mesh.matrix.copy(fit.head)
    const eye=new T.Vector3(...rest.eyeCenter)
    mesh.matrix.multiply(new T.Matrix4().makeTranslation(eye.x,eye.y,eye.z))
      .multiply(new T.Matrix4().makeScale(controls.width/100,controls.height/100,1))
      .multiply(new T.Matrix4().makeTranslation(-eye.x,-eye.y,-eye.z))
    mesh.matrix.elements[12]+=-w/2+scale*.21*controls.horiz/100
    mesh.matrix.elements[13]+=h/2-scale*.21*controls.vert/100
  }else{
    scale=Math.min((h-116)*.88,w*(w<550?.72:.645))/.21*zoom
    mesh.visible=true
    mesh.matrix.copy(turntable(scale,pitch,yaw))
    mesh.matrix.elements[13]+=5
  }
  mesh.matrixWorldNeedsUpdate=true
  const c=center.clone().applyMatrix4(mesh.matrix)
  const radius=.121*scale*controls.lens/100
  return {x:c.x+w/2,y:h/2-c.y,r:radius,scale}
}
function thumbnails(){
  const {parts,head,uniforms}=model
  gl.setSize(110,110,false)
  Object.assign(cam,{left:-55,right:55,top:55,bottom:-55})
  cam.updateProjectionMatrix()
  uniforms.miniature.value=1
  for(const key of Object.keys(parts)){
    for(const [k,m] of Object.entries(parts))m.visible=k===key
    const scale={skull:458,brain:554,eyes:1060,muscles:465}[key]
    head.matrix.copy(turntable(scale,.12,key==='eyes'?.1:.75))
    head.matrix.elements[13]+={brain:-19,eyes:14,skull:0,muscles:5}[key]
    head.matrixWorldNeedsUpdate=true
    gl.render(scene,cam)
    $(key).querySelector('canvas').getContext('2d').drawImage(gl.domElement,0,0)
  }
  uniforms.miniature.value=0
}

function annotations({x,y,r,scale}){
  const compact=w<615
  ctx.save()
  ctx.strokeStyle=source?'#ffffff91':'#c1dff956'
  ctx.lineWidth=.8
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke()
  if(!source){
    ctx.translate(x,y)
    for(let i=0;i<120;i++){
      const long=i%10===0,card=i%30===0
      ctx.strokeStyle=card?'#f2f9ffb0':long?'#b3d1ed77':'#aecced42'
      ctx.beginPath()
      ctx.moveTo(0,r+5);ctx.lineTo(0,r+(card?15:long?11:7));ctx.stroke();ctx.rotate(Math.PI/60)
    }
  }
  ctx.restore()
  if(!labels)return
  const groups=[[],[]],mat=model.head.matrix
  const front=mat.elements[8]>=0?1:-1
  const view=Math.sign(mat.elements[2])||-1
  for(const spec of model.labels){
    if(!enabled[spec.layer]||spec.mode<2&&spec.mode!==Number(mapped))continue
    const short=spec.name.split('|')[0]
    // In a front projection a posterior marker would point through the eye.
    if(Math.abs(mat.elements[2])<scale*.42&&front>0&&/Cerebellum|Lateral occipital/.test(short))continue
    if(compact){
      if(!mapped&&/Parietal|Temporal bone|Maxilla|Sclera/.test(short))continue
      if(mapped&&/Lateral occipital|Sclera/.test(short))continue
    }
    const sign=Math.abs(mat.elements[2])<scale*.5?spec.side*front:view
    const pt=spec.pins[sign>0?1:0].clone().applyMatrix4(mat)
    const px=w/2+pt.x,py=h/2-pt.y
    if(Math.hypot(px-x,py-y)>r*.968||px<0||px>w||py<57||py>h-54)continue
    let side=spec.side*(Math.abs(mat.elements[2])<scale*.5?front:(view===-1?1:-1))
    if(Math.abs(px-x)>r*.2)side=px<x?-1:1
    const item={px,py,name:tr(spec.name),color:spec.tint}
    groups[side===1?1:0].push(item)
  }
  const font=compact?11:w<900?11.5:13
  ctx.save()
  ctx.font='500 '+font+'px Inter, Arabic, sans-serif'
  ctx.textBaseline='middle';ctx.direction=ar?'rtl':'ltr'
  const gap=Math.max(30,Math.min(h*.1,scale*.025))
  const top=compact?75:91,bot=h-(compact?78:99)
  groups.forEach((items,index)=>{
    const side=index?1:-1
    items.sort((a,b)=>a.py-b.py)
    let prev=top-gap
    for(const item of items){
      item.ty=Math.max(prev+gap,y+(item.py-y)*(compact?1.36:1.22))
      prev=item.ty
    }
    let next=bot+gap
    for(const item of items.slice().reverse()){
      item.ty=Math.min(next-gap,item.ty)
      next=item.ty
    }
    for(const {px,py,ty,name,color} of items){
      let tx=clamp(x+side*(r+34),0,w)
      const tw=ctx.measureText(name).width
      const margin=compact?11:25
      const maxWidth=Math.min(tw,w*(compact?.275:.232))
      if(index)tx=Math.max(x+8,Math.min(w-margin-maxWidth,tx))
      else tx=Math.min(x-8,Math.max(margin+maxWidth,tx))
      if(tx<5||tx>w-5)continue
      const end=tx-side*7
      ctx.beginPath()
      ctx.moveTo(px,py)
      ctx.lineTo(px+(end-px)*.55,ty);ctx.lineTo(end,ty)
      ctx.lineWidth=.85;ctx.strokeStyle=source?'#ffffffa8':'#c7dbeb91'
      ctx.shadowColor='#000';ctx.shadowBlur=4;ctx.stroke()
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(px,py,2.25,0,2*Math.PI);ctx.fill()
      ctx.lineWidth=1;ctx.strokeStyle='#0a1019c0';ctx.stroke()
      ctx.textAlign=index?'left':'right'
      ctx.lineWidth=3;ctx.lineJoin='round'
      ctx.strokeStyle='#080b0fbd';ctx.strokeText(name,tx,ty,maxWidth)
      ctx.fillStyle=mapped?color:'#f2f5fb';ctx.fillText(name,tx,ty,maxWidth)
    }
  })
  ctx.restore()
}
function paint(){
  if(!w||!h||error)return
  ctx.clearRect(0,0,w,h)
  let rect
  if(source){
    const media=source.image,ratio=source.live?Math.max(w/media.width,h/media.height):Math.min(w/media.width,h/media.height)
    rect={w:media.width*ratio,h:media.height*ratio}
    rect.x=(w-rect.w)/2;rect.y=(h-rect.h)/2
    // In a still photo the face can occupy only a corner. Crop the source
    // and re-project *all* landmarks through the same rectangle. Live framing
    // stays fixed so movement towards the camera still changes the scale.
    if(!source.live&&closeup&&pose){
      const s=fitFace(projectFace(pose,rect),rest)
      if(s){
        const z=clamp(Math.min(h*.64,w*.74)/(.21*s.scale),1,4)
        rect.w*=z;rect.h*=z
        const mx=(pose.left.x+pose.right.x)/2,my=(pose.left.y+pose.right.y)/2
        rect.x=rect.w>w?clamp(w*.5-mx*rect.w,w-rect.w,0):(w-rect.w)*.5
        rect.y=clamp(h*.48-my*rect.h,h-rect.h,0)
      }
    }
    ctx.drawImage(media,rect.x,rect.y,rect.w,rect.h)
  }
  const lens=layout(rect)
  for(const [k,m] of Object.entries(model.parts))m.visible=enabled[k]
  model.uniforms.mapped.value=Number(mapped)
  model.uniforms.portrait.value=Number(!!source)
  if(handGroup)handGroup.update(source?.hands||[],rect,w,h)
  if(!lens&&!handGroup?.visible)return
  gl.render(scene,cam)
  mc.clearRect(0,0,w,h)
  if(!source?.live){
    gc.clearRect(0,0,glow.width,glow.height)
    gc.drawImage(gl.domElement,0,0,glow.width,glow.height)
    mc.save()
    mc.filter='blur('+Math.min(20,8*dpr)+'px)';mc.globalAlpha=.34
    mc.drawImage(glow,0,0,w,h);mc.restore()
  }
  mc.drawImage(gl.domElement,0,0,w,h)
  if(lens){
    const {x,y,r}=lens
    const reveal=mc.createRadialGradient(x,y,r*.78,x,y,r)
    reveal.addColorStop(0,'#fff');reveal.addColorStop(.58,'#ffffffdf');reveal.addColorStop(1,'#ffffff00')
    mc.save();mc.globalCompositeOperation='destination-in';mc.fillStyle=reveal;mc.fillRect(0,0,w,h);mc.restore()
  }
  if(handGroup?.visible){
    gl.render(handScene,cam)
    mc.drawImage(gl.domElement,0,0,w,h)
  }
  ctx.save()
  ctx.globalAlpha=controls.opacity/100;ctx.drawImage(mask,0,0,w,h);ctx.restore()
  if(lens)annotations(lens)
}
async function start(){
  ui()
  message('Preparing the model…|جارٍ تجهيز النموذج…')
  try{
    gl=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'})
    gl.setClearColor(0,0)
    gl.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();error=true;message('Graphics paused. Reload this page.|توقّف العرض مؤقتًا. أعد تحميل الصفحة.')})
    model=await buildHead()
    scene.add(model.head)
    thumbnails()
    resize()
    new ResizeObserver(resize).observe(viewer)
    capture({
      setFrame(next,face){
        const change=(!source)!==(!next)||source?.live!==next?.live
        source=next;pose=face
        if(source?.hands?.length&&!handGroup){
          handGroup=model.createHands()
          handScene.add(handGroup.object)
        }
        if(change){
          viewer.classList.toggle('media',!!source)
          $('calibration').hidden=!source
          $('closeup').hidden=!source||source.live
          $('stop').hidden=!source
          $('camera').hidden=!!source?.live
          setRange('opacity',source?83:96)
          resize();localize()
        }
        schedule()
      },message
    })
    message()
  }catch(e){
    error=true
    console.error(e)
    message(gl?'The local model could not load. Reopen the saved lens.|تعذّر فتح النموذج المحلي. افتح ملف العدسة من جديد.':'3D needs WebGL 2. Open Chrome with graphics acceleration enabled.|يتطلب العرض WebGL 2. فعّل تسريع الرسومات في كروم.')
    for(const el of document.querySelectorAll('button:not(#language),input'))el.disabled=true
  }
}
start()

