import {fitFace} from './face-fit.js?v=3'
import * as THREE from '../lib/three.js'

// Fit the video in the portrait export. The field of view is independent of
// pose, visibility, and the selected anatomy layer. 100% shows the whole feed.
export function videoZoom(width,height,W,H){
 const fill=Math.max(W/width,H/height)/Math.min(W/width,H/height)
 return {initial:Math.round(Math.min(1.6,fill)*100),max:Math.max(200,Math.ceil(fill*100))}
}

export function videoFrame(width,height,W,H,zoom){
 const scale=Math.min(W/width,H/height)*zoom
 const w=width*scale,h=height*scale
 // Leave extra space below short landscape feeds for the caption.
 return {x:(W-w)/2,y:h<H?(H-h)*.43:(H-h)/2,w,h}
}

// A tighter detector input can recover a distant person. Undo that crop in
// sensor coordinates, including the width-relative depth of each landmark.
export function sensorPoints(marks,crop=1,world,aspect=1){
 const inset=(1-crop)/2
 // A normalized pose Z can vary wildly at the frame boundary. Scale local
 // joint depth using the projection of the *same* segment in both spaces.
 // The model's world coordinates supply orientation, never camera distance.
 let unit=0
 if(world?.length===marks.length){
  const s=world[11],t=world[12]
  const sw=Math.hypot(s.x-t.x,s.y-t.y)
  const projected=Math.hypot(marks[11].x-marks[12].x,(marks[11].y-marks[12].y)/aspect)
  if(sw>.085)unit=projected/sw
  if([23,24].every(i=>marks[i].visibility>.55&&marks[i].y<.99)){
   const spine=(a,h)=>Math.hypot(a[11].x+a[12].x-a[23].x-a[24].x,(a[11].y+a[12].y-a[23].y-a[24].y)/h)*.5
   const reference=spine(world,1)
   if(reference>.18){
    const factor=spine(marks,aspect)/reference
    unit=unit>0?Math.max(.72*factor,Math.min(1.30*factor,.55*factor+.45*unit)):factor
   }
  }
 }
 return marks.map((p,i)=>{
  const {x,y,visibility=1}=p
  const z=unit>0&&Number.isFinite(world[i].z)?world[i].z*unit:p.z
  const inView=x>=0&&x<=1&&y>=0&&y<=1
  // Off-screen endpoints can orient a visible partial limb, but must never
  // be used as torso or scale measurements.
  const beyondEdge=!inView&&visibility>.065&&x>-.65&&x<1.65&&y>-.80&&y<1.80
  return {x:inset+x*crop,y:inset+y*crop,z:Number.isFinite(z)?z*crop:0,visibility:inView?visibility:0,beyondEdge}
 })
}

export function projectBody(points,frame){
 if(!points)return null
 const {x,y,w,h}=frame
 // Depth is relative to the body, not a measurement of camera distance.
 const origin=(points[11].z+points[12].z)*.5
 return points.map(p=>({x:x+p.x*w,y:y+p.y*h,z:(p.z-origin)*w,visibility:p.visibility,beyondEdge:p.beyondEdge}))
}

// Smooth small landmark jitter in sensor space. Use current coordinates for
// large movements or a sudden change of scale so the rig doesn't trail behind.
export function filterBody(points,previous,aspect,dt){
 if(!previous||dt<=0||dt>.25)return points
 const length=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)/aspect)
 const span=p=>length(p[11],p[12])
 const width=Math.max(.025,span(points))
 const change=Math.abs(span(previous)-span(points))/width
 const still=1-Math.exp(-dt/.045)
 return points.map((p,i)=>{
  const old=previous[i]
  if(!old||p.visibility<.38||old.visibility<.38)return p
  const motion=Math.max(change,length(p,old)/width)
  const alpha=still+(1-still)*Math.min(1,motion/.065)
  return {x:old.x+(p.x-old.x)*alpha,y:old.y+(p.y-old.y)*alpha,
   z:old.z+(p.z-old.z)*alpha,visibility:p.visibility}
 })
}

// MediaPipe pixels -> x right, y up, z toward viewer. Keep the parent at (-W/2, H/2, 0).
const bounded=(x,min,max)=>Math.max(min,Math.min(max,x))

