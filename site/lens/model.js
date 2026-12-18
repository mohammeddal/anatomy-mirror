import * as T from '../lib/three.js'
import {load} from '../geometry.js'

// Use the same atlas coordinates and measured eye/chin pivots as the body mirror.
export const rest={eyeCenter:[0,1.591,.074],eyeSpan:.0622,chinY:1.4963}
export const center=new T.Vector3(0,1.601,-.01)
const vert=`
attribute float occlusion;
attribute float zone;
varying vec3 N, P;
varying float ao, area;
void main(){
  N=normalMatrix*normal;
  ao=occlusion;
  area=zone;
  P=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
// Colours are authored for direct display in the sRGB canvas. A diffuse pass
// gives the cortex depth. Low density bone faces keep it visible through the shell.
const frag=`
varying vec3 N,P;
varying float ao, area;
uniform float layer, mapped, portrait, miniature;
void main(){
  vec3 n=normalize(N);
  float rim=pow(1.-clamp(abs(n.z),0.,1.),2.);
  float key=clamp(.5+.5*dot(n,normalize(vec3(-.55,.85,.55))),0.,1.);
  float shine=pow(max(0.,dot(n,normalize(vec3(.36,.64,.77)))),19.);
  float bounce=pow(max(0.,dot(n,normalize(vec3(.83,-.52,-.12)))),3.);
  float cavity=smoothstep(.08,1.,ao);
  float light=.35+.62*key;
  vec3 color;
  float alpha=1.;
  if(layer<.5){
    bool hand=area>1.5;
    float teeth=area>.5&&!hand?1.:0.;
    float cranium=hand?0.:smoothstep(1.58,1.63,P.y);
    float body=light*(.37+.63*cavity);
    color=mix(vec3(.14,.38,.64),vec3(.75,.92,1.),body);
    color+=vec3(.39,.37,.35)*shine+vec3(.09,.14,.26)*bounce;
    color=mix(color,vec3(.96,.99,1.),min(1.,rim*1.5+.28*teeth+(hand?.35:0.)));
    alpha=(.058+.34*body*body+.1*teeth+(hand?.07:0.))*mix(1.,.38,cranium)
         +(.53+.27*cavity)*rim+.18*shine;
    alpha*=mix(1.,.72,mapped);
    if(!hand)alpha*=mix(1.,.42+.42*rim,portrait);
    if(!gl_FrontFacing)alpha*=.55;
    if(miniature>.5)alpha=min(1.,alpha*2.1+.13);
  }else if(layer<1.5){
    vec3 tone=vec3(1.,.45,.46);
    if(area>4.5)tone=vec3(.97,.49,.28);
    if(mapped>.5){
      tone=vec3(.49,.57,.67);
      if(area>.5&&area<1.5)tone=vec3(1.,.56,.29);
      if(area>1.5&&area<2.5)tone=vec3(.23,.9,.84);
      if(area>2.5&&area<3.5)tone=vec3(.96,.40,.54);
      if(area>3.5&&area<4.5)tone=vec3(.62,.48,1.);
      if(area>4.5)tone=vec3(1.,.74,.28);
    }
    vec3 low=tone*vec3(.47,.26,.40);
    color=mix(low,tone,smoothstep(.08,.77,key));
    color=mix(color,vec3(1.,.94,.85),.44*smoothstep(.67,1.,key));
    color*=.34+.65*sqrt(cavity);
    color+=vec3(.31,.20,.21)*shine+rim*(.15+.30*cavity)+vec3(.14,.09,.12)*bounce;
    alpha=mix(.94,.5,portrait);
  }else if(layer<2.5){
    vec3 pearl=mix(vec3(.09,.18,.27),vec3(.84,.96,1.),key);
    color=area>.5?mix(vec3(.04,.10,.23),vec3(.13,.94,.97),key):pearl;
    color=color*(.6+.4*cavity)+rim*.45+shine*.69;
    alpha=mix(.97,.48,portrait);
  }else{
    color=mix(vec3(.42,.04,.10),vec3(1.,.32,.2),key)*(.55+.48*cavity);
    color+=vec3(.37,.19,.16)*rim+vec3(.36,.17,.10)*shine;
    alpha=.24+.28*rim+.19*cavity;
  }
  gl_FragColor=vec4(color,alpha);
}`
// Share the full buffers. Only send indices for the requested head layers.
// Each area number is assigned by the name of the atlas part, never by a
// circular patch in image space. Unselected structures stay neutral.
function colorID(name){
  if(/^frontal lobe/i.test(name))return 1
  if(/^parietal lobe/i.test(name))return 2
  if(/^temporal lobe/i.test(name))return 3
  if(/^occipital lobe/i.test(name))return 4
  if(/^cerebellum/i.test(name))return 5
  return 0
}
function subset({g,parts},filter,zone){
  const use=parts.filter(filter)
  const geo=new T.BufferGeometry(),indices=new Uint32Array(use.reduce((s,p)=>s+p.len,0))
  let offset=0
  for(const p of use){
    indices.set(g.index.array.subarray(p.start,p.start+p.len),offset)
    offset+=p.len
  }
  for(const attr of ['position','normal','occlusion'])geo.setAttribute(attr,g.getAttribute(attr))
  geo.setAttribute('zone',zone)
  geo.setIndex(new T.BufferAttribute(indices,1))
  return geo
}
function zones({g,parts},key){
  const a=new Uint8Array(g.attributes.position.count)
  for(const p of parts)a.fill(key(p),p.v,parts[p.id+1]?.v??a.length)
  return new T.BufferAttribute(a,1)
}
export async function buildHead(){
  const [bone,neural,facial]=await Promise.all(['bones','nerves','muscles'].map(load))
  const head=new T.Group(), parts={}
  head.matrixAutoUpdate=false
  const uniforms={portrait:{value:0},mapped:{value:0},miniature:{value:0}}
  const make=(name,type,geo,order)=>{
    const material=new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,
      uniforms:{...uniforms,layer:{value:type}},transparent:true,
      depthWrite:type===1||type===2,depthTest:type!==0,
      side:type===0?T.DoubleSide:T.FrontSide})
    const mesh=new T.Mesh(geo,material)
    mesh.frustumCulled=false
    mesh.renderOrder=order
    head.add(mesh)
    parts[name]=mesh
  }
  const teeth=/canine|incisor|molar|tooth/i
  const fingers=/metacarpal|phalanx of .*finger/i
  const boneZone=zones(bone,p=>fingers.test(p.name)?2:teeth.test(p.name)?1:0)
  const neuralZone=zones(neural,p=>/^Iris/.test(p.name)?1:colorID(p.name))
  make('skull',0,subset(bone,p=>p.box[4]>1.49&&
    (/^(ethmoid bone|frontal bone|inferior nasal concha|lacrimal bone|maxilla|nasal bone|occipital bone|palatine bone|parietal bone|sphenoid bone|temporal bone|vomer|zygomatic bone|mandible)/i.test(p.name)||teeth.test(p.name)),boneZone),3)
  make('brain',1,subset(neural,p=>p.box[4]>1.48&&
    /^(frontal|parietal|temporal|occipital) lobe|^cingulate gyrus|^insula|^corpus callosum|^cerebral white matter|^cerebellum|^midbrain|^pons|^medulla oblongata/i.test(p.name),neuralZone),1)
  make('eyes',2,subset(neural,p=>/^(sclera|iris|lens[.]|optic nerve)/i.test(p.name),neuralZone),2)
  make('muscles',3,subset(facial,p=>/masseter|^temporalis muscle|^frontalis muscle|orbicularis|^zygomaticus|^mentalis muscle|^nasalis muscle|corrugator supercilii|^procerus|depressor anguli oris|^risorius|levator labii superioris/i.test(p.name),zones(facial,()=>0)),4)
  // Pin callouts to actual mesh vertices on the desired side. Bbox centres
  // alone can put the mandible marker in empty space between its branches.
  function pin(layer,match,target){
    const source=layer==='skull'?bone:layer==='muscles'?facial:neural
    const find=side=>{
      const goal=new T.Vector3(target[0]*side,target[1],target[2])
      const v=new T.Vector3(),out=new T.Vector3()
      let best=Infinity
      for(const p of source.parts)if(match.test(p.name)){
        for(let i=p.v;i<(source.parts[p.id+1]?.v??source.g.attributes.position.count);i++){
          v.fromBufferAttribute(source.g.attributes.position,i)
          const dist=v.distanceToSquared(goal)
          if(dist<best){best=dist;out.copy(v)}
        }
      }
      if(!Number.isFinite(best))throw Error('Atlas name missing '+match)
      return out
    }
    return [find(-1),find(1)]
  }
  const labels=[]
  const label=(mode,layer,name,re,v,side,tint='#deefff')=>labels.push({mode,layer,name,pins:pin(layer,re,v),side,tint})
  label(0,'skull','Frontal bone|العظم الجبهي',/^frontal bone/i,[.025,1.631,.078],1)
  label(0,'skull','Parietal bone|العظم الجداري',/^parietal bone/i,[.057,1.663,-.045],-1)
  label(0,'skull','Nasal bone|عظم الأنف',/^nasal bone/i,[.008,1.582,.085],1)
  label(0,'skull','Maxilla|الفك العلوي',/^maxilla/i,[.019,1.548,.08],1)
  label(0,'skull','Temporal bone|العظم الصدغي',/^temporal bone/i,[.068,1.599,.008],-1)
  label(0,'skull','Mandible|الفك السفلي',/^mandible/i,[.042,1.517,.035],-1)
  label(0,'brain','Frontal lobe|الفص الجبهي',/^frontal lobe/i,[.043,1.668,.043],1,'#ff9d9f')
  label(0,'brain','Cerebellum|المخيخ',/^cerebellum/i,[.044,1.569,-.076],-1,'#ff9d82')
  label(1,'brain','Frontal lobe|الفص الجبهي',/^frontal lobe/i,[.042,1.657,.047],1,'#ff9b64')
  label(1,'brain','Parietal lobe|الفص الجداري',/^parietal lobe/i,[.044,1.67,-.055],-1,'#55eee0')
  label(1,'brain','Temporal lobe|الفص الصدغي',/^temporal lobe/i,[.062,1.603,.006],1,'#ff809b')
  label(1,'brain','Occipital lobe|الفص القذالي',/^occipital lobe/i,[.044,1.625,-.079],-1,'#b79aff')
  label(1,'brain','Cerebellum|المخيخ',/^cerebellum/i,[.044,1.569,-.076],-1,'#ffce71')
  label(1,'skull','Mandible|الفك السفلي',/^mandible/i,[.037,1.513,.053],1)
  label(2,'eyes','Sclera|الصُّلبة',/^sclera/i,[.039,1.59,.074],1)
  label(2,'muscles','Masseter|العضلة الماضغة',/^superficial part of masseter/i,[.053,1.544,.029],-1,'#ff8164')
  return {head,parts,uniforms,labels,createHands:()=>handModel(bone,boneZone,parts.skull.material)}
}


// Each finger segment is one atlas mesh. Find the long axis from the rest
// vertices so the bone can be oriented to its own tracked pair of joints.
function axisOf(bone,p){
  const pos=bone.g.attributes.position,cloud=[]
  const mean=new T.Vector3()
  for(let i=p.v;i<bone.parts[p.id+1].v;i++){
    const v=new T.Vector3().fromBufferAttribute(pos,i)
    cloud.push(v);mean.add(v)
  }
  mean.multiplyScalar(1/cloud.length)
  const axis=new T.Vector3(0,-1,0)
  for(const v of cloud)v.sub(mean)
  for(let i=0;i<9;i++){
    const next=new T.Vector3()
    for(const v of cloud)next.addScaledVector(v,v.dot(axis))
    axis.copy(next.normalize())
  }
  const projected=cloud.map(v=>axis.dot(v)),a=Math.min(...projected),b=Math.max(...projected)
  return {axis,length:b-a,pivot:mean.addScaledVector(axis,(a+b)/2)}
}
function handModel(bone,zone,material){
  const object=new T.Group(),digits=[]
  for(const part of bone.parts){
    const m=part.name.match(/([1-5])(?:st|d|rd|th) (?:metacarpal bone|finger)/i)
    if(!m||part.box[0]<0)continue
    const digit=+m[1]-1
    const joint=/metacarpal/.test(part.name)?0:/Proximal/.test(part.name)?1:/Middle/.test(part.name)?2:3
    const geo=subset(bone,p=>p===part,zone)
    const pair=[0,1].map(()=>{
      const mesh=new T.Mesh(geo,material)
      mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;object.add(mesh)
      return mesh
    })
    digits.push({...axisOf(bone,part),pair,digit,joint})
  }
  function update(list,frame,w,h){
    object.visible=!!list.length
    if(!object.visible)return
    const sets=list.map(points=>points.map(p=>new T.Vector3(frame.x+p.x*frame.w-w/2,h/2-frame.y-p.y*frame.h,-p.z*frame.w)))
    for(const {pair,digit,joint,axis,length,pivot} of digits){
      for(let i=0;i<2;i++){
        const mesh=pair[i],pts=sets[i]
        mesh.visible=!!pts
        if(!pts)continue
        const idx=1+digit*4
        let start,end
        if(!joint){
          start=pts[0].clone().lerp(pts[idx],digit?.23:.12)
          end=pts[idx]
          if(!digit){start=pts[1];end=pts[2]}
        }else{
          const to=idx+joint+(!digit&&joint===1?1:0)
          start=pts[to-1];end=pts[to]
        }
        const at=start.clone().lerp(end,.5)
        const delta=end.clone().sub(start),distance=delta.length()
        if(distance<1){mesh.visible=false;continue}
        const s=distance*(joint===3?.84:.94)/length
        const q=new T.Quaternion().setFromUnitVectors(axis,delta.normalize())
        mesh.matrix.compose(at,q,new T.Vector3().setScalar(s))
        mesh.matrix.multiply(new T.Matrix4().makeTranslation(-pivot.x,-pivot.y,-pivot.z))
        mesh.matrixWorldNeedsUpdate=true
      }
    }
  }
  return {object,update,get visible(){return object.visible}}
}
