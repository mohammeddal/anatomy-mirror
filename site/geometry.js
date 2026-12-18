import * as T from './lib/three.js'
import {MeshoptDecoder as decoder} from './lib/decode.js'
const base=new URL('./atlas/',import.meta.url)
const requests=new Map()
export const names=['bones','muscles','joints','veins','arteries','nerves','organs','lymph']
// Display colours are sRGB. Use part names so a re-packed catalogue can change its ordering.
function enamel(key,{name:n,box}){
 switch(key){
  case 'bones':return /tooth|molar|incisor|canine/i.test(n)?0xfff9ed:0xffe8c5
  case 'muscles':
   if(/tend[oi]|aponeurosis|fascia|linea alba|retinaculum|raphe|iliotibial tract|sheath/i.test(n))return 0xefd6bf
   if(/deltoid|trapezius|masseter|oblique|triceps/i.test(n))return 0xf05b47
   return /pectoralis|femoris|platysma|biceps/i.test(n)?0xe34539:0xdf3c3f
  case 'joints':return /capsule/i.test(n)?0x22cbbd:/disc|cartilage|nucleus|meniscus/i.test(n)?0x71c5ff:0x8ae7d4
  case 'veins':return /jugular|cava|femoral|iliac|subclavian/i.test(n)?0x388afe:0x46b0ff
  case 'arteries':return /aort|carotid|iliac/i.test(n)?0xff333b:0xff5445
  case 'nerves':
   if(/cornea|anterior chamber of eyeball|anterior segment of eyeball|iris/i.test(n))return 0x6596a3
   if(/vitreous|lens|retina|sclera|eyeball/i.test(n))return 0xf1f1e7
   if(/lacrimal|auditory|cochlea|vestibule/i.test(n)&&!/nerve/i.test(n))return 0xe5ab83
   return /nerve|branch|root|plexus|ganglion|ramus|cord|^optic /i.test(n)||box[4]<1.51?0xffc235:/cerebell|vermis/i.test(n)?0xef7b79:0xff9e8b
  case 'lymph':return 0x50e37e
  case 'organs':
   if(/bronch|trach/i.test(n))return 0x70c7ce
   if(/lung/i.test(n))return /superior/i.test(n)?0xff9a94:0xeb7c83
   if(/leaflet|valve/i.test(n))return 0xffd2ae
   if(/atrium|ventric|papillary/i.test(n))return /right/i.test(n)?0xd9424a:0xeb5450
   if(/liver/i.test(n))return 0xab4038
   if(/kidney/i.test(n))return 0xc74445
   if(/gallbladder/i.test(n))return 0x80bf54
   if(/pancrea|bladder/i.test(n))return 0xffbc52
   if(/thyroid|thymus|spleen/i.test(n))return 0xc1619b
   if(/colon/i.test(n))return 0xcd7f62
   if(/stomach|oesophag/i.test(n))return 0xff9376
   return 0xffad78
 }
 return 0xffffff
}
async function fetchAsset(path){
 const r=await fetch(new URL(path,base))
 if(!r.ok)throw Error('Unavailable asset '+path)
 return path.endsWith('.json')?r.json():r.arrayBuffer()
}
// Atlas data are in metres. All systems share an origin and a pose.
async function openAtlas(key){
 const [buffer,parts]=await Promise.all([fetchAsset(key+'.bin'),fetchAsset(key+'.json'),decoder.ready])
 const [nv,ni,bytes]=new Uint32Array(buffer,0,3)
 const src=new Uint8Array(nv*12),indices=new Uint32Array(ni)
 decoder.decodeVertexBuffer(src,nv,12,new Uint8Array(buffer,12,bytes))
 decoder.decodeIndexBuffer(new Uint8Array(indices.buffer),ni,4,new Uint8Array(buffer,12+bytes))
 const v=new DataView(src.buffer),pos=new Float32Array(nv*3),norm=new Int8Array(nv*3),ao=new Uint8Array(nv),ids=new Uint16Array(nv)
 for(let i=0;i<nv;i++){
  for(let a=0;a<3;a++){pos[i*3+a]=v.getInt16(i*12+a*2,true)/18000;norm[i*3+a]=v.getInt8(i*12+6+a)}
  ao[i]=v.getUint8(i*12+9);ids[i]=v.getUint16(i*12+10,true)
 }
 const pigments=parts.map(p=>enamel(key,p)),rgb=new Uint8Array(nv*3)
 for(let i=0;i<nv;i++){
  const color=pigments[ids[i]]
  rgb[3*i]=color>>16;rgb[3*i+1]=color>>8;rgb[3*i+2]=color
 }
 const g=new T.BufferGeometry()
 g.setAttribute('pigment',new T.BufferAttribute(rgb,3,true))
 g.setIndex(new T.BufferAttribute(indices,1))
 for(const [k,data,n,normalized] of [['position',pos,3,false],['normal',norm,3,true],['occlusion',ao,1,true],['region',ids,1,false]])g.setAttribute(k,new T.BufferAttribute(data,n,normalized))
 g.computeBoundingSphere()
 parts.forEach((p,i)=>{p.id=i;p.key=key;p.center=new T.Vector3(...p.box.slice(0,3)).lerp(new T.Vector3(...p.box.slice(3)),.5)})
 return {key,g,parts}
}
export function load(key){
 if(!requests.has(key))requests.set(key,openAtlas(key).catch(e=>{requests.delete(key);throw e}))
 return requests.get(key)
}
const vert=`
attribute float occlusion;
attribute vec3 pigment;
attribute float region;
varying vec3 N,P,tone;
varying float ao,part;
uniform float sizeBias;
void main(){
 vec3 pos=position+normal*sizeBias;
 P=position;
 N=normalMatrix*normal;
 ao=occlusion;part=region;tone=pigment;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
}`
const frag=`
uniform float systemID,clipX,clipSide,ghost,focus,isolate,lightMode,ink,crop;
varying vec3 N,P,tone;
varying float ao,part;
float noise(vec2 p) {return fract(52.982*fract(dot(vec2(.06711056,.00583715),p)));}
void main(){
 if(crop==1.&&P.x<.006)discard;
 if(crop==2.&&(P.x<.175||P.y>.97))discard;
 if(clipSide*(gl_FragCoord.x-clipX)<0.0)discard;
 if(isolate>.5&&abs(part-focus)>.4)discard;
 vec3 n=normalize(N);
 if(!gl_FrontFacing)n=-n;
 float rim=1.-abs(n.z);
 float nl=dot(n,normalize(vec3(-.56,.74,.51)));
 float lamp=smoothstep(-.43,1.,nl);
 float fill=max(dot(n,normalize(vec3(.35,-.6,.4))),0.);
 float back=max(dot(n,normalize(vec3(.82,.22,-.46))),0.);
 float spec=pow(max(0.,dot(n,normalize(vec3(-.36,.49,.85)))),24.);
 float side=pow(max(0.,dot(n,normalize(vec3(.9,.32,.2)))),10.);
 float shade=mix(clamp(ao*1.08,.08,1.),max(.68,ao),isolate);
 float glint=pow(rim,2.7)*.34;
 float bright=.135+.76*lamp+.17*fill+.72*pow(back,3.)+.19*spec+.24*side;
 float grain=noise(gl_FragCoord.xy);
 float tissue=fract(sin(floor(part+.5)*17.22)*1837.67);
 float luma=bright*(.19+.81*shade)+glint*(.2+.8*shade);
 // Satin bone, brushed muscle, and fine polished vessels.
 if(systemID==1.&&tone.g<.65){
   vec3 v=P*1100.;
   float f=(v.x*(.92-.36*abs(n.x))+v.z*.53+sin(v.y*.022+v.x*.011)*5.+v.y*.07);
   float fibre=sin(f*1.65)*.041+sin(f*.85)*.038;
   luma=(bright*(.79+.17*tissue)+.32*spec+fibre)*(.18+.82*shade)+glint*.63;
 }else if(systemID==2.){
   luma=luma*1.08+.12;
 }else if(systemID==3.||systemID==4.||(systemID==5.&&tone.b<.35)||systemID==7.){
   luma=.32+luma*.8+.22*spec;
 }else if(systemID==6.){
   luma=(.16+.84*shade)*(.035+bright*(.67+tissue*.36)+spec*.52)+glint*.86;
 }
 if(ghost>0.){
   luma=mix(mix(.072,.89,lightMode),mix(.40,.49,lightMode),min(1.,luma*.79+rim*.15));
   luma=mix(luma,mix(.075,.94,lightMode),1.-ghost);
 } else {
   if(focus>=0.)luma=abs(part-focus)<.4?luma*1.06+.15:luma*.48;
   luma-=lightMode*.098;
 }
 if(ghost==0.){
   luma=pow(max(.001,luma),1.18);
   luma=luma<.68?luma:.68+.32*(1.-exp(-3.05*(luma-.68)));
 }
 luma+=.022*(grain-.5);
 if(ink>0.){
   vec2 cell=fract(gl_FragCoord.xy/ink)-.5;
   if(length(cell)>.09+.47*clamp(luma,0.,1.))discard;
   luma=mix(.98,.13,lightMode);
 }
 // Soft warm bounce in the shadows and a cooler reflection at grazing angles.
 vec3 paint=vec3(luma);
 if(ghost==0.){
   float vessels=step(2.5,systemID)*(1.-step(5.5,systemID))+step(6.5,systemID);
   float soft=1.-step(1.5,systemID);
   float exposure=systemID==0.?1.0:systemID==6.?1.07:mix(1.15,1.22,vessels);
   float level=clamp(luma*exposure,0.,1.17);
   vec3 shadow=vec3(1.12,.86,.77);
   if(tone.b>tone.r||tone.g>tone.r)shadow=vec3(.66,.91,1.14);
   paint=tone*level*mix(shadow,vec3(1.),smoothstep(.05,.91,level));
   float gloss=spec*(.12+.066*(1.-soft))+.18*glint+.22*side+.29*smoothstep(.85,1.22,level);
   gloss*=systemID==0.?.31:systemID==6.?.68:.90;
   paint+=vec3(1.,.967,.946)*gloss*min(1.,shade*1.4)*min(1.,level*1.5);
   if(ink>0.)paint=mix(tone,vec3(1.),.10)*(1.-.25*lightMode);
   else if(lightMode>.5&&systemID>=2.)paint*=1.-.26*vessels-.07;
 }
 gl_FragColor=vec4(paint,1.);
}`
export function specimen(data,options={}){
 const {key,g,parts}=data
 const uniforms={}
 for(const [k,v] of Object.entries({systemID:names.indexOf(key),clipX:0,clipSide:0,ghost:0,focus:-1,isolate:0,lightMode:0,ink:0,crop:0,sizeBias:0,...options}))uniforms[k]={value:v}
 const mat=new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:frag,side:T.DoubleSide})
 const m=new T.Mesh(g,mat);m.name=key;m.userData.parts=parts
 return m
}
export function style(m,options){
 for(const [k,v] of Object.entries(options))m.material.uniforms[k].value=v
}
export function lookup(data,re){
 return data.parts.find(p=>re.test(p.name))
}
export function regionShape(data,parts){
 const g=new T.BufferGeometry()
 for (const [key,attr] of Object.entries(data.g.attributes))g.setAttribute(key,attr)
 const length=parts.reduce((s,p)=>s+p.len,0)
 const index=new Uint32Array(length)
 let offset=0
 for(const p of parts){index.set(data.g.index.array.subarray(p.start,p.start+p.len),offset);offset+=p.len}
 g.setIndex(new T.BufferAttribute(index,1))
 return {...data,g}
}
