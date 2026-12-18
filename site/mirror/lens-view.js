import * as T from '../lib/three.js'
import {buildHead} from '../lens/model.js'
import {load,regionShape} from '../geometry.js'

export const lensKeys=['xray','brainmap']
export const isLens=key=>lensKeys.includes(key)

export function registerLens(words,sections,aliases,facts){
  sections.systems.push(...lensKeys)
  Object.assign(words,{
    xray:['الأشعة','X-ray'],brainmap:['خريطة الدماغ','Brain map'],
    half:['نصف الصورة','Half image'],original:['الصورة الأصلية','Original'],
    onLeft:['اليسار','Left'],onRight:['اليمين','Right'],
    swapLayers:['تبديل الجانبين','Swap sides'],
    centerLine:['إعادة الفاصل إلى المنتصف','Center divider'],
    divider:['موضع الفاصل','Divider position'],
    splitHint:['اسحب الفاصل على الصورة، أو بدّل الجانبين بالسهمين.','Drag the divider on the image or use the arrows to swap sides.'],
    emptyHalf:['اسحب الفاصل. شغّل الكاميرا أو افتح ملفًا لتحلّ صورتك محلّ نموذج المعاينة.','Drag the divider. Start the camera or open a file to replace the preview with your image.'],
    lensHint:['اسحب للتدوير أو اضغط «تكبير» لرؤية الرأس عن قرب.','Drag to rotate or choose Zoom to see the head up close.'],
    lensLive:['أظهر عينيك وذقنك. من «ضبط» يمكنك تعديل حجم الرأس والشفافية.','Keep your eyes and chin visible. Use Fit for head size and opacity.']
  })
  Object.assign(facts,{
    xray:['تعرض الأشعة نموذجًا شفافًا للعظام مع الدماغ. هذه محاكاة تعليمية تقريبية.','This educational overlay shows a translucent skeleton and a model of the brain.'],
    brainmap:['تُميّز الألوان أجزاء محددة من نموذج الدماغ ولا تقيس نشاط الدماغ أو المشاعر.','Colors identify selected parts of the brain model. This view does not measure brain activity or emotions.']
  })
  Object.assign(aliases,{xray:'xray|x-ray|الاشعه|اشعه',brainmap:'خريطه الدماغ|brain map'})
}

