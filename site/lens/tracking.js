import {faceAnchors} from '../mirror/face-fit.js'
const $=id=>document.getElementById(id)
const url=(bin,type)=>URL.createObjectURL(new Blob([bin],{type}))
// Reuse the two MediaPipe scripts embedded in the local mirror. The export
// already contains these as separate resources, so no server is needed.
async function scripts(){
  if(window.bundle)return Promise.all(['vision','loader'].map(k=>window.bundle.read(k).then(r=>r.arrayBuffer())))
  const html=await fetch('../mirror/').then(r=>r.text())
  return ['vision','loader'].map(k=>{
    const start=html.indexOf('id="data-'+k+'"')
    if(start<0)throw Error('Missing tracker')
    return Uint8Array.from(atob(html.slice(html.indexOf('>',start)+1,html.indexOf('</script>',start))),c=>c.charCodeAt(0))
  })
}
async function binary(key){
  const file='mirror/'+key+'.gzdata'
  const r=await (window.bundle?window.bundle.read(file):fetch('../'+file))
  if(!r.ok)throw Error('Missing '+key)
  return new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
}
let base,face,hands
async function runtime(){
  const [[vision,loader],wasm]=await Promise.all([scripts(),binary('wasm')])
  const api=await import(url(vision,'text/javascript'))
  return {api,files:{wasmLoaderPath:url(loader,'text/javascript'),wasmBinaryPath:url(wasm,'application/wasm')}}
}
async function detector(hand,live){
  const {api,files}=await (base??=runtime())
  const runningMode=live?'VIDEO':'IMAGE'
  let d=hand?hands:face
  if(!d){
    const type=hand?api.HandLandmarker:api.FaceLandmarker
    const options=hand?{numHands:2,minHandDetectionConfidence:.45}:{numFaces:1,minFaceDetectionConfidence:.46}
    d=await type.createFromOptions(files,{runningMode,...options,baseOptions:{
      modelAssetBuffer:await binary(hand?'hand':'face'),delegate:'CPU'}})
    if(hand)hands=d
    else face=d
  }else await d.setOptions({runningMode})
  return d
}
function smooth(old,now){
  if(!old||!now)return now
  const movement=Math.hypot(old.left.x-now.left.x,old.left.y-now.left.y,old.right.x-now.right.x,old.right.y-now.right.y)
  const a=Math.min(.97,.35+movement*13)
  function point(p,q){return {x:p.x+a*(q.x-p.x),y:p.y+a*(q.y-p.y),z:p.z+a*(q.z-p.z)}}
  return {...now,left:point(old.left,now.left),right:point(old.right,now.right),chin:point(old.chin,now.chin)}
}
export function capture({setFrame,message}){
  const still=$('picker'),video=document.createElement('video')
  const image=document.createElement('canvas'),c=image.getContext('2d',{alpha:false})
  const probe=document.createElement('canvas'),p=probe.getContext('2d',{willReadFrequently:true})
  video.muted=true;video.playsInline=true
  let session=0,frameID,liveStream,media,tracked=null,handEnabled=false,prev=0,lastHand=0,work=Promise.resolve()
  const serial=fn=>work=work.catch(()=>{}).then(fn)
  function stop(){
    ++session;cancelAnimationFrame(frameID)
    liveStream?.getTracks().forEach(track=>track.stop())
    liveStream=null;video.srcObject=null;media=null;tracked=null
    image.width=probe.width=1
    $('stop').hidden=true
    handEnabled=false;$('hands').checked=false
    $('hands').disabled=false;$('camera').disabled=false
    message();setFrame(null,null)
  }
  function detect(){
    if(!media)return
    const live=media.live
    const scale=Math.min(1,820/Math.max(image.width,image.height))
    const pw=Math.round(image.width*scale),ph=Math.round(image.height*scale)
    if(probe.width!==pw||probe.height!==ph){probe.width=pw;probe.height=ph}
    p.drawImage(image,0,0,pw,ph)
    const time=performance.now()
    const result=live?face.detectForVideo(probe,time):face.detect(probe)
    const visible=faceAnchors(result.faceLandmarks[0],null,1,pw/ph)
    tracked=live?smooth(tracked,visible):visible
    if(handEnabled&&(!live||time-lastHand>66)){
      const found=live?hands.detectForVideo(probe,time):hands.detect(probe)
      media.hands=found.landmarks;lastHand=time
    }else if(!handEnabled)media.hands=[]
    message(tracked||media.hands.length?'':live?'Face the camera with both eyes and chin in view.|واجه الكاميرا وأظهر عينيك وذقنك.':'No face detected. Try a clearer portrait.|لم يظهر وجه واضح. جرّب صورة أخرى.')
    setFrame(media,tracked)
  }
  function showFrame(){
    if(!media?.live)return
    if(video.readyState>=2&&performance.now()-prev>34&&video.videoWidth){
      prev=performance.now()
      if(image.width!==video.videoWidth||image.height!==video.videoHeight){image.width=video.videoWidth;image.height=video.videoHeight}
      c.save();c.translate(image.width,0);c.scale(-1,1);c.drawImage(video,0,0);c.restore()
      try{detect()}catch(e){stop();console.error(e);message('Tracking stopped. Try again.|توقّف التتبّع. حاول مجددًا.');return}
    }
    frameID=requestAnimationFrame(showFrame)
  }
  $('camera').onclick=async()=>{
    stop()
    const token=session
    $('camera').disabled=true
    message('Opening the camera on this device…|جارٍ تشغيل الكاميرا على جهازك…')
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:1280},height:{ideal:720}}})
      if(token!==session){stream.getTracks().forEach(t=>t.stop());return}
      liveStream=stream;video.srcObject=stream
      stream.getVideoTracks()[0].onended=()=>{if(token===session)stop()}
      $('stop').hidden=false
      message('Starting local tracking…|جارٍ تشغيل التتبّع محليًا…')
      await Promise.all([video.play(),serial(()=>detector(false,true))])
      if(token!==session)return
      media={live:true,image,hands:[]};prev=0;showFrame()
    }catch(e){
      if(token!==session)return
      stop();$('stop').hidden=true
      message('Camera unavailable. Check permission or open a photo.|الكاميرا غير متاحة. تحقّق من الإذن أو افتح صورة.')
    }
  }
  $('photo').onclick=()=>still.click()
  still.onchange=async()=>{
    const file=still.files[0]
    still.value=''
    if(!file)return
    stop()
    const token=session
    message('Fitting the model locally…|جارٍ ضبط النموذج على جهازك…')
    const photo=new Image(),link=URL.createObjectURL(file)
    try{
      photo.src=link
      await photo.decode()
      if(token!==session)return
      await serial(()=>detector(false,false))
      if(token!==session)return
      const scale=Math.min(1,2400/Math.max(photo.width,photo.height))
      image.width=Math.round(photo.width*scale);image.height=Math.round(photo.height*scale)
      c.drawImage(photo,0,0,image.width,image.height)
      media={live:false,image,hands:[]}
      detect()
    }catch(e){
      if(token!==session)return
      console.error(e);stop()
      message('Unable to read this photo. Try a JPG or PNG.|تعذّرت قراءة الصورة. جرّب صورة JPG أو PNG.')
    }finally{URL.revokeObjectURL(link)}
  }
  $('hands').onchange=async e=>{
    const input=e.target,token=session
    if(!input.checked){handEnabled=false;detect();return}
    if(!media)return
    input.disabled=true
    try{
      const live=media.live
      await serial(()=>detector(true,live))
      if(token!==session)return
      handEnabled=true;detect()
      if(!media.hands.length&&!live)message('No hand detected in this photo.|لم تظهر يد واضحة في الصورة.')
    }catch(e){
      if(token!==session)return
      handEnabled=false;input.checked=false
      message('Hand tracking unavailable.|تتبّع اليد غير متاح.')
    }finally{if(token===session)input.disabled=false}
  }
  $('stop').onclick=stop
  window.addEventListener('pagehide',stop)
}

