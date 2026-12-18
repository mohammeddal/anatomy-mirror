// All outline measurements are fractions of the original image width. They
// do not change with a manual preview crop, or with the size of the canvas.
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
const median=a=>a.sort((a,b)=>a-b)[a.length>>1]
const mid=(a,b)=>({x:(a.x+b.x)*.5,y:(a.y+b.y)*.5})
const mix=(a,b,t)=>({x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y)})
const length=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export function measureBody(marks,{width:w,height:h,data},crop=1){
 const p=marks.map(m=>({x:m.x*w,y:m.y*h}))
 const seen=i=>marks[i].visibility>.45&&p[i].x>0&&p[i].x<w&&p[i].y>0&&p[i].y<h
 const center=mid(p[11],p[12]),span=length(p[11],p[12])
 const inside=(x,y)=>x>=0&&x<w&&y>=0&&y<h&&data[Math.floor(y)*w+Math.floor(x)]>.48
 if(span<9||!inside(center.x,center.y))return null
 // Stop at the first background boundary on either side of the segment.
 // Reject edges cut off by the camera and joined contours (arm against ribs).
 function cross(a,dx,dy,limit){
  if(!inside(a.x,a.y))return 0
  let diameter=0
  for(const sign of [-1,1]){
   let d=1
   for(;d<=limit;d++){
    const x=a.x+d*dx*sign,y=a.y+d*dy*sign
    if(x<1||x>=w-1||y<1||y>=h-1)return 0
    if(!inside(x,y))break
   }
   if(d>limit)return 0
   diameter+=d-.5
  }
  return diameter
 }
 const profile={limbs:{}}
 if(seen(2)&&seen(5)){
  const eyes=mid(p[2],p[5])
  const widths=[-.05,0,.05].map(offset=>cross({x:eyes.x,y:eyes.y+span*offset},1,0,span*.65)).filter(Boolean)
  if(widths.length>=2)profile.face=median(widths)*crop/w
 }
 const axis={x:(p[11].x-p[12].x)/span,y:(p[11].y-p[12].y)/span}
 const hips=seen(23)&&seen(24)?mid(p[23],p[24]):{x:center.x-axis.y*span*1.5,y:center.y+Math.abs(axis.x)*span*1.5}
 const torso=length(center,hips)
 // At rib height, arms held at the sides add width to the silhouette. Only
 // trust a section when its edges are close to where the rib cage can be.
 if(torso>span*.75&&torso<span*2.2){
  const widths=[.24,.31,.38,.44].map(t=>cross(mix(center,hips,t),axis.x,axis.y,span*.9)).filter(Boolean)
  if(widths.length>=2){
   const ratio=median(widths)/span
   const armsDown=[13,14].every(i=>seen(i)&&p[i].y-center.y>span*.35)
   const reference=armsDown&&ratio>1.14?1.36:.97
   if(ratio>.57&&ratio<1.72)profile.chest=clamp(ratio/reference,.80,1.16)
  }
 }
 for(const [a,b] of [[11,13],[12,14],[13,15],[14,16],[23,25],[24,26],[25,27],[26,28]]){
  if(!seen(a)||!seen(b))continue
  const l=length(p[a],p[b])
  if(l<.35*span)continue
  const dx=(p[a].y-p[b].y)/l,dy=(p[b].x-p[a].x)/l
  const widths=[.34,.47,.59,.68].map(t=>cross(mix(p[a],p[b],t),dx,dy,span*(a<23?.24:.33))).filter(v=>v>3)
  if(widths.length>=2)profile.limbs[b]=median(widths)*crop/w
 }
 return profile
}

export function filterProfile(current,previous,points,old){
 if(!current||!previous||!points||!old)return current
 // Only filter small changes. A real change of distance needs the current
 // frame's dimensions immediately.
 const span=v=>length(v[11],v[12])
 const ratio=span(points)/Math.max(.001,span(old))
 if(ratio<.87||ratio>1.13)return current
 const blend=(v,last,k)=>!v||!last?v:.47*v+.53*last*k
 current.face=blend(current.face,previous.face,ratio)
 current.chest=blend(current.chest,previous.chest,1)
 for(const i of Object.keys(current.limbs))current.limbs[i]=blend(current.limbs[i],previous.limbs[i],ratio)
 return current
}

export function projectProfile(profile,frame){
 if(!profile)return null
 const limbs={}
 for(const [i,x] of Object.entries(profile.limbs))limbs[i]=x*frame.w
 return {face:profile.face*frame.w||0,chest:profile.chest||1,limbs}
}

// Reuse the two buffers. Mask and pose always come from the same frame.
export function bodyOutline(W,H){
 const alpha=document.createElement('canvas'),out=document.createElement('canvas')
 out.width=W;out.height=H
 const paint=alpha.getContext('2d'),layer=out.getContext('2d')
 let pixels=null,region=1,valid=false
 function update(marks,mask,crop){
  valid=false
  if(!mask||!marks)return null
  const {width:w,height:h}=mask,data=mask.getAsFloat32Array()
  const profile=measureBody(marks,{width:w,height:h,data},crop)
  if(!profile)return null
  const step=Math.max(w,h)>480?2:1
  const aw=Math.ceil(w/step),ah=Math.ceil(h/step)
  if(alpha.width!==aw||alpha.height!==ah||!pixels){
   alpha.width=aw;alpha.height=ah;pixels=paint.createImageData(aw,ah)
  }
  let i=3
  for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step,i+=4)
   pixels.data[i]=(data[y*w+x]-.12)*740
  paint.putImageData(pixels,0,0)
  region=crop;valid=true
  return profile
 }
 function composite(image,frame){
  if(!valid||!frame)return image
  layer.globalCompositeOperation='copy'
  layer.drawImage(image,0,0)
  layer.globalCompositeOperation='destination-in'
  const inset=(1-region)*.5
  layer.drawImage(alpha,frame.x+inset*frame.w,frame.y+inset*frame.h,frame.w*region,frame.h*region)
  return out
 }
 function clear(){
  valid=false;pixels=null;alpha.width=0;layer.clearRect(0,0,W,H)
 }
 return {update,composite,clear}
}