// Keep the atlas head and body in the same coordinate system. Replace the
// skull portion of the body with the more detailed set from Anatomy Lens.
export async function makeLens({root,skin,splitShader,uniforms}){
  const [model,bones]=await Promise.all([buildHead(),load('bones')])
  const {head,parts}=model
  const below=regionShape(bones,bones.parts.filter(p=>p.box[4]<1.49||/atlas \(c1\)|axis \(c2\)|vertebra/i.test(p.name)))
  const mat=parts.skull.material.clone()
  // Keep the rest-pose fingers out of the frame when their landmarks replace them.
  mat.uniforms.digits={value:0}
  const finger=new Uint8Array(bones.g.attributes.position.count)
  for(const p of bones.parts)if(/metacarpal|phalanx of .*finger/i.test(p.name)&&!/foot/i.test(p.name))
    finger.fill(1,p.v,bones.parts[p.id+1]?.v??finger.length)
  below.g.setAttribute('finger',new T.BufferAttribute(finger,1))
  for(const [name,value] of Object.entries({...uniforms,sizeBias:0}))mat.uniforms[name]={value}
  mat.vertexShader=mat.vertexShader.split('void main()')[0]+
    'uniform float sizeBias;attribute float finger;varying float isFinger;\n'+skin.replace('part=region;tone=pigment;','area=0.;isFinger=finger;')
  mat.fragmentShader='uniform float digits;varying float isFinger;varying float coverage;\nuniform float tracked;\nuniform float visibleBone[13];\nuniform float clipX;\n'+
    mat.fragmentShader.replace('void main(){',splitShader+'\nvoid main(){if(digits*isFinger>.5||coverage<.55||(tracked>.5&&(visibleBone[0]<.5||behindFace()))) discard;')
  const body=new T.Mesh(below.g,mat)
  mat.fragmentShader=mat.fragmentShader.replace('gl_FragColor=vec4(color,alpha);','gl_FragColor=vec4(color,min(1.,alpha*1.65));')
  body.frustumCulled=false
  body.name='xray'
  body.renderOrder=-2
  body.visible=head.visible=false
  root.add(body,head)
  let fingers
  function place({mapped,demo,solved,headDetail,hands,frame,w,h}){
    const list=demo?[]:hands
    if(list.length&&!fingers){
      fingers=model.createHands()
      for(const m of fingers.object.children)m.renderOrder=6
      root.parent.add(fingers.object)
    }
    fingers?.update(list,frame,w,h)
    mat.uniforms.digits.value=list.length?1:0
    head.visible=demo||!!solved?.head
    body.visible=!headDetail&&(demo||!solved?.headOnly)
    if(demo||!solved?.head)head.matrix.identity()
    else head.matrix.copy(solved.head)
    head.matrixWorldNeedsUpdate=true
    model.uniforms.mapped.value=mat.uniforms.mapped.value=Number(mapped)
    model.uniforms.portrait.value=mat.uniforms.portrait.value=Number(!demo)
    parts.muscles.visible=false
    parts.eyes.visible=mapped
  }
  function hide(){body.visible=head.visible=false;if(fingers)fingers.object.visible=false}
  function annotate(c,w,h,ar,low=0,high=w){
    if(!head.visible)return
    const m=head.matrixWorld,scale=m.getMaxScaleOnAxis()
    const radius=scale*.105
    if(radius<55)return
    const oblique=Math.abs(m.elements[2])>scale*.44
    const facing=m.elements[2]>0?-1:1
    const mapped=model.uniforms.mapped.value
    const lanes=[[],[]]
    for(const label of model.labels){
      if(!parts[label.layer].visible||(label.mode!==2&&label.mode!==mapped))continue
      if(!oblique&&/Cerebellum|occipital|parietal lobe/i.test(label.name))continue
      const side=label.side*(oblique?facing:1)
      const pin=label.pins[oblique?Number(facing<0):Number(side>0)].clone().applyMatrix4(m)
      const x=pin.x+w/2,y=h/2-pin.y
      if(x<low+6||x>high-6||y<102||y>1020)continue
      const lane=low>0?1:high<w?0:Number(side>0)
      lanes[lane].push({x,y,text:label.name.split('|')[ar?1:0],color:mapped?label.tint:'#f1f5fc'})
    }
    c.save()
    c.font='bold '+(ar?22:20)+'px Taj,Arial,sans-serif'
    c.direction=ar?'rtl':'ltr';c.textBaseline='middle';c.lineJoin='round'
    c.shadowColor='#000';c.shadowBlur=4
    for(const [index,items] of lanes.entries()){
      items.sort((a,b)=>a.y-b.y)
      const sign=index?1:-1, edge=index?w-22:22
      const maxW=Math.min(190,high-low-35)
      if(maxW<90)continue
      const gap=48
      let last=96
      for(let i=0;i<items.length;i++){
        const {x,y,text,color}=items[i]
        const ty=Math.min(1000-gap*(items.length-i-1),Math.max(last+gap,y))
        last=ty
        if(Math.abs(y-ty)>radius*1.2)continue
        const width=Math.min(maxW,c.measureText(text).width),end=edge-sign*(width+9)
        if(sign*(edge-x)<55)continue
        c.lineWidth=1.6;c.strokeStyle='#f1f6ffaf'
        c.beginPath();c.moveTo(x,y);c.lineTo((x+end)*.5,ty);c.lineTo(end,ty);c.stroke()
        c.fillStyle=color;c.beginPath();c.arc(x,y,3.5,0,Math.PI*2);c.fill()
        c.lineWidth=5;c.strokeStyle='#07090dc7'
        c.textAlign=index?'right':'left'
        c.strokeText(text,edge,ty,width);c.fillText(text,edge,ty,width)
      }
    }
    c.restore()
  }
  return {head,body,place,hide,annotate}
}