// Carry this wearer's observed proportions into a closer crop. Keep only a
// dimensionless ratio for the current video, never an image or a distance.
export function torsoRatio(points,aspect,last){
  if(!points||[11,12,23,24].some(i=>points[i].visibility<.68))return last
  const [a,b,l,r]=[11,12,23,24].map(i=>points[i])
  const span=Math.hypot(a.x-b.x,(a.y-b.y)/aspect,a.z-b.z)
  const vertical=(l.y+r.y-a.y-b.y)*.5/aspect
  const horizontal=(a.x+b.x-l.x-r.x)*.5
  if(span<.035||vertical<span||Math.abs(horizontal)>.36*vertical||Math.abs(a.z-b.z)>.65*span)return last
  const ratio=Math.hypot(horizontal,vertical)/span
  if(ratio<1.08||ratio>2.04)return last
  return last ? .86*last+.14*ratio : ratio
}

export function solveBody(pts, rests, profile=null, girth=1, headAdjust=1) {
  const V=THREE.Vector3, M=THREE.Matrix4, Q=THREE.Quaternion;
  const sub=(a,b)=>new V().subVectors(a,b), mid=(a,b)=>a.clone().lerp(b,.5);
  const good=(i,min=.38)=>{
    const p=pts?.[i];
    return p && Number.isFinite(p.x) && Number.isFinite(p.y) && (p.visibility??1)>=min;
  };
  const read=i=>{const p=pts[i];return new V(p.x,-p.y,Number.isFinite(p.z)?-p.z:0)};
  if(!rests||!good(11,.26)||!good(12,.26))return null;
  const both=good(23,.32)&&good(24,.32),one=good(23,.32)||good(24,.32);
  if(!one&&(!good(11,.5)||!good(12,.5)))return null;
  const r={};
  const names={S:'shoulder',E:'elbow',W:'wrist',H:'hip',K:'knee',A:'ankle',T:'toe'};
  for(const side of ['L','R'])for(const letter in names){
    const key=side+letter;
    const a=rests[key]??rests[names[letter]+side];
    if(a?.length===3&&a.every(Number.isFinite))r[key]=new V(...a);
  }
  if(!r.LS||!r.RS||!r.LH||!r.RH)return null;
  const rs=mid(r.LS,r.RS),rh=mid(r.LH,r.RH),ru=sub(r.LS,r.RS),rv=sub(rs,rh);
  const rw=ru.length(),rlen=rv.length(),hipRatio=r.LH.distanceTo(r.RH)/rw;
  if(!(rw>1e-7&&rlen>1e-7&&hipRatio>0))return null;
  let s=mid(read(11),read(12)),u=sub(read(11),read(12));
  // A noisy shoulder Z can double the width of the skull and rib cage.
  // Bound only the depth component using a second visible length on the
  // model. The measured screen positions always stay at the shoulders.
  const limitShoulderDepth=expected=>{
    const limit=Math.sqrt(Math.max(0,(1.12*expected)**2-u.x*u.x-u.y*u.y));
    u.z=Math.sign(u.z)*Math.min(Math.abs(u.z),limit);
  };
  let v;
  if(both)v=sub(s,mid(read(23),read(24)));
  else if(one){
    const left=good(23,.32);
    v=sub(s,read(left?23:24).addScaledVector(u,(left?-.5:.5)*hipRatio));
  }else{
    const eyeHeight=rests.eyeCenter?.[1]-rs.y;
    if(eyeHeight>0&&good(2)&&good(5)){
      const eyes=mid(read(2),read(5));
      const distance=Math.hypot(eyes.x-s.x,eyes.y-s.y);
      limitShoulderDepth(distance*rw/eyeHeight);
    }else{
      // No second scale reference in this crop. Avoid growing the torso
      // from relative depth alone when only the shoulders are visible.
      limitShoulderDepth(Math.hypot(u.x,u.y)*1.2);
    }
    // In a seated webcam crop, infer only the torso length from shoulder width.
    // Keep it roughly upright even when a profile makes the shoulder line steep.
    const side=u.x<0?-1:1,tilt=Math.atan2(u.y*side,Math.abs(u.x))*.70;
    const roll=Math.max(-.54,Math.min(.54,tilt));
    const estimatedLength=u.length()*(profile?.torsoRatio||rlen/rw)
    v=new V(-Math.sin(roll),Math.cos(roll),0).multiplyScalar(estimatedLength);
  }
  // A single hip cannot determine forward lean. Even for two hips keep
  // outlying depth estimates from dominating the observed torso length.
  const projectedSpine=Math.hypot(v.x,v.y)
  if(one&&!both)v.z=0
  if(both)v.z=bounded(v.z,-.58*projectedSpine,.58*projectedSpine)
  const hips=both?sub(read(23),read(24)):u.clone().multiplyScalar(hipRatio);
  // Sign of horizontal screen span relative to the spine handles roll and mirroring.
  const span=u.clone().addScaledVector(hips,.55);
  const flip=span.x*v.y-span.y*v.x<0;
  if(flip){u.negate();hips.negate()}
  // Keep the measured shoulder span in the image. The pelvis can stabilize
  // twist in depth, but its apparent width must not resize the shoulders.
  if(both)u.z+=.18*(hips.z/hipRatio-u.z);
  if(one)limitShoulderDepth(v.length()*rw/rlen);
  const height=v.length(),width=u.length();
  if(height<6||width<3)return null;
  const scaleY=height/rlen,scaleX=width/rw;
  const size=Math.min(1.26*scaleY,Math.max(.74*scaleY,.62*scaleX+.38*scaleY));
  const rn=new V().crossVectors(ru,rv),n=new V().crossVectors(u,v);
  if(rn.length()<.08*rw*rlen||n.length()<.08*height*width)return null;
  rn.normalize();n.normalize();
  // Preserve both spine endpoints exactly, allowing for mild torso shear in projection.
  const basis=(a,b,c)=>new M().makeBasis(a,b,c);
  const torso=basis(u,v,n.clone().multiplyScalar(size))
    .multiply(basis(ru,rv,rn).invert());
  torso.setPosition(sub(s,rs.clone().applyMatrix4(torso)));
  const frame=(a,normal)=>{
    const x=a.clone().normalize();
    return new Q().setFromRotationMatrix(basis(x,new V().crossVectors(normal,x),normal));
  };
  const orientation=frame(u,n).multiply(frame(ru,rn).invert());
  // The waist pivots around the measured hips independently of the shoulders.
  // Interpolating these matrices down the trunk keeps the legs attached.
  let pelvis=torso
  const hipSpan=hips.length()/(rw*hipRatio)
  if(both&&hipSpan>size*.48&&hipSpan<size*1.65){
    const hu=hips.clone().divideScalar(hipRatio)
    const hn=new V().crossVectors(hu,v)
    if(hn.length()>.08*hu.length()*height){
      pelvis=basis(hu,v,hn.normalize().multiplyScalar(size)).multiply(basis(ru,rv,rn).invert())
      pelvis.setPosition(sub(mid(read(23),read(24)),rh.clone().applyMatrix4(pelvis)))
    }
  }
  const result={torso,pelvis,approximate:!both}
  // An eye line and a single uniform scale give the skull its own orientation
  // and size. Scaling a skull with the spine matrix stretches it when leaning.
  // When a close face is resolved, give it a separate rigid transform.
  // Project it in front of the upper neck even when the torso is cropped.
  const forward=good(2)&&good(5)?mid(read(2),read(5)).z:0
  const headDepth=bounded(forward,size*rw*.46,size*rw*.84)
  const detailed=fitFace(profile?.facial,rests,headAdjust,headDepth)
  if(detailed){
    result.head=detailed.head
    result.facial=true
  }else if(rests.eyeCenter&&good(2)&&good(5)){
    const eyes=mid(read(2),read(5))
    const line=sub(read(2),read(5))
    if(flip)line.negate()
    const eyeSpan=rests.eyeSpan||.806
    const visible=Math.hypot(line.x,line.y)
    const face=profile?.face
    const target=face?face/(eyeSpan*2.60):size
    const measured=line.length()/eyeSpan
    const headSize=face?bounded(measured,target*.83,target*1.15):Math.max(size*.82,measured)
    const scale=bounded(headSize,size*.68,size*1.58)
    const screenRatio=visible/(scale*eyeSpan)
    const profileView=screenRatio<.67
    let yaw=Math.atan2(-line.z,Math.abs(line.x))
    if(profileView&&good(0)&&good(7)&&good(8)){
      const direction=read(0).x-mid(read(7),read(8)).x
      yaw=Math.sign(direction)*Math.acos(bounded(screenRatio,0,1))
    }
    const roll=profileView&&good(7)&&good(8)?sub(read(7),read(8)):line
    const angle=Math.atan2(roll.y*Math.sign(roll.x||1),Math.abs(roll.x))
    const head=new M().makeRotationFromEuler(new THREE.Euler(0,yaw,angle,'ZXY'))
    head.scale(new V().setScalar(scale*headAdjust))
    // Match image X and Y precisely. Keep the head near the neck in Z for
    // depth testing because facial landmarks can lead the body by a lot.
    const pivot=new V(...rests.eyeCenter)
    eyes.z=Math.max(pivot.clone().applyMatrix4(torso).z,headDepth)
    head.setPosition(sub(eyes,pivot.applyMatrix4(head)))
    result.head=head
  }
  result.chestWidth=profile?.chest||1
  result.size=size
  result.shoulderSpan=width

  // Each transform maps the two rest pivots to the two posed pivots. Only the
  // long axis stretches. Cross-section follows overall scale, even end-on.
  function segment(a,b,start,end,idx){
    const src=sub(b,a),to=sub(end,start),len=src.length(),dist=to.length();
    if(len<1e-7||dist<1e-4)return null;
    const expected=len*size;
    if(dist>2.6*expected)return null;
    src.normalize();to.normalize();
    const rotation=new Q().setFromUnitVectors(src.clone().applyQuaternion(orientation),to).multiply(orientation);
    // Use visible cross sections for thickness while keeping both joint
    // endpoints fixed. The ratios refer to this model's shoulder span.
    const typical=idx<=14?.255:idx<=16?.215:idx<=26?.415:idx<=28?.285:0
    const fallback=size*bounded(.78+.22*dist/expected,.81,1.22)
    const measured=profile?.limbs?.[idx]
    const radius=(measured&&typical) ? .86*measured/(typical*rw) : fallback
    const radial=girth*bounded(.30*fallback+.70*radius,.70*size,1.23*size)
    const diff=dist/len-radial;
    const {x,y,z}=src;
    const stretch=new M().set(
      radial+diff*x*x,diff*x*y,diff*x*z,0,
      diff*x*y,radial+diff*y*y,diff*y*z,0,
      diff*x*z,diff*y*z,radial+diff*z*z,0, 0,0,0,1);
    const m=new M().makeRotationFromQuaternion(rotation).multiply(stretch);
    return m.setPosition(sub(start,a.clone().applyMatrix4(m)));
  }
  for(const side of ['L','R']){
    const shift=(side==='L')===flip?1:0;
    function chain(first,parts,visible){
      let last=r[side+first],start=visible?last.clone().applyMatrix4(first==='H'?pelvis:torso):null;
      for(const [name,letter,id] of parts){
        const key=name+side,next=r[side+letter],idx=id+shift;
        result[key]=null;
        const partial=pts[idx]?.beyondEdge&&good(idx-(idx>=31?4:2),.35)
        if(!start||!next||(!good(idx)&&!partial)){start=null;continue}
        const end=read(idx),natural=last.distanceTo(next)*size;
        // An unreliable depth value should not tear a limb away from its parent.
        end.z=start.z+Math.max(-1.36*natural,Math.min(1.36*natural,end.z-start.z));
        if(end.distanceTo(start)<.30*natural)end.z=start.z+(end.z<start.z?-1:1)*.72*natural;
        result[key]=segment(last,next,start,end,idx);
        start=result[key]?end:null;last=next;
      }
    }
    chain('S',[['arm','E',13],['fore','W',15]],good(11+shift,.26));
    chain('H',[['thigh','K',25],['shin','A',27],['foot','T',31]],good(23+shift,.32));
  }
  return result;
}
