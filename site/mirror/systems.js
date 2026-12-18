import {isLens,makeLens,registerLens} from './lens-view.js'
import {faceOnly} from './face-fit.js?v=3'
import * as T from '../lib/three.js'
import {load,specimen,style} from '../geometry.js'
import {layers} from '../data.js'
export const catalog=['dual','bones','muscles','joints','veins','arteries','nerves','lymph']
const descriptions={
 dual:['تظهر العضلات في نصف النموذج، والعظام في النصف الآخر.','Compare the position of the muscles with the skeleton on the other half.'],
 bones:['تدعم العظام الجسم وتحمي أعضاءه.','The skeleton supports the body and protects organs.'],
 muscles:['تنقبض العضلات الهيكلية لتحريك العظام عند المفاصل.','Skeletal muscles contract to move bones at joints.'],
 joints:['تلتقي العظام عند المفاصل. تساعد الأربطة على تثبيتها.','Bones meet at joints. Ligaments help stabilize them.'],
 veins:['تحمل الأوردة الدم باتجاه القلب.','Veins carry blood towards the heart.'],
 arteries:['تنقل الشرايين الدم من القلب إلى أنحاء الجسم والرئتين.','Arteries carry blood away from the heart towards the body and lungs.'],
 nerves:['تنقل الأعصاب الإشارات بين الدماغ والحبل الشوكي وبقية الجسم.','Nerves carry signals between the brain, spinal cord and the rest of the body.'],
 lymph:['العُقد اللمفية ترشّح اللمف وتشارك في الاستجابة المناعية.','Lymph nodes filter lymph and contribute to the immune response.']
}
export function register(words,sections,aliases,facts){
 sections.systems=[...catalog,'vascular']
 words.vascular=['الأوعية الدموية','Blood vessels']
 facts.vascular=['تمثّل الخطوط الزرقاء الأوردة والحمراء الشرايين.','Blue shows veins and red shows arteries.']
 words.systems=['أجهزة الجسم','Body systems']
 words.mirrorTitle=['مرآة التشريح','Anatomy mirror']
 words.look=['اختر طبقة، ثم شغّل الكاميرا أو افتح صورة.','Choose a layer, then turn on your camera or open a photo.']
 words.poseHint=['للمحاكاة، أظهر الكتفين والوركين. حرّك النموذج بالسحب في وضع المعاينة.','Include your shoulders and hips for tracking. Drag in preview to turn.']
 words.poseApprox=['محاكاة تقريبية للحركة','Approximate movement overlay']
 words.loadingLayer=['جارٍ تحميل الطبقة…','Loading layer…']
 words.layerError=['تعذّر فتح الطبقة. اختر طبقة أخرى.','Layer unavailable. Select another layer.']
 for(const k of catalog){words[k]=(k==='dual'?layers.split:layers[k]).slice(0,2);facts[k]=descriptions[k]}
 const old={...aliases}
 for(const name of Object.keys(old))delete aliases[name]
 Object.assign(aliases,{vascular:'vessels|اوعيه',veins:'veins|vein|اورده|وريد|عروق',muscles:'muscle|عضلات|عضله',arteries:'arteries|artery|شرايين|شريان',joints:'joints|joint|مفاصل|مفصل',nerves:'nerve|اعصاب|عصب',lymph:'lymph|لمف',bones:'العظام|bones'},old)
 registerLens(words,sections,aliases,facts)
}
// The local landmark solver fits the atlas to visible segments, not a medical registration.
export const systemRest={eyeCenter:[0,1.591,.074],eyeSpan:.0622,chinY:1.4963}
const rest=systemRest
for(const side of ['L','R']){
 const s=side==='L'?1:-1
 for(const [k,[x,y,z]] of Object.entries({shoulder:[.163,1.379,-.028],elbow:[.22,1.107,-.037],wrist:[.266,.852,.021],hip:[.094,.871,-.03],knee:[.076,.456,-.026],ankle:[.076,.072,-.04],toe:[.116,.023,.123]})){
  rest[k+side]=[x*s,y,z]
 }
}
const segments=['torso','armL','foreL','thighL','shinL','footL','armR','foreR','thighR','shinR','footR','head','pelvis']
const skin=`
uniform mat4 joint[13];
uniform float chestWidth;
uniform float tracked;
uniform float visibleBone[13];
varying float coverage;
void main(){
 vec3 pos=position+normal*sizeBias;
 P=position;
 vec3 localNormal=normal;
 coverage=1.;
 if(tracked>.5){
  float x=abs(P.x),y=P.y;
  int i=P.x>0.?1:6;
  int a=0,b=0;
  float blend=0.;
  float outer=mix(.203,.149,smoothstep(.80,1.35,y));
  if(y>1.426){
   a=0;b=11;blend=smoothstep(1.426,1.493,y);
  }else if(x>outer-.019 && y<1.45 && y>.654){
   a=0;b=i;
   blend=smoothstep(outer-.019,outer+.023,x)*(1.-smoothstep(1.365,1.45,y));
   if(y<1.17){
    a=i;b=i+1;
    blend=1.-smoothstep(1.075,1.15,y);
   }
  }else if(y<.94){
   if(y>.555){a=12;b=i+2;blend=1.-smoothstep(.805,.94,y);}
   else if(y>.153){a=i+2;b=i+3;blend=1.-smoothstep(.41,.515,y);}
   else {a=i+3;b=i+4;blend=1.-smoothstep(.045,.112,y);}
  }
  mat4 base=joint[a];
  if(a==0){
   float spine=smoothstep(.94,1.21,y);
   base=spine*joint[0]+(1.-spine)*joint[12];
   float ribs=smoothstep(.93,1.14,y)*(1.-smoothstep(1.28,1.38,y));
   pos.x*=1.+(chestWidth-1.)*ribs*(1.-blend);
  }
  mat4 m=base*(1.-blend)+joint[b]*blend;
  pos=(m*vec4(pos,1.)).xyz;
  localNormal=normalize(mat3(m)*normal);
  coverage=mix(visibleBone[a],visibleBone[b],blend);
 }
 N=normalMatrix*localNormal;
 ao=occlusion;part=region;tone=pigment;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
}`
// Follow the head through the jaw, then ease the comparison seam to the
// sternum. The eyes may be significantly off-center above the shoulders.
const splitShader=`
uniform vec4 faceSeam;
uniform vec4 bodySeam;
uniform vec2 jawLine[9];
bool behindFace(){
 if(bodySeam.z<.5||P.y>=1.494||P.y<1.045||abs(P.x)>.191)return false;
 vec2 q=vec2(gl_FragCoord.x,bodySeam.w-gl_FragCoord.y);
 if(q.y>faceSeam.w+12.||q.y<faceSeam.y)return false;
 for(int i=0;i<8;i++){
  vec2 a=jawLine[i],b=jawLine[i+1];
  if(q.x<min(a.x,b.x)||q.x>max(a.x,b.x)||abs(a.x-b.x)<.001)continue;
  if(q.y<mix(a.y,b.y,(q.x-a.x)/(b.x-a.x))-.07*(faceSeam.w-faceSeam.y))return true;
 }
 return false;
}
float seamX(){
 if(tracked<.5)return clipX;
 float y=bodySeam.w-gl_FragCoord.y;
 float face=mix(faceSeam.x,faceSeam.z,smoothstep(faceSeam.y,faceSeam.w,y));
 return mix(face,bodySeam.x,smoothstep(faceSeam.w,bodySeam.y,y));
}`
export function systemRenderer(){
 const scene=new T.Scene(),root=new T.Group(),images=new Map()
 scene.add(root)
 const faceSeam=new T.Vector4(),bodySeam=new T.Vector4(),jawLine=Array.from({length:9},()=>new T.Vector2())
 const joint=segments.map(()=>new T.Matrix4()),visible=segments.map(()=>1)
 const uniforms={joint,tracked:0,visibleBone:visible,chestWidth:1,faceSeam,bodySeam,jawLine}
 let current='',active=[],failed=false,lens,lensPromise
 async function prepare(key){
  if(!images.has(key)){
   const data=await load(key)
   if(images.has(key))return
   const m=specimen(data,uniforms)
   const mat=m.material
   mat.vertexShader=mat.vertexShader.slice(0,mat.vertexShader.indexOf('void main'))+skin
   mat.fragmentShader='varying float coverage;\nuniform float tracked;\nuniform float visibleBone[13];\n'+mat.fragmentShader
    .replace('void main(){',splitShader+'\nvoid main(){ if(coverage<.55||(tracked>.5&&((visibleBone[0]<.5&&P.y<1.494)||behindFace())))discard;')
    .replace('gl_FragCoord.x-clipX','gl_FragCoord.x-seamX()')
   m.frustumCulled=false;m.visible=false;root.add(m);images.set(key,m)
  }
 }
 async function select(key){
  if(key===current&&!failed)return
  current=key;active=[];failed=false
  if(key==='original')return
  if(isLens(key)){
   try{
    lens=await (lensPromise??=makeLens({root,skin,splitShader,uniforms}))
    if(current!==key)return
    for(const m of images.values())m.visible=false
    active=[lens.body]
   }catch(error){lensPromise=null;if(current===key)failed=true;console.error(error)}
   return
  }
  lens?.hide()
  const layers=key==='vascular'?['bones','veins','arteries']:key==='dual'?['bones','muscles']:key==='bones'?['bones']:['bones',key]
  try{
   await Promise.all(layers.map(prepare))
   if(current!==key)return
   for(const m of images.values())m.visible=false
   layers.forEach((k,i)=>{
    const m=images.get(k),ghost=k==='bones'&&key!=='bones'&&!['muscles','dual'].includes(key)
    style(m,{ghost:ghost?.76:0})
    m.renderOrder=i;m.visible=true
    m.onBeforeRender=i===1&&!['bones','muscles','dual'].includes(key)?(r=>r.clearDepth()):()=>{}
    active.push(m)
   })
  }catch(e){if(current===key)failed=true;console.error(e)}
 }
 const pivot=new T.Vector3()
 let lastPoints=null,lastProfile=null,lastWidth=1,lastHead=1,solved=null
 function draw({key,source,points,profile,outline,frame,solve,render,camera,c,w,h,angles,fit,detail,zoom,headDetail=false,labels=false,ar=false,low=0,high=w,hands=[]}){
  if(key==='original')return ''
  if(current!==key)select(key)
  if(!active.length)return failed?'layerError':'loadingLayer'
  const demo=source==='demo'||detail
  if(demo){
   const sc=(headDetail?2920:detail?1050:498)*fit.size
   root.scale.setScalar(sc);root.rotation.set(angles.rx,angles.ry,0,'ZXY')
   pivot.set(0,headDetail?1.601:detail?1.35:.86,headDetail?-.01:0).multiplyScalar(sc).applyQuaternion(root.quaternion)
   root.position.set(fit.horiz*w,h/2-560-fit.vert*h,0).sub(pivot)
  }else{
   if(!points&&!profile?.facial)return 'seeBody'
   if(points!==lastPoints||profile!==lastProfile||fit.bodyWidth!==lastWidth||fit.headSize!==lastHead){
    lastPoints=points;lastProfile=profile;lastWidth=fit.bodyWidth;lastHead=fit.headSize
    solved=(points&&solve(points,rest,profile,lastWidth,lastHead))||faceOnly(profile?.facial,rest,lastHead)
   }
   if(!solved)return 'seeBody'
   const torso=solved.torso
   segments.forEach((n,i)=>{
    const m=solved[n];visible[i]=m&&(!solved.headOnly||n==='head')?1:0
    const parent=n.startsWith('fore')?'arm'+n.at(-1):n.startsWith('shin')?'thigh'+n.at(-1):n.startsWith('foot')?'shin'+n.at(-1):'torso'
    joint[i].copy(m||solved[parent]||torso)
   })
   root.rotation.set(0,0,0);root.scale.setScalar(1)
   // Keep per-person corrections relative to the body, so they scale as
   // the wearer moves. The camera and endpoints never move with width.
   const dx=fit.horiz*solved.shoulderSpan,dy=fit.vert*solved.shoulderSpan
   root.position.set(-w/2+dx,h/2-dy,0)
   const shoulders=pivot.set(0,rest.shoulderL[1],rest.shoulderL[2]).applyMatrix4(torso)
   const chestX=shoulders.x+dx,chestY=-shoulders.y+dy
   if(solved.head){
    const eyes=new T.Vector3(...rest.eyeCenter).applyMatrix4(solved.head)
    const chin=new T.Vector3(0,rest.chinY,.0765).applyMatrix4(solved.head)
    faceSeam.set(eyes.x+dx,-eyes.y+dy,chin.x+dx,Math.max(-eyes.y+1,-chin.y)+dy)
   }else faceSeam.set(chestX,chestY-2,chestX,chestY-1)
   // Only mask the collar where the projected shoulder girdle can cross
   // the jaw. Keep the cervical spine connected in an ordinary upright pose.
   const overlap=!solved.headOnly&&chestY-faceSeam.w<.25*solved.shoulderSpan
   const jaw=overlap&&profile?.facial?.jaw
   if(jaw)jaw.forEach((p,i)=>jawLine[i].set(p.x+dx,-p.y+dy))
   bodySeam.set(chestX,Math.max(chestY,faceSeam.w+.09*solved.shoulderSpan),jaw?1:0,h)
  }
  const tracking={tracked:demo?0:1,chestWidth:demo?1:solved.chestWidth*fit.bodyWidth}
  if(isLens(key)){
   lens.place({mapped:key==='brainmap',demo,solved,headDetail,hands,frame,w,h})
   style(lens.body,tracking)
  }else for(const m of active)style(m,{...tracking,clipSide:key==='dual'&&m.name==='muscles'?1:0,clipX:w*(.5+fit.horiz),sizeBias:['arteries','veins','lymph','nerves'].includes(m.name)?(demo&&!detail?.00063:.00025):0})
  render.render(scene,camera)
  c.save()
  c.globalAlpha=demo&&!isLens(key)?1:fit.opacity
  c.drawImage(demo?render.domElement:outline.composite(render.domElement,frame),0,0)
  c.restore()
  if(labels&&isLens(key))lens.annotate(c,w,h,ar,low,high)
  return ''
 }
 return {select,draw}
}

