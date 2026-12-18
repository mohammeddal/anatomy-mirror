import {Vector3,Matrix4} from '../lib/three.js'

const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const avg=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2})

// Keep a few facial anchors in the source image's coordinate system. The pose
// detector may search a smaller area than the camera actually displays.
export function faceAnchors(face,pose,crop,aspect){
 if(!face?.[454])return null
 const point=i=>({x:face[i].x,y:face[i].y,z:face[i].z})
 const left=avg(point(33),point(133)),right=avg(point(362),point(263))
 const chin=point(152),eyes=avg(left,right)
 const distance=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)/aspect)
 const span=distance(left,right),height=distance(eyes,chin)
 if(!(span>.01&&height>.018&&height>span*.66&&height<span*3.1))return null
 if([left,right,chin].some(p=>p.x<0||p.x>1||p.y<0||p.y>1||!Number.isFinite(p.z)))return null
 // Ignore a bystander's face when it does not belong to the tracked pose.
 if(pose&&pose[2].visibility>.4&&pose[5].visibility>.4){
  const expected=avg(pose[2],pose[5])
  if(distance(expected,eyes)>Math.max(span*.68,.022))return null
 }
 const restore=p=>({x:(1-crop)*.5+p.x*crop,y:(1-crop)*.5+p.y*crop,z:p.z*crop})
 // Both temples and the lower face, ordered across the chin. Keep this
 // separate from the person silhouette so the neck cannot cover the cheek.
 const jaw=[234,58,172,150,152,379,397,288,454].map(i=>restore(point(i)))
 return {left:restore(left),right:restore(right),chin:restore(chin),jaw}
}

export function projectFace(face,frame){
 if(!face)return null
 const project=p=>new Vector3(frame.x+p.x*frame.w,-(frame.y+p.y*frame.h),-p.z*frame.w)
 return {left:project(face.left),right:project(face.right),chin:project(face.chin),jaw:face.jaw.map(project)}
}

// Fit in camera space. The eye line controls roll and yaw, the chin supplies
// pitch and a second scale measurement independent of the shoulders and hips.
export function fitFace(face,rest,adjust=1,depth=0){
 if(!face||!rest.eyeCenter)return null
 const {left,right,chin}=face
 const mid=left.clone().lerp(right,.5)
 const x=right.clone().sub(left),up=mid.clone().sub(chin)
 const eyeDistance=x.length(),span=rest.eyeSpan||.806
 if(eyeDistance<5||!Number.isFinite(eyeDistance))return null
 x.normalize()
 up.addScaledVector(x,-up.dot(x))
 const height=up.length()
 if(!(height>.65*eyeDistance&&height<2.7*eyeDistance))return null
 const y=up.normalize(),z=new Vector3().crossVectors(x,y)
 if(z.z<.36)return null
 const eyeScale=eyeDistance/span
 // Eye and mandible pivots are measured on the two packaged meshes. Stay
 // just inside the visible chin, with a bound for mouth opening or occlusion.
 const chinScale=.955*height/(rest.eyeCenter[1]-rest.chinY)
 const scale=clamp(.36*eyeScale+.64*chinScale,.89*eyeScale,1.13*eyeScale)*adjust
 const head=new Matrix4().makeBasis(x,y,z).scale(new Vector3().setScalar(scale))
 mid.z=depth
 head.setPosition(mid.clone().sub(new Vector3(...rest.eyeCenter).applyMatrix4(head)))
 return {head,scale,eyes:mid,chin}
}

export function faceOnly(face,rest,adjust=1){
 const fit=fitFace(face,rest,adjust)
 if(!fit)return null
 const width=rest.shoulderL[0]-rest.shoulderR[0]
 return {head:fit.head,torso:fit.head,pelvis:fit.head,headOnly:true,shoulderSpan:width*fit.scale,chestWidth:1}
}
