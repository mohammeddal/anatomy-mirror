import {faceAnchors,projectFace,faceOnly} from './face-fit.js?v=3'
import {lessons,questions,parseLesson,shareText} from '../challenges.js'
import {reading} from '../learn.js'
import {register,systemRenderer,catalog} from './systems.js?v=4'
import {createComparison} from './comparison.js'
import {isLens} from './lens-view.js'
import {bodyOutline,filterProfile,projectProfile} from './outline.js?v=3'
import {videoZoom,videoFrame,sensorPoints,projectBody,filterBody,torsoRatio,solveBody} from './tracking.js?v=3'
const system=systemRenderer(),secondSystem=systemRenderer(),params=new URLSearchParams(location.search)
const noMotion=matchMedia('(prefers-reduced-motion: reduce)').matches

const $=id=>document.getElementById(id),all=s=>[...document.querySelectorAll(s)],clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v)),mix=(a,b,w)=>a+(b-a)*w;
const icons={
mag:'<circle cx="10" cy="10" r="7"/><path d="M10 7v6M7 10h6m-1 0M15 15l6 6"/>',book:'<path d="M12 6c-3-2-7-2-10-1v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14"/>',

mic:'<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0m-7 7v5m-3 0h6"/>',
flip:'<path d="M3 7a10 10 0 0 1 17 0l1 2V4m0 5h-5M3 20v-5h5m-5 0a10 10 0 0 0 18 2"/><circle cx="12" cy="12" r="3"/>',
speak:'<path d="M4 9h4l5-5v16l-5-5H4zm12 0q3 3 0 6m3-9q6 6 0 12"/>',

help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.55 2.55 0 1 1 3.5 2.4q-1 .5-1 1.8M12 16.5h.01"/>',
both:'<path d="m12 3 10 5-10 5L2 8zm-10 9 10 5 10-5M2 16l10 5 10-5"/>',
camera:'<rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4"/>',
skull:'<path d="M7 17a8.3 8.3 0 1 1 10 0v4H7zM10.4 19v2m3.2-2v2"/><circle cx="8.5" cy="11" r="1.9"/><circle cx="15.5" cy="11" r="1.9"/><path d="m11 15 1-1.5 1 1.5"/>',
brain:'<path d="M12 6c0-5-6-5-6 0a4 4 0 0 0-2.5 6A4 4 0 0 0 6 19c1 4 6 3 6-1zm0 0c0-5 6-5 6 0a4 4 0 0 1 2.5 6 4 4 0 0 1-2.5 7c-1 4-6 3-6-1zM6 6q0 3 2 3m10-3q0 3-2 3M6 19q-1-4 2-4m10 4q1-4-2-4m-6-5q0 2 2 2t2-2"/>',
scan:'<path d="M3 8V4h4m10 0h4v4m0 8v4h-4M7 20H3v-4M12 2v20M8 9v6m8-6v6"/>',
upload:'<path d="M12 15V3m-5 5 5-5 5 5M3 14v4q0 3 3 3h12q3 0 3-3v-4"/>',
tag:'<path d="M3 3h9l9 9-9 9-9-9z"/><circle cx="8" cy="8" r="1"/>',
hand:'<path d="M7 13V6a1.65 1.65 0 0 1 3.3 0v5-7a1.65 1.65 0 0 1 3.3 0v7-5a1.65 1.65 0 0 1 3.3 0v7-4a1.65 1.65 0 0 1 3.3 0v6c0 8-10 9-13.8 4L2 13q-1-3 2-2l3 3"/>',
tune:'<path d="M3 7h4m5 0h9M3 17h9m5 0h4"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/>',
challenge:'<circle cx="12" cy="14" r="8"/><path d="M10 2h4m-2 0v3m6 3 2-2m-8 8 3-4"/>',
snap:'<path d="M2 8q0-2 2-2h3l2-3h6l2 3h3q2 0 2 2v10q0 2-2 2H4q-2 0-2-2z"/><circle cx="12" cy="13" r="4"/>',
record:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5" fill="currentColor" stroke="none"/>',
lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
close:'<path d="m6 6 12 12m0-12L6 18"/>',play:'<path d="M7 4v16l12-8z"/>',pause:'<path d="M8 5v14m8-14v14"/>'
};
const ico=k=>'<svg viewBox="0 0 24 24" class="symbol" aria-hidden="true">'+icons[k]+'</svg>';
all('[data-i]').forEach(e=>e.insertAdjacentHTML('afterbegin',ico(e.dataset.i)));
const words={
discover:['تعلّم أكثر','Learn more'],ideas:['اكتشف أفكاراً جديدة وحلولاً إبداعية','Explore new ideas and creative solutions'],
title:['مرآة التشريح','Anatomy mirror'],sub:['اختر جزءاً من الجسم أو اطلبه بصوتك.','Explore a body part by touch, text or voice.'],
cam:['شغّل الكاميرا','Start camera'],off:['أوقف الكاميرا','Stop camera'],file:['صورة أو فيديو','Photo or video'],loading:['جارٍ التحميل…','Loading…'],clear:['عودة للعرض','Back to demo'],
layers:['طبقات التشريح','Anatomy layers'],drag:['اسحب لتدوير النموذج','Drag to rotate'],follow:['تتبّع الحركة','Motion tracking'],both:['دمج','Fusion'],brain:['الدماغ','Brain'],skull:['الجمجمة','Skull'],scan:['كشف','Reveal'],labels:['الأسماء','Labels'],hands:['اليد','Hand'],tune:['ضبط','Adjust'],fit:['ضبط المحاذاة','Alignment'],frameZoom:['تقريب الفيديو','Video zoom'],reset:['إعادة الضبط','Reset'],size:['حجم النموذج','Model size'],bodyWidth:['عرض الجسم','Body width'],headSize:['حجم الرأس','Head size'],autoFit:['ملاءمة تلقائية','Automatic fit'],faceMatched:['تتبّع الوجه','Face tracking'],faceBodyMatched:['تتبّع الوجه والجسم','Face and body tracking'],poseMatched:['تتبّع الجسم','Body tracking'],opacity:['الوضوح','Opacity'],vert:['عمودي','Vertical'],horiz:['أفقي','Horizontal'],challenge:['تحدّي الحركات الثلاث','Three-move challenge'],seconds:['١٢ ثانية','12 seconds'],cancel:['إلغاء التحدّي','Cancel challenge'],snap:['حفظ صورة','Save photo'],record:['تسجيل فيديو','Record video'],stop:['إيقاف','Stop'],share:['مشاركة','Share'],saved:['حفظ المقطع','Save clip'],still:['تنزيل الصورة','Download photo'],privacy:['الصور والفيديو تبقى على جهازك. النماذج تقريبية، وليست فحصاً طبياً. قد يعالج المتصفّح الصوت عبر الإنترنت.','Images and video stay on your device. Anatomy is illustrative, not a scan. Your browser may process voice online.'],
demo:['اسحب النموذج لتدويره، أو شغّل الكاميرا لتجربته على وجهك.','Drag to rotate the model or turn on the camera to try it on your face.'],
camnote:['واجه الكاميرا. ارمش لإطلاق موجة ضوئية، وافتح فمك لتحريك الفك.','Face the camera. Blink for a light pulse or open your mouth to move the jaw.'],
filmnote:['جرّب الطبقات ثم سجّل المقطع أثناء تشغيله. التسجيل عمودي ومن دون صوت.','Try a layer, then record during playback. Clips are vertical and silent.'],
photonote:['حرّك أشرطة الضبط لمطابقة النموذج مع الصورة، ثم احفظها.','Adjust the model to fit your photo, then save the result.'],
notfound:['لم يظهر وجه أو يد بوضوح. جرّب صورة أمامية أقرب وفيها إضاءة أوضح.','No clear face or hand. Try a closer, well-lit shot facing the camera.'],
reveal:['اسحب خط الكشف أو حرّكه بطرف السبابة أمام الكاميرا.','Drag the divider, or move your index fingertip in front of the camera.'],
loadingnote:['لحظة واحدة، نجهّز نماذج التتبّع على جهازك…','Preparing tracking models on your device…'],
cameraerr:['تعذّر فتح الكاميرا. اسمح باستخدامها في المتصفّح أو اختر صورة أو فيديو.','Camera unavailable. Allow camera access in your browser or choose a photo or video.'],
fileerr:['تعذّر فتح الملف. جرّب صورة JPEG أو مقطع MP4 قصيراً.','Cannot open that file. Try a JPEG or a short MP4.'],
modelerr:['تعذّر تشغيل التتبّع. جرّب متصفّح Chrome حديثاً مع تسريع الرسومات.','Tracking failed to start. Try a recent Chrome browser with graphics acceleration enabled.'],
nogl:['يتطلب النموذج WebGL 2. افتح الملف في Chrome مع تسريع الرسومات.','WebGL 2 is needed. Open in Chrome with graphics acceleration.'],
noRec:['التسجيل غير متاح هنا. استخدم تسجيل الشاشة أو احفظ صورة.','Recording is unavailable here. Use screen recording or save a photo.'],
liveRec:['جارٍ تسجيل فيديو عمودي بلا صوت، بحد أقصى ٣٠ ثانية.','Recording a silent vertical clip, up to 30 seconds.'],
ready:['المقطع جاهز. احفظه قبل بدء تسجيل جديد.','Clip ready. Save it before starting another recording.'],
help:['طريقة التجربة','How to use corefoldlabs'],how1:['شغّل الكاميرا أو اختر صورة أو فيديو من جهازك. اترك مسافة تكفي لإظهار أعلى الرأس والذقن. لتجربة العرض من دون كاميرا، اسحب النموذج يميناً ويساراً.','Use the camera or choose a photo or video. Leave room for your forehead and chin. Without a camera, drag the model to explore it.'],
how2:['اختر «كشف» ثم اسحب الخط، أو حرّك سبابتك أمام الكاميرا. للتحدّي، ارمش ثم افتح فمك ثم ارفع يدك خلال ١٢ ثانية. ابدأ التسجيل قبل التحدّي إذا أردت حفظه.','Choose Reveal and drag the line or move your index finger across the camera. For the challenge, blink, open your mouth and show your hand within 12 seconds. Start recording first to save your attempt.'],
how3:['تحفظ الصور والفيديوهات على جهازك فقط. مدة التسجيل حتى ٣٠ ثانية بلا صوت. افتح الصفحة في المتصفّح مباشرة إذا كانت الكاميرا محظورة داخل تطبيق آخر.','Photos and clips stay on your device. Recording is silent and capped at 30 seconds. Open the page directly in your browser if another app blocks the camera.'],
how4:['الجمجمة والدماغ نماذج عامة، وعظام اليد رسم تقريبي. ومضة الدماغ مؤثر بصري يتفاعل مع الرمش. لا تقيس المشاعر أو النشاط العصبي، وليست أداة طبية.','The skull and brain are reference models. Hand bones are illustrated. The blink pulse is a visual effect. corefoldlabs does not measure emotions or neural activity and has no medical use.'],
credits:['المصادر والتراخيص','Credits and licenses'],remix:['تعليمة لتخصيص نسختك بالذكاء الاصطناعي','Prompt to customize your copy'],copy:['نسخ التعليمة','Copy prompt'],copied:['تم النسخ','Copied'],
prompt:['أرفقت ملف corefoldlabs. عدّل نسخة منه لتصبح تجربة تعليمية تفاعلية بالعربية والإنجليزية. أضف تحدّياً من ثلاث جولات يختار فيه الطالب اسم الجزء الذي يشير إليه الخط على النموذج، ثم اعرض الإجابة والنتيجة. حافظ على التتبّع المحلي، والتسجيل العمودي، ومصادر النماذج، وتنبيه المحاكاة. لا ترفع الصور أو الفيديوهات. سلّمني ملف HTML واحداً واختبره.','I attached corefoldlabs. Turn a copy into a bilingual Arabic and English anatomy quiz. Add three rounds where a student names the part indicated by a leader line on the model. Show the answer and final score. Preserve local tracking, vertical recording, model credits and the simulation label. Never upload media. Return and test a single HTML file.'],
demoTag:['عرض تجريبي','DEMO'],live:['مباشر','LIVE'],photo:['صورة','PHOTO'],film:['فيديو','VIDEO'],sim:['محاكاة تشريحية','ANATOMY SIMULATION'],jaw:['الفكّ السفلي','Mandible'],skullTag:['الجمجمة','Skull'],orbit:['محجر العين','Eye socket'],frontal:['العظم الجبهي','Frontal bone'],cerebrum:['المخّ','Cerebrum'],cerebellum:['المخيخ','Cerebellum'],stem:['جذع الدماغ','Brainstem'],phal:['السلاميات','Phalanges'],wr:['الرسغ','Wrist'],
seeFace:['ضع وجهك في الإطار','Center your face'],flash:['رمشة','Blink'],open:['الفكّ','Jaw'],palm:['اليد','Hand'],blinkNow:['ارمش بعينيك','Blink both eyes'],openNow:['افتح فمك','Open your mouth'],palmNow:['أظهر يدك','Show your hand'],success:['نجحت بالتحدّي!','You did it!'],miss:['انتهى الوقت','Time’s up'],ongoing:['اتبع التعليمات على شاشة الكاميرا.','Follow the on-screen instructions.'],again:['جرّب مرة أخرى أو احفظ تسجيلك.','Try again or save your recording.'],done:['أكملت الحركات الثلاث!','All three moves complete!'],startChallenge:['شغّل الكاميرا أولاً لبدء التحدّي.','Start the camera first to begin the challenge.'],pre:['استعدّ','Get ready'],stillErr:['تعذّر حفظ الصورة. جرّب متصفّحاً آخر.','Could not save the photo. Try another browser.']
};
let ar=(params.get('lang')||localStorage.getItem('language'))!=='en',mode='both',source='demo',notice='demo',busy=false,recorder=null,finalFile=null,challenge=null,showLabels=true,showHand=true;
const tr=k=>words[k][ar?0:1];
function note(k){
 notice=k
 const faceActive=k==='bodyHint'&&$('fitState').dataset.state?.startsWith('face')&&!$('fitState').hidden
 $('note').textContent=tr(faceActive?'closeHint':k)
}
function recOn(){return !!recorder&&recorder.state==='recording'}
function fitStatus(){
 const panel=$('fitState')
 panel.hidden=closeUp||!['systems','body'].includes(zone)||quizOn()
 if(panel.hidden)return
 const idle=source==='demo'||busy
 const state=idle?'autoFit':bodyProfile?.facial&&(zone==='systems'||['body','skeleton'].includes(selected))?
  (trackedBody?.headOnly?'faceMatched':'faceBodyMatched'):trackedBody?'poseMatched':'seeBody'
 const text=tr(state)
 if($('fitText').textContent!==text)$('fitText').textContent=text
 if(panel.dataset.state!==state){
  panel.dataset.state=state
  if(notice==='bodyHint')note(notice)
 }
}
function syncVideoZoom(){
 fitStatus()
 syncHandButton()
 const auto=!closeUp&&source!=='demo'&&(zone==='systems'||zone==='body')
 $('sizeRow').hidden=auto
 $('widthRow').hidden=!auto
 $('headSizeRow').hidden=!auto||zone==='body'&&!['body','skeleton'].includes(selected)
 $('fit').querySelector('[data-t="fit"]').textContent=tr(auto?'autoFit':'fit')
 $('frameZoomRow').hidden=closeUp||!bodyZone()||!['live','film'].includes(source)
}
function status(){
 syncVideoZoom();
 $('present').disabled=busy||recOn()||quizOn();$('quizStart').disabled=busy||recOn();$('zone').disabled=busy||!!challenge;$('focus').disabled=busy||!!challenge||zone==='hand';$('talk').disabled=busy||!!challenge;
 $('flip').disabled=busy||recOn();$('mag').disabled=busy||!!challenge;
 all('[data-mode]').forEach(e=>e.disabled=busy||!!challenge);
 all('#lensBar button,#lensBar select').forEach(e=>e.disabled=busy);
 $('cam').querySelector('span').textContent=tr(busy?'loading':source==='live'?'off':source==='demo'?'cam':'clear');
 $('cam').classList.toggle('active',source==='live');$('cam').disabled=busy;$('upload').disabled=busy;
 $('flip').hidden=source!=='live';$('hint').textContent=tr(source==='demo'?'drag':'follow');
 $('challenge').querySelector('span').textContent=tr(challenge?'cancel':'challenge');
 $('challenge').disabled=busy;$('clipControls').hidden=source!=='film';
 $('rec').querySelector('span').textContent=recOn()?tr('stop')+'  '+Math.floor((performance.now()-recStart)/1000)+'s':tr('record');
 $('rec').classList.toggle('active',recOn());$('rec').disabled=busy||source==='photo';$('snap').disabled=busy||recOn();
 note(notice);
 if(finalFile)$('save').textContent=tr(finalFile.type.startsWith('video')?'saved':'still');
}
function translate(){
 document.documentElement.lang=ar?'ar':'en';document.documentElement.dir=$('dock').dir=ar?'rtl':'ltr';$('lang').textContent=ar?'English':'العربية';
 all('[data-t]').forEach(e=>e.textContent=tr(e.dataset.t));status();drawMenus();if(quizOn())renderQuiz()
}
function hint(){
 if(comparison.active())return note((source==='demo'||closeUp)&&[comparison.left,comparison.right].includes('original')?'emptyHalf':'splitHint')
 if(zone==='systems'&&isLens(selected))return note(source==='demo'||closeUp?'lensHint':'lensLive')
 if(zone==='systems'||zone==='body'&&source!=='demo')return note(source==='demo'||source==='photo'?'poseHint':'bodyHint');if(source==='demo'&&zone!=='head')return note(['body','belly','chest','organs','skeleton'].includes(selected)?'pick':'rotateHelp');if(source==='live'&&zone!=='head')return note(zone==='hand'?'handHint':'bodyHint');note(mode==='scan'?'reveal':source==='demo'?'demo':source==='live'?'camnote':source==='film'?'filmnote':'photonote')}
function setMode(m){mode=m;all('[data-mode]').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.mode===m)));if(!challenge&&!busy)hint()}
$('lang').onclick=()=>{ar=!ar;localStorage.setItem('language',ar?'ar':'en');translate()};
$('help').onclick=()=>$('details').showModal();$('close').onclick=()=>$('details').close();
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(tr('prompt'));$('copy').textContent=tr('copied')}catch{let range=document.createRange();range.selectNodeContents($('prompt'));getSelection().removeAllRanges();getSelection().addRange(range)}};

let lensHands=false,trackedHands=[]
const lensVisible=()=>zone==='systems'&&(isLens(selected)||comparison.active()&&[comparison.left,comparison.right].some(isLens))
function syncHandButton(){
 const button=$('hands')
 button.hidden=zone!=='head'&&!(lensVisible()&&source!=='demo'&&!closeUp)
 button.disabled=busy
 button.setAttribute('aria-pressed',zone==='head'?showHand:lensHands)
}
for(let id of ['labels','hands','tune'])$(id).onclick=()=>{let v=$(id).getAttribute('aria-pressed')!=='true';$(id).setAttribute('aria-pressed',String(v));if(id==='labels'){showLabels=v;syncControls()};if(id==='hands'){
  if(zone==='systems'){
    lensHands=v;trackedHands=[]
    if(v)refreshTrack()
  }else {showHand=v;if(v&&source==='photo'&&zone==='head')track(clock(),true)}
 };if(id==='tune')$('fit').hidden=!v};
const fit={};
all('#fit input').forEach(e=>{e.oninput=()=>{fit[e.id]=+e.value/100;e.nextElementSibling.textContent=e.value+'%'};e.oninput()});
$('frameZoom').addEventListener('input',applyVideoFrame);
for(const id of ['headSize','bodyWidth'])$(id).addEventListener('input',updateBodyFit);
$('reset').onclick=()=>{all('#fit input').forEach(e=>{e.value=e.defaultValue;e.oninput()});applyVideoFrame();updateBodyFit();rot=null;split=.5;comparison.center();fingerLock=0;zoom=1;turn=0;setZoom(false)};

Object.assign(icons,{heart:'<path d="M12 21 3.8 12a5.7 5.7 0 0 1 8.2-8 5.7 5.7 0 0 1 8.2 8Z"/><path d="M4 11h5l2-4 3 8 2-4h5"/>',lungs:'<path d="M11 3v7L6 15m7-12v7l5 5M8 7C5 8 0 18 3 20c1 1 7-1 7-4v-4m6-5c3 1 8 11 5 13-1 1-7-1-7-4v-4"/>',body:'<circle cx="12" cy="4" r="2"/><path d="M3 7q9 3 18 0m-12 2v4L7 22m8-13v4l2 9m-5-7-2 7m2-7 2 7"/>',chest:'<path d="M12 4v13M7 3q5 4 10 0m-5 4q-10 0-9 10m9-10q10 0 9 10M12 11q-8 0-8 9m8-9q8 0 8 9M12 15q-6 0-5 6m5-6q6 0 5 6"/>',stomach:'<path d="M8 2c0 9 5 3 8 3 6 0 7 9 2 13-5 4-10-2-12 4H3c1-7 6-4 6-8 0-3-5-4-5-12"/>',kidneys:'<path d="M10 9q1-7-4-5C0 6 1 18 5 17c4-1 1-6 5-8zm4 0q-1-7 4-5c6 2 5 14 1 13-4-1-1-6-5-8zM8 10q4 0 2 11m6-11q-4 0-2 11"/>',liver:'<path d="M3 19Q0 6 6 5c4-2 9 2 15 1q2 4-5 6L6 19q-2 1-3 0M14 6l-1 8"/>',belly:'<path d="M7 2q-1 6-4 11a7 7 0 0 0 7 8h4a7 7 0 0 0 7-8Q18 8 17 2"/><circle cx="12" cy="13" r="2"/>',limbs:'<path d="m6 10 8 8a3 3 0 1 0 6-1 3 3 0 0 0-2-5L10 4a3 3 0 0 0-6 1 3 3 0 0 0 2 5z"/>'});
icons.ribs=icons.chest;icons.skeleton=icons.skull;icons.organs=icons.heart;

// 2D hand radiograph illustration. Widths and carpal placement are schematic.
// Cache the baked cortical rims, marrow and fine trabecular texture once.
function drawHand(ctx, pts, alpha = 1) {
  if (!pts || pts.length < 21 || alpha <= 0) return;
  const len=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,(a.z||0)-(b.z||0));
  const p=pts, o=p[0], width=len(p[5],p[17]), height=(len(o,p[9])+len(o,p[13]))*.5;
  const w=.46*width+.445*height;
  if (!(w>3)) return;
  let atlas=drawHand._atlas;
  if (!atlas) {
    atlas=drawHand._atlas=[];
    let seed=1729;
    const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    const field=Float32Array.from({length:65536},()=>rand()-.5);
    const noise=(x,y)=>{
      const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j, k=(i+256*j)&65535;
      return (field[k]*(1-a)+field[k+1&65535]*a)*(1-b)+(field[k+256&65535]*(1-a)+field[k+257&65535]*a)*b;
    };
    const bell=v=>Math.exp(-v*v);
    const profiles=[
      [0.99,.91,.72,.63,.57,.54,.53,.53,.55,.60,.71,.87,.97,1,.91],
      [1,.98,.85,.74,.68,.63,.61,.60,.61,.64,.70,.78,.83,.81,.76],
      [1,.97,.90,.79,.74,.70,.67,.66,.68,.71,.73,.78,.82,.81,.75],
      [1,.95,.84,.71,.61,.53,.50,.48,.50,.57,.69,.74,.70,.66,.59]
    ];
    for(let k=0;k<12;k++){
      const carpal=k>=4, r=22, W=84, H=[292,228,162,120][k]||84;
      const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(W,H):document.createElement('canvas');
      c.width=W;c.height=H;
      const g=c.getContext('2d'),im=g.createImageData(W,H),rgb=im.data;
      const L=H-38,phase=rand()*6.28;
      const prof=profiles[k];
      for(let j=0;j<H;j++) for(let i=0;i<W;i++){
        let x=(i+.5-W*.5)/r, y=(j+.5-19)/L, yy=(j+.5-H*.5)/r;
        const u=i+k*10, v=j+k*19;
        const fleck=noise(u*.22,v*.22), haze=noise(u*.077,v*.077);
        let edge,detail=0, amount=.26, shell=0;
        if (carpal) {
          const a=Math.atan2(yy,x), polar=Math.hypot(x,yy);
          edge=1+.096*Math.cos(3*a+phase)+.055*Math.sin(4*a+phase)+.025*Math.cos(7*a+phase)-polar;
          detail=.16*bell((polar-.65-.15*Math.sin(3*a+phase))/.12);
          amount=.64;
        } else {
          const t=Math.max(0,Math.min(13.999,y*14)),n=Math.floor(t),f=t-n;
          const s=prof[n]+(prof[n+1]-prof[n])*f;
          const X=x-.072*Math.sin(y*3.14)-.036*Math.sin(y*8+phase);
          const top=y*L/r, end=(1-y)*L/r;
          const b=k===0?.58:.53, h=k===0?.97:k===3?.83:.54;
          const notch=k===1||k===2;
          const endshape=notch?(.13*bell(X/.24)):0;
          edge=s*(1-Math.hypot(X/s,Math.max(0,1-top/b,1-(end-endshape)/h)));
          shell=bell((y-.48)/.31);
          amount=.18+.6*(1-shell);
          detail=.17*bell((top-.54+.25*X*X)/.15)+.19*bell((end-h*.87+.29*X*X)/.14);
          detail+=.11*shell*bell((X+.26+.08*Math.sin(y*6))/.087);
          if(notch) detail+=.14*bell((end-.5)/.51)*bell((Math.abs(X)-.44)/.21);
        }
        edge+=.029*fleck+.055*haze;
        const a=(j*W+i)*4;
        const glow=.29*Math.exp(-Math.abs(edge)*3.7)*Math.min(1,i/9,(W-1-i)/9,j/9,(H-1-j)/9);
        if(edge<-.028){
          rgb[a]=27;rgb[a+1]=182;rgb[a+2]=255;rgb[a+3]=255*glow;
          continue;
        }
        const grain=(rand()-.5)*.15;
        const trab=.32*fleck+.26*haze+.245*noise(u*.44,v*.44)+grain;
        const rim=.33*bell((edge-.06)/.087)+.28*bell((edge-.19)/(.16+shell*.04));
        const core=.19+.08*amount-.13*x+.22*bell((edge-.38)/.46);
        const l=Math.max(.03,Math.min(1,core+rim+detail+trab*amount));
        rgb[a]=Math.max(10,335*l-58);rgb[a+1]=78+192*l;rgb[a+2]=113+172*l;
        rgb[a+3]=255*Math.max(glow,Math.min(.98,.43+l*.61)*Math.min(1,(edge+.028)*20));
      }
      g.putImageData(im,0,0);
      atlas.push({c,x:W/(2*r),y:19/L});
    }
  }
  // Local carpal basis follows both MCP spread and the wrist, including foreshortening.
  const sx=p[17].x-p[5].x,sy=p[17].y-p[5].y,sz=(p[17].z||0)-(p[5].z||0);
  const mx=(p[9].x+p[13].x)/2-o.x,my=(p[9].y+p[13].y)/2-o.y,mz=((p[9].z||0)+(p[13].z||0))*.5-(o.z||0);
  const at=(x,y)=>({x:o.x+x*sx+y*mx,y:o.y+x*sy+y*my,z:(o.z||0)+x*sz+y*mz});
  const parts=[];
  const bone=(a,b,r,k)=>{
    const dx=b.x-a.x,dy=b.y-a.y,D=Math.hypot(dx,dy);
    const R=r*w, gap=Math.min(.075*D,.104*R), L=Math.max(R*.85,D-2*gap);
    parts.push({x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,z:((a.z||0)+(b.z||0))*.5,R,L,k,angle:Math.atan2(-dx,dy)});
  };
  const carpal=[
    [-.278,.255,.080,.106,.44],[-.151,.248,.064,.087,-.21],[-.011,.233,.090,.133,-.11],[.165,.219,.104,.105,.22],
    [-.186,.110,.117,.081,-.61],[.003,.075,.094,.077,.06],[.168,.078,.081,.072,.43],[.206,.088,.056,.057,-.1]
  ];
  carpal.forEach(([x,y,a,b,r],i)=>{
    const A=at(x,y);
    parts.push({...A,z:A.z+(i===7?-.03:0)*w,R:w*a,L:2*w*b,k:i+4,angle:Math.atan2(-mx,my)+r});
  });
  const bases=[p[1],at(-.19,.323),at(-.036,.338),at(.103,.298),at(.243,.269)];
  const sizes=[1.09,1,1.06,.97,.82];
  for (let d=0;d<5;d++) {
    let id=[2,5,9,13,17][d], s=sizes[d], a=bases[d];
    bone(a,p[id],.085*s,0);
    bone(p[id],p[id+1],.083*s,1);
    if(d) bone(p[id+1],p[id+2],.068*s,2);
    bone(p[id+(d?2:1)],p[id+(d?3:2)],(d?.055:.068)*s,3);
  }
  ctx.save();
  ctx.globalAlpha*=Math.min(alpha,1);
  ctx.imageSmoothingEnabled=true;
  parts.sort((a,b)=>b.z-a.z);
  for(const {x,y,angle,R,L,k} of parts){
    const {c,x:pad,y:ex}=atlas[k];
    ctx.save();
    ctx.translate(x,y);ctx.rotate(angle);
    ctx.drawImage(c,-pad*R,-(.5+ex)*L,2*pad*R,(1+2*ex)*L);
    ctx.restore();
  }
  ctx.restore();
}

function demoHand(x,y,w,t=0) {
  const pts=[],rot=.084*Math.sin(t*.81),cs=Math.cos(rot),sn=Math.sin(rot);
  const add=(u,v,z)=>pts.push({x:x+w*(u*cs-v*sn),y:y+w*(u*sn+v*cs),z:z*w});
  add(.005,.765,0);
  add(-.309,.387,-.025);
  add(-.603,.083,-.083);
  const spread=.92+.08*Math.cos(.96*t), flex=.16+.16*Math.sin(t*1.69);
  add(-.62-.22*spread,-.205,-.14);
  add(-.62-.54*spread+.11*flex,-.489-.05*spread,-.18-flex*.5);
  const fingers=[
    [-.448,-.508,-.232,.55,.355,.282],
    [-.136,-.572,-.025,.633,.437,.334],
    [.184,-.515,.178,.576,.412,.302],
    [.45,-.372,.384,.455,.302,.255]
  ];
  fingers.forEach(([u,v,angle,a,b,c],i)=>{
    let z=-.056;
    add(u,v,z);
    const bend=.043+.32*Math.pow(.5+.5*Math.cos(1.56*t-i*.76),3);
    [a,b,c].forEach((l,j)=>{
      const ang=angle*spread+.024*Math.sin(1.12*t+i)-.023*j;
      const curl=bend*(.48+j);
      u+=l*Math.sin(ang)*Math.cos(curl);
      v-=l*Math.cos(ang)*Math.cos(curl);
      z-=l*Math.sin(curl);
      add(u,v,z);
    });
  });
  return pts;
}

const cv=$('stage'),c=cv.getContext('2d',{alpha:false}),W=cv.width,H=cv.height,video=$('video');
let rot=null,touch=null,split=.5,fingerLock=0,lastFlash=-5,pose=null,hand=null,prevBlink=false,latestTime=-1,seenJaw=false;
const clock=()=>performance.now()/1000;
let THREE,render3,scene,cam3,rig,anchor,skull,jaw,brain,hinge,pivot;
const vs=`
attribute float ao;
varying vec3 n;
varying vec3 pos;
varying float occl;
void main(){
  pos=position;
  occl=ao;
  n=normalMatrix*normal;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fs=`
varying vec3 n;
varying vec3 pos;
varying float occl;
uniform float layer;
uniform float clock;
uniform float fusion;
uniform float pulse;
void main(){
 vec3 N=normalize(n);
 float rim=pow(clamp(1.-N.z,0.,1.),2.1);
 float front=pow(max(N.z,0.),.6);
 float d=dot(N,normalize(vec3(-.5,.77,.53)))*.5+.5;
 float glint=pow(max(dot(N,normalize(vec3(.37,.58,.72))),0.),16.);
 float ao=.20+.8*pow(clamp(occl,0.,1.),.68);
 float Light=clamp(.17*front+.81*d,0.,1.);
 vec3 col;
 float alpha=1.;
 if(layer>1.5){
   vec3 lar=mix(vec3(.34,.055,.16),vec3(1.,.42,.305),smoothstep(.04,.74,Light));
   col=mix(lar,vec3(1.,.91,.72),smoothstep(.63,1.,Light))*ao;
   col+=vec3(1.,.47,.29)*rim*.76*ao+vec3(.26,.20,.16)*glint;
   float dr=length(pos-vec3(.20,1.13,-.22))-pulse*3.;
   float flash=exp(-36.*dr*dr)*(1.-smoothstep(.60,.99,pulse));
   col+=flash*vec3(.65,.85,.75);
 }else{
   vec3 light=mix(vec3(.105,.051,.039),vec3(.71,.52,.37),smoothstep(.1,.68,Light));
   col=mix(light,vec3(1.,.94,.82),smoothstep(.54,1.,Light))*ao;
   col+=vec3(.97,.81,.64)*rim*(.53+.47*ao)+vec3(.11,.11,.11)*glint;
   if(layer<.5 && fusion>.5){
     float cut=smoothstep(.11,.46,pos.y-.055*pos.x);
     alpha=mix(1.,.061+.45*rim,cut);
   }
 }
 gl_FragColor=vec4(col,alpha);
}`;
async function init3D(){
  THREE=await import('../lib/three.js');
  const T=THREE;
  render3=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
  render3.setSize(W,H,false);render3.setClearColor(0,0);
  scene=new T.Scene();cam3=new T.OrthographicCamera(-W/2,W/2,H/2,-H/2,1,5000);cam3.position.z=2400;
  rig=new T.Group();scene.add(rig);anchor=new T.Group();rig.add(anchor);
  function mesh(name,index){
    let b=bytes(name),arr=b.buffer,meta=new Uint32Array(arr,0,2),n=meta[0],nf=meta[1];
    const g=new T.BufferGeometry(),v=Float32Array.from(new Int16Array(arr,8,n*3),a=>a/(name.startsWith("body-")?1450:12000));
    g.setAttribute('position',new T.BufferAttribute(v,3));g.setIndex(new T.BufferAttribute(new Uint16Array(arr,8+n*6,nf*3),1));g.setAttribute('ao',new T.BufferAttribute(new Uint8Array(arr,8+n*6+nf*6,n),1,true));
    g.computeVertexNormals();
    const material=new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:{clock:{value:0},layer:{value:index},fusion:{value:0},pulse:{value:2}},transparent:index===0,depthWrite:true,side:T.FrontSide});
    const m=new T.Mesh(g,material);m.frustumCulled=false;return m
  }
  skull=mesh('head',0);brain=mesh('cortex',2);jaw=mesh('mandible',1);hinge=new T.Group();hinge.position.set(0,-.187,-.893);jaw.position.copy(hinge.position).multiplyScalar(-1);anchor.add(skull,brain,hinge);hinge.add(jaw);initBody(mesh);
}
function project(p,group=anchor){let a=new THREE.Vector3(...p).applyMatrix4(group.matrixWorld);return [a.x+W/2,H/2-a.y]}
function model(p,t,isDemo,view){
 let sc=p.s*fit.size;
 rig.scale.setScalar(sc);
 rig.rotation.set(p.rx,p.ry,p.rz,'ZXY');
 rig.position.set(p.x-W/2+fit.horiz*sc,H/2-p.y-fit.vert*sc,0);
 anchor.position.set(0,0,0);
 if(isDemo)anchor.position.set(0,view==='brain'?-.42:-.13,1.01);
 hinge.rotation.x=p.jaw*.4;
 brain.visible=view!=='skull';skull.visible=hinge.visible=view!=='brain';
 skull.material.uniforms.fusion.value=brain.visible?1:0;
 brain.material.uniforms.pulse.value=isDemo?(t%3.8):t-lastFlash;
 render3.render(scene,cam3);
}
cv.onpointerdown=e=>{
  cv.setPointerCapture(e.pointerId);touch={x:e.clientX,y:e.clientY,rx:pose?.rx||0,ry:pose?.ry||0};
  if(comparison.active()&&source!=='demo'&&!closeUp)touch.wipe=true;
  if((source==='demo'||closeUp)&&mode!=='scan'){const a=zone==='head'?demoPose(clock()):bodyDrag(clock());rot={rx:a.rx,ry:a.ry};touch.rx=rot.rx;touch.ry=rot.ry}
  cv.onpointermove(e)
};
cv.onpointermove=e=>{if(!touch)return;if(touch.wipe){comparison.dragTo(e);return}if(Math.hypot(e.clientX-touch.x,e.clientY-touch.y)>7)touch.moved=true;let r=cv.getBoundingClientRect();if(mode==='scan'){split=clamp((e.clientX-r.x)/r.width,.035,.965);fingerLock=clock()+4}
 else if(source==='demo'||closeUp){rot={ry:touch.ry+(e.clientX-touch.x)/r.width*5,rx:clamp(touch.rx+(e.clientY-touch.y)/r.height*3,-1,1)}}};
cv.onpointerup=e=>{
 if(touch&&!touch.moved&&!quizOn()&&!busy&&bodyZone()&&['body','skeleton','organs','chest','belly'].includes(selected)){
 const r=cv.getBoundingClientRect(),ray=new THREE.Raycaster();
 ray.setFromCamera({x:(e.clientX-r.x)/r.width*2-1,y:1-(e.clientY-r.y)/r.height*2},cam3);
 const targets=Object.entries(bodyMeshes).filter(([k,m])=>m.visible);
 const hits=ray.intersectObjects(targets.map(p=>p[1]),false);
 const target=hits.find(h=>h.object.material.uniforms.opacity.value>.92)||hits[0];
 if(target){
 const part=targets.find(z=>z[1]===target.object)[0];
 let name=({cranium:'skull',chin:'skull',lungR:'lungs',lungL:'lungs',chest:'ribs',vessels:'heart'})[part]||['arms','legs','feet'].find(k=>pieces[k].includes(part))||(part.startsWith('hand')?'hand':part);
 if(homeOf(name)){
 let prev=selected;changePart(name);parentView=prev;setZoom(true)
 }
 }
 }
 touch=null
};
cv.onpointercancel=cv.onlostpointercapture=()=>touch=null;
function demoPose(t){
  return {x:370,y:mode==='brain'?571:554,s:(mode==='brain'?243:219)*zoom,rx:rot?.rx??(.053+.085*Math.cos(t*.51)),ry:rot?.ry??(.53*Math.sin(t*.48+.87)),rz:0,jaw:Math.pow(.5+.5*Math.cos(t*1.8+2),6)*.74,blink:0};
}
function box(ctx,x,y,w,h,r,fill,stroke=null){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.6;ctx.stroke()}
}
function line(pts,col,width=2){
 c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=col;c.lineWidth=width;c.stroke()
}
function type(str,x,y,size,col='#f3f3f3',align='center',lang=ar,bold=true){
 c.font=(bold?'700 ':'400 ')+size+'px '+(lang?'Taj, Arial':'Arial');c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.direction=lang?'rtl':'ltr';c.fillText(str,x,y+(lang?2:0));
}
function dot(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
const mint='#d0d0d0',ice='#dbdbdb',coral='#b6b6b6';
function callout(xy,side,y,name,col=ice){
 let [x0,y0]=xy;if(x0<0||x0>W||y0<114||y0>1095)return;
 let right=side===1,x=right?W-33:33; y=clamp(y,150,1040);
 c.save();c.font='700 26px '+(ar?'Taj,Arial':'Arial');
 let w=c.measureText(tr(name)).width+23,ex=x-side*w;
 let bend=mix(ex,x0,.41);
 line([[x0,y0],[bend,y],[ex,y]],col+'c4',1.85);dot(x0,y0,9,col+'36');dot(x0,y0,4,col);
 box(c,Math.min(ex,x),y-22,w,44,8,'#111111eb',col+'55');
 type(tr(name),(x+ex)/2,y,26,col);c.restore()
}
function parts(p,view,demo){
 const y=p.y+fit.vert*p.s,s=p.s*fit.size;
 if(view==='scan'||Math.abs(p.ry)>1.6)return;
 if(view==='brain'){
 callout(project([-.32,1.14,-.25]),-1,demo?210:y-1.54*s,'cerebrum',coral);
 callout(project([.32,-.145,-1.68]),1,demo?877:y+.40*s,'cerebellum',coral);
 callout(project([.03,-.48,-1.23]),-1,demo?930:y+.84*s,'stem',coral);
 }else{
 const bra=view==='both';
 callout(project(bra?[-.38,1.16,-.38]:[-.25,.74,-.04]),-1,y-s*1.65,bra?'cerebrum':'frontal',bra?coral:ice);
 callout(project([p.ry>.15?-.40:.40,.12,.01]),p.ry>.15?-1:1,y-s*.47,'orbit');
 callout(project([-.29,-1.10,.14],jaw),-1,y+s*1.46,'jaw')
 }
}
const bg=document.createElement('canvas');bg.width=W;bg.height=H;
function graph(){
 const g=bg.getContext('2d'),shade=g.createRadialGradient(360,500,10,360,500,700)
 shade.addColorStop(0,'#222325');shade.addColorStop(1,'#0d0e10')
 g.fillStyle=shade;g.fillRect(0,0,W,H)
 g.fillStyle='#ffffff23'
 for(let x=8;x<W;x+=32)for(let y=8;y<H;y+=32){g.beginPath();g.arc(x,y,1.9,0,Math.PI*2);g.fill()}
 g.strokeStyle='#ffffff26';g.lineWidth=1.4;g.beginPath();g.arc(360,550,314,0,Math.PI*2);g.stroke()
 for(let i=0;i<96;i++){
  let a=i*Math.PI/48,x=Math.cos(a),y=Math.sin(a),r=i%4===0?334:325
  g.beginPath();g.moveTo(360+320*x,550+320*y);g.lineTo(360+r*x,550+r*y);g.stroke()
 }
}
graph();
function signature(){
 c.save();c.textBaseline='middle';c.direction='ltr';c.textAlign='left'
 const logo=$('returnHome').querySelector('img')
 if(logo?.naturalWidth)c.drawImage(logo,34,32,50,50)
 c.font='700 33px Inter,Arial';c.fillStyle='#f8f7f2';c.fillText('corefoldlabs',97,44)
 c.font='500 19px Inter,Arial';c.fillStyle='#eeede9';c.fillText('by Mohammed Dala Ali',98,77)
 c.restore()
}
function overlay(t,p,hh,demo){
 let ch=challenge,shade=c.createLinearGradient(0,0,0,H);
 shade.addColorStop(0,'#090909d8');shade.addColorStop(.14,'#09090900');shade.addColorStop(.74,'#09090900');shade.addColorStop(1,'#090909ed');
 c.fillStyle=shade;c.fillRect(0,0,W,H);
 signature();
 box(c,516,34,169,48,24,'#1a1a1adf','#d6d6d64d');
 dot(542,58,6,source==='live'?mint:ice);type(tr(demo?'demoTag':source),607,59,ar?24:21,source==='live'?mint:ice);
 if(ch){
  let left=ch.end?0:clamp(12-(t-ch.start),0,12),count=ch.i;
  let ms=ch.end?(ch.i===3?'success':'miss'):t<ch.start?'pre':['blinkNow','openNow','palmNow'][count];
  box(c,57,924,606,217,28,'#141414e8','#4f4f4f');
  const nums=ch.end?count+' / 3':Math.ceil(left)+'s';
  type(tr(ms),302,988,44,'#fbfbfb');
  type(nums,566,985,36,mint,'center',false);
  for(let i=0;i<3;i++){let x=88+i*185;box(c,x,1042,170,9,5,i<count?mint:'#454545');type(tr(['flash','open','palm'][i]),x+85,1090,26,i<count?mint:ice)}
 }else if(demo){
  if(showLabels&&!quizOn()&&!document.body.classList.contains('teacher'))type(tr(mode),360,1088,ar?53:49,'#f9f9f9');
 }else{
  const a0=p?p.blink:0,a1=p?p.jaw:0;
  box(c,49,1038,622,109,21,'#121212d9','#cfcfcf3d');
  for(let i=0;i<3;i++){let x=80+207*i,a=[a0,a1,hh?1:0][i];
   type(tr(['flash','open','palm'][i]),x+73,1078,26,'#efefef');
   for(let j=0;j<14;j++)box(c,x+j*11,1107,8,13,3,j<Math.round(a*14)?(i===0?coral:mint):'#525252')
  }
  if(!p&&!hh){box(c,110,573,500,86,18,'#181818e1');type(tr('seeFace'),360,617,32,ice)}
 }
 footerText()
}
function paint(t){
 if(zone!=='head'){paintBody(t);return}
 rig.visible=true;bodyRig.visible=false;
 const demo=source==='demo'||closeUp,p=demo?demoPose(t):pose;
 let h=demo?(quizOn()||closeUp||mode==='brain'||mode==='skull'?null:demoHand(541+10*Math.cos(t),911+13*Math.sin(t*.85),114,t)):hand;
 const view=mode;
 if(demo)c.drawImage(bg,0,0);
 else if(activeMedia&&frame){
   c.save();if(mirror()){c.translate(W,0);c.scale(-1,1)}
   c.drawImage(activeMedia,frame.x,frame.y,frame.w,frame.h);c.restore();
   c.fillStyle='rgba(2,9,20,'+(.12*fit.opacity)+')';c.fillRect(0,0,W,H);
 }else c.drawImage(bg,0,0);
 if(p){
   if(view==='scan'&&h&&!demo&&!touch&&t>fingerLock)split=clamp(h[8].x/W,.025,.975);
   const div=split*W;
   if(view==='scan'&&demo){model(p,t,demo,'skull');c.save();c.beginPath();c.rect(0,0,div,H);c.clip();c.drawImage(render3.domElement,0,0);c.restore()}
   model(p,t,demo,view);
   c.save();c.globalAlpha=clamp(fit.opacity*(demo?1.19:1));if(view==='scan'){c.beginPath();c.rect(div,0,W-div,H);c.clip()}
   c.drawImage(render3.domElement,0,0);c.restore();
   if(view==='scan'){
    c.save();c.shadowColor=mint;c.shadowBlur=18;line([[div,119],[div,1012]],mint,3);
    box(c,div-13,646,26,69,13,mint);c.restore();line([[div,665],[div,695]],'#4d4d4d',3)
   }
   if(showLabels&&!quizOn()&&(!challenge||challenge.end))parts(p,view,demo)
 }
 if(h&&(showHand||challenge)){
   drawHand(c,h,clamp(fit.opacity*(demo?1.2:1)));if(!demo&&multiHands.length>1)drawHand(c,multiHands[1],fit.opacity);
   if(showLabels&&demo&&view!=='scan')callout([h[6].x,h[6].y],-1,977,'phal')
 }
 overlay(t,p,h,demo);
}

const rest={chinY:-1.2726,"shoulderL": [2.15365, -2.67521, -1.13873], "shoulderR": [-2.13644, -2.67521, -1.13873], "elbowL": [2.78922, -6.32576, -1.22479], "elbowR": [-2.772, -6.32576, -1.22479], "wristL": [3.31886, -9.38443, -0.60247], "wristR": [-3.30164, -9.38443, -0.60247], "hipL": [1.17381, -9.36059, -1.099], "hipR": [-1.1566, -9.36059, -1.099], "kneeL": [0.9752, -15.14426, -1.08576], "kneeR": [-0.95799, -15.14426, -1.08576], "ankleL": [0.94872, -20.09639, -1.16521], "ankleR": [-0.9315, -20.09639, -1.16521], "heelL": [0.82955, -20.82465, -1.70809], "heelR": [-0.81234, -20.82465, -1.70809], "toeL": [1.53132, -20.95706, 0.88715], "toeR": [-1.51411, -20.95706, 0.88715], "indexL": [4.06035, -11.30437, 0.2913], "indexR": [-4.04314, -11.30437, 0.2913], "pinkyL": [2.94811, -11.09251, 0.23834], "pinkyR": [-2.9309, -11.09251, 0.23834], "thumbL": [4.206, -10.53639, 0.09269], "thumbR": [-4.18879, -10.53639, 0.09269], "neck": [0.00861, -1.98271, -1.27114], "headPivot": [0.00861, -0.53944, -1.27114], "shoulderCenter": [0.00861, -2.67521, -1.13873], "hipCenter": [0.00861, -9.36059, -1.099], "root": [0.00861, -9.36059, -1.099], "sternum": [0.00861, -3.73052, 0.45019], "eyeCenter": [0.0, 0.0, 0.0], "skullTop": [0.0, 1.56959, -0.96659], "floor": [0.00861, -21.03121, -1.16521], "unitMM": 75.523, "fullHeight": 22.6008};
const pieces={
  ribs:['chest'],lungs:['lungL','lungR'],arms:['armL','armR','foreL','foreR'],legs:['thighL','thighR','shinL','shinR'],feet:['footL','footR'],hand:['handL'],chest:['lungL','lungR','heart','trachea','chest','vessels'],belly:['liver','stomach','intestines','pancreas','spleen','kidneys','gallbladder']
};
pieces.limbs=[...pieces.arms,...pieces.legs,...pieces.feet,'handL','handR'];
pieces.skeleton=['spine','pelvis','chest',...pieces.limbs,'cranium','chin'];
pieces.organs=[...pieces.belly,...pieces.chest.filter(k=>k!=='chest'),'esophagus'];
pieces.body=[...pieces.skeleton,...pieces.organs];
const shades={heart:0xff455a,lungL:0xfa9a8c,lungR:0xfa9a8c,trachea:0x87e4d3,liver:0xe67e5d,stomach:0xffb184,kidneys:0xe65a86,spleen:0xc675af,pancreas:0xffd26d,gallbladder:0x83e2a0,diaphragm:0xbb8be0,intestines:0xf7ac83,vessels:0xfa5063,esophagus:0xff8863};
let bodyRig,bodyMeshes={},trackedBody=null,bodyPoints=null,lastBodyTime=0;
const bodyVs=`attribute float ao;varying vec3 N;varying float vis;
void main(){vis=ao;N=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const bodyFs=`varying vec3 N;varying float vis;uniform vec3 tint;uniform float opacity;uniform float bone;
void main(){
 vec3 n=normalize(N);
 float rim=pow(1.-clamp(n.z,0.,1.),2.);
 float ao=.25+.75*pow(clamp(vis,0.,1.),.63);
 float key=dot(n,normalize(vec3(-.54,.82,.6)))*.5+.5;
 float spec=pow(max(dot(n,normalize(vec3(.2,.49,.85))),0.),16.);
 vec3 col=mix(tint*vec3(.24,.18,.30),tint*1.05,smoothstep(.07,.83,key));
 col=mix(col,vec3(.99,.92,.83),smoothstep(.78,1.,key)*.56);
 if(bone>.5)col=mix(vec3(.22,.15,.10),vec3(1.,.91,.76),smoothstep(.09,.93,key));
 col*=ao;
 col+=rim*mix(tint,vec3(1.,.87,.64),bone)*(.42+.31*ao)+spec*.14;
 gl_FragColor=vec4(col,opacity+min(.45,1.-opacity)*rim);
}`;
function initBody(createMesh){
 const T=THREE;bodyRig=new T.Group();scene.add(bodyRig);
 for(const k of ["armL", "armR", "chest", "diaphragm", "esophagus", "footL", "footR", "foreL", "foreR", "gallbladder", "handL", "handR", "heart", "intestines", "kidneys", "liver", "lungL", "lungR", "pancreas", "pelvis", "shinL", "shinR", "spine", "spleen", "stomach", "thighL", "thighR", "trachea", "vessels"].concat(['cranium','chin'])){
 const m=k==='cranium'?new T.Mesh(skull.geometry,skull.material):k==='chin'?new T.Mesh(jaw.geometry,jaw.material):createMesh('body-'+k,1);
 const tint=new T.Color(shades[k]||0xffe5bf).convertLinearToSRGB();
 if(k!=='cranium'&&k!=='chin')m.material.dispose();
 m.material=new T.ShaderMaterial({vertexShader:bodyVs,fragmentShader:bodyFs,uniforms:{tint:{value:tint},opacity:{value:1},bone:{value:shades[k]?0:1}},side:T.FrontSide});
 m.geometry.computeBoundingBox();m.matrixAutoUpdate=false;m.frustumCulled=false;
 bodyMeshes[k]=m;bodyRig.add(m)
 }
 bodyRig.visible=false
}
function bodyDrag(t){
 return {rx:rot?.rx??0,ry:rot?.ry??(.36*Math.sin(t*.43))}
}
function organScene(t,illustration){
 const T=THREE;rig.visible=false;bodyRig.visible=true;
 let visible=pieces[selected]||[selected],bounds=new T.Box3(),count=0;
 for(let [key,m] of Object.entries(bodyMeshes)){
   m.visible=visible.includes(key);
   if(!m.visible)continue;
   let opacity=key==='chest'&&['chest','body'].includes(selected)?.28:key.startsWith('lung')&&['chest','organs','body'].includes(selected)?.69:1;
   m.renderOrder=key==='chest'?4:key.startsWith('lung')?3:0;
   const mat=m.material;mat.uniforms.opacity.value=opacity;
   if(mat.transparent!==(opacity<1)){mat.transparent=opacity<1;mat.depthWrite=opacity===1;mat.needsUpdate=true}
   if(illustration){
    m.matrix.identity();bounds.union(m.geometry.boundingBox)
   }else{
    if(!trackedBody||trackedBody.headOnly&&!['cranium','chin'].includes(key)){m.visible=false;continue}
    let transform=trackedBody.torso;
    if(key==='pelvis')transform=trackedBody.pelvis;
    if(pieces.limbs.includes(key))transform=key.startsWith('hand')?null:trackedBody[key];
    if(!transform){m.visible=false;continue}
    if(key==='cranium'||key==='chin'){
      if(!trackedBody.head){m.visible=false;continue}
      transform=trackedBody.head
    }
    m.matrix.copy(transform)
    if(zone==='body'&&transform===trackedBody.torso){
      const width=fit.bodyWidth*trackedBody.chestWidth
      m.matrix.scale(new T.Vector3(width,1,1))
    }
   }
   m.matrixWorldNeedsUpdate=true;count++
 }
 if(!count)return false;
 if(illustration){
   let center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
   const angle=bodyDrag(t);bodyRig.rotation.set(angle.rx,angle.ry,0,'ZXY');
   let sc=Math.min(514/Math.max(size.x,.73*size.z),820/size.y,685/Math.max(size.x,size.z))*zoom*fit.size;
   bodyRig.scale.setScalar(sc);bodyRig.position.set(fit.horiz*W,H/2-561-fit.vert*H,0).sub(center.multiplyScalar(sc).applyQuaternion(bodyRig.quaternion));
 }else if(zone==='body'){
   const span=trackedBody.shoulderSpan
   bodyRig.rotation.set(0,0,0);bodyRig.scale.setScalar(1)
   bodyRig.position.set(-W/2+fit.horiz*span,H/2-fit.vert*span,0)
 }else{
   bodyRig.rotation.set(0,0,0);bodyRig.scale.setScalar(fit.size);
   let center=new T.Vector3(0,-5.4,-1).applyMatrix4(trackedBody.torso);
   bodyRig.position.set(-W/2+fit.horiz*W,H/2-fit.vert*H,0).addScaledVector(center,1-fit.size)
 }
 render3.render(scene,cam3);c.save();c.globalAlpha=clamp(fit.opacity*(illustration?1.20:1));c.drawImage(illustration?render3.domElement:outline.composite(render3.domElement,frame),0,0);c.restore();
 if(showLabels&&!quizOn()){
  const ann=(k,side,y,caption,pt)=>{
    const m=bodyMeshes[k];if(!m?.visible)return;
    let pos=pt||m.geometry.boundingBox.getCenter(new T.Vector3()).toArray(),q=project(pos,m);
    if(illustration||q[1]>90&&q[1]<1020)callout(q,side,illustration?y:q[1]+(y-540)*.34,caption,shades[k]?coral:ice)
  };
  if(selected==='chest'){ann('trachea',-1,190,'trachea',[0,-2.20,-1]);ann('lungL',1,343,'lungs',[1,-3.38,-.4]);ann('heart',-1,662,'heart',[.13,-3.91,.14]);ann('chest',1,868,'ribs',[1.52,-4.8,-.6])}
  if(selected==='belly'||selected==='organs'){ann('liver',-1,selected==='belly'?191:426,'liver',[-.86,-5.46,.04]);ann('stomach',1,selected==='belly'?310:554,'stomach',[.82,-5.77,.2]);ann('intestines',-1,831,'intestines',[-.41,-8.11,.1]);if(selected==='organs')ann('lungL',1,192,'lungs')}
  if(selected==='body'||selected==='skeleton'){
   ann('cranium',-1,192,'skull');ann('chest',1,344,'ribs',[1.32,-3.98,-.08]);ann('pelvis',-1,552,'pelvis',[-1.41,-8.57,-1]);ann('shinL',1,891,'legs')
  }
  if(selected==='limbs'){ann('armL',1,238,'arms');ann('thighR',-1,658,'legs');ann('footL',1,938,'feet')}
  if(selected==='hand'){ann('handL',-1,810,'phal',[3.64,-10.94,.08]);ann('handL',1,238,'wr',[3.32,-9.45,-.6])}
 }
 return true
}
function visibleLayers(){
 const keys=comparison.active()?[comparison.left,comparison.right]:[selected]
 // In preview only, use a solid model as the original reference. Opening any
 // media immediately reveals that actual unmodified image on the same side.
 if(source==='demo'||closeUp)return keys.map(key=>key==='original'?(keys.includes('bones')?'muscles':'bones'):key)
 return keys
}
function paintSystems(t){
 // Both passes share the same camera, projected pose, fit and frame time.
 // Clip as we composite so the stored PNG and video contain the same halves.
 const half=comparison.active(),cut=Math.round(W*comparison.fraction)
 const keys=visibleLayers()
 const headDetail=closeUp&&keys.some(isLens)
 const angles=headDetail?{rx:rot?.rx??.08,ry:rot?.ry??(keys.includes('brainmap')?1.19:.38)}:bodyDrag(t)
 const shared={source,points:bodyPoints,profile:bodyProfile,outline,frame,solve:solveBody,render:render3,camera:cam3,c,w:W,h:H,angles,fit,detail:closeUp,zoom,headDetail,ar,hands:lensHands?trackedHands:[],labels:showLabels&&!quizOn()}
 let issue=''
 for(const [i,key] of keys.entries()){
   const low=i===1?cut:0,high=half&&i===0?cut:W
   if(key==='original'||high<=low)continue
   c.save()
   c.beginPath();c.rect(low,0,high-low,H);c.clip()
   const result=(i===0?system:secondSystem).draw({...shared,key,low,high})
   c.restore()
   if(result)issue=result
 }
 return issue
}
function paintBody(t){
 const demo=source==='demo',illustration=demo||closeUp;
 if(illustration)c.drawImage(bg,0,0);
 else {
   drawMedia()
   if(!comparison.active()&&!isLens(selected)){c.fillStyle='rgba(2,9,20,'+(.18*fit.opacity)+')';c.fillRect(0,0,W,H)}
 }
 let ok=false;
 const clipVideo=!illustration&&bodyZone()&&frame;
 if(clipVideo){
   c.save();c.beginPath();c.rect(frame.x,frame.y,frame.w,frame.h);c.clip();
 }
 if(zone==='systems'){
  const issue=paintSystems(t);
  ok=true;
  if(issue){box(c,56,510,608,82,14,'#101113f0');type(tr(issue),360,550,28,ice)}
 }else if(zone==='hand'&&!illustration){
   for(let h of multiHands){drawHand(c,h,fit.opacity);ok=true}
   if(showLabels&&hand){callout([hand[6].x,hand[6].y],hand[6].x>W/2?-1:1,hand[6].y-150,'phal')}
 }else ok=organScene(t,illustration);
 if(clipVideo)c.restore();
 if(!ok){box(c,75,545,570,87,16,'#151515ea');type(tr(zone==='hand'?'seeHand':trackedBody?'seeLimbs':'seeBody'),360,590,32,ice)}
 const shade=c.createLinearGradient(0,0,0,H);shade.addColorStop(0,'#090909c9');shade.addColorStop(.12,'#09090900');shade.addColorStop(.75,'#09090900');shade.addColorStop(1,'#090909df');c.fillStyle=shade;c.fillRect(0,0,W,H);
 signature();
 const tag=closeUp?'zoomed':demo?'demoTag':source;
 box(c,476,34,207,48,24,'#1a1a1adf','#d6d6d64d');dot(499,58,5,mint);type(tr(tag),592,58,ar?24:20,ice);
 if(showLabels&&!quizOn()&&!document.body.classList.contains('teacher')){
   if(comparison.active()){
     const cut=W*comparison.fraction
     const sides=visibleLayers()
     for(const [i,key] of sides.entries()){
       const width=i?W-cut:cut
       if(width<118)continue
       c.save()
       const text=tr(key)
       const size=ar?33:30
       c.font='bold '+size+'px Taj,Arial,sans-serif'
       const factor=Math.min(1,(width-18)/c.measureText(text).width)
       type(text,i?cut+width/2:width/2,1084,size*factor,ice)
       c.restore()
     }
   }else type(tr(selected),360,1084,ar?51:46,'#f9f9f9')
 }
 if(!illustration)type(tr('poseApprox'),360,1141,24,coral);
 footerText()
}
function footerText(){
 type(tr('sim')+'',360,1181,21,'#d6d6d6');
 type('@mohammeddala_ali',360,1221,23,'#c3c3c3','center',false,false);
 type(zone==='systems'?'Anatomed / Z-Anatomy / BodyParts3D © DBCLS  ·  CC BY-SA 4.0':'3D adapted from BodyParts3D © DBCLS  ·  CC BY 4.0',360,1256,17,'#ababab','center',false,false)
}
function drawMedia(){
 c.drawImage(bg,0,0);
 if(activeMedia&&frame){
   c.save();if(mirror()){c.translate(W,0);c.scale(-1,1)}
   c.drawImage(bodyZone()&&bodySample&&!bodySample.still?bodyImage:activeMedia,frame.x,frame.y,frame.w,frame.h);c.restore()
 }
}

let zone='head',selected='both',zoom=1,turn=0,answerKey=null,listener=null,voiceReady=false,rotationPaused=false;
const bodyZone=()=>!['head','hand'].includes(zone);
const sections={head:['both','skull','brain','scan'],hand:['hand'],chest:['chest','heart','lungs','ribs','diaphragm','trachea','esophagus'],belly:['belly','stomach','liver','intestines','kidneys','pancreas','spleen','gallbladder'],body:['body','skeleton','organs','limbs','spine','pelvis','arms','legs','feet']};
const homeOf=k=>Object.keys(sections).find(z=>sections[z].includes(k));
Object.assign(words,{
 pick:['اسحب للتدوير. اضغط على عضو لتكبيره.','Drag to rotate. Tap an organ to enlarge it.'],title:['مختبر التشريح','Anatomy lab'],sub:['استكشف الجسم بالأبعاد الثلاثة أو جرّب النموذج على صورتك.','Explore 3D anatomy or fit the models to your own image.'],
 examples:['جرّب «كبّر المعدة» أو «اشرح وظيفة القلب»','Try “Zoom in on the stomach” or “Explain the heart”'],talk:['تكلّم','Speak'],go:['نفّذ','Go'],ask:['مثلاً، ورّيني الرئتين','Try “Show the lungs”'],
 voiceTitle:['التحكّم بالصوت','Voice control'],voiceInfo:['يستمع الميكروفون لأمر واحد في كل مرة. قد يرسل المتصفّح صوتك إلى خدمة التعرّف على الكلام عبر الإنترنت. للخصوصية أو من دون اتصال، اكتب الأمر.','The mic listens for one command at a time. Your browser may send audio to its online speech service. Type instead to stay offline or keep your voice private.'],
 listen:['ابدأ الاستماع','Start listening'],type:['سأكتب الأمر','Type instead'],listening:['أستمع…','Listening…'],voiceFail:['تعذّر سماع الأمر. اكتبه أو جرّب الإملاء الصوتي في لوحة المفاتيح.','Couldn’t get a voice command. Try typing or use keyboard dictation.'],
 noVoice:['لا يتوفّر التعرّف على الكلام هنا. اكتب الأمر أو استخدم إملاء لوحة المفاتيح.','Voice recognition is unavailable here. Type or use keyboard dictation.'],
 wrong:['جرّب «ورّيني القلب»، «كبّر»، «دوّر لليسار»، «اشرح» أو «الجسم كامل».','Try “Show heart”, “Zoom in”, “Turn left”, “Explain” or “Full body”.'],
 howBody:['اختر المنطقة والعضو من القائمتين. لعرض الجسم بالكاميرا أظهر الكتفين والوركين، ولعرض الساقين ابتعد حتى تظهر القدمان. استخدم «تكبير» لمعاينة النموذج معزولاً و«رجوع» للعودة إلى مكانه. الأوامر الصوتية محدودة بأسماء الأعضاء والتحكّم والشرح المختصر.','Select a region and a part. For body tracking, include both shoulders and hips. Step back to include the feet. Use Enlarge for a close-up, then Back for the fitted view. Speech commands cover parts, controls and short prepared explanations.'],
 head:['الرأس','Head'],hand:['اليد','Hand'],chest:['الصدر','Chest'],belly:['البطن','Abdomen'],body:['الجسم كامل','Full body'],heart:['القلب','Heart'],lungs:['الرئتان','Lungs'],ribs:['القفص الصدري','Rib cage'],diaphragm:['الحجاب الحاجز','Diaphragm'],trachea:['القصبة الهوائية','Trachea'],esophagus:['المريء','Esophagus'],stomach:['المعدة','Stomach'],liver:['الكبد','Liver'],intestines:['الأمعاء','Intestines'],kidneys:['الكليتان','Kidneys'],pancreas:['البنكرياس','Pancreas'],spleen:['الطحال','Spleen'],gallbladder:['المرارة','Gallbladder'],skeleton:['الهيكل العظمي','Skeleton'],organs:['الأعضاء الداخلية','Organs'],limbs:['الأطراف','Limbs'],spine:['العمود الفقري','Spine'],pelvis:['الحوض','Pelvis'],arms:['الذراعان والساعدان','Arms and forearms'],legs:['الفخذان والساقان','Thighs and legs'],feet:['القدمان','Feet'],magnify:['تكبير','Enlarge'],shrink:['رجوع','Back'],read:['اشرح','Explain'],details:['تفاصيل','Detail'],zoomed:['نموذج مكبّر','Detail view'],voiceReply:['اختر عضواً لاستكشافه.','Choose a part to explore.'],
 closeHint:['أبقِ عينيك وذقنك داخل الإطار عند الاقتراب من الكاميرا.','Keep your eyes and chin in view as you move closer.'],bodyHint:['أظهر الكتفين والوركين أولاً لتحديد مقاسات الجسم. يمكنك بعدها الاقتراب من الكاميرا.','Start with your shoulders and hips in view. Once the overlay fits, you can move closer.'],handHint:['ارفع يدك وباعد بين أصابعك أمام الكاميرا.','Raise a hand and spread your fingers in front of the camera.'],seeBody:['أظهر الكتفين والوركين','Show shoulders and hips'],seeHand:['أظهر يدك','Show your hand'],bodyMiss:['لم يظهر الجسم بوضوح. جرّب صورة تظهر الكتفين والوركين.','Use a photo that clearly shows the shoulders and hips.'],approx:['محاذاة تقريبية','Estimated placement'],rotateHelp:['اسحب للتدوير واضغط مرّتين لإعادة الضبط.','Drag to rotate. Double-tap to reset.'],pauseRot:['إيقاف الدوران','Pause spin'],resumeRot:['تشغيل الدوران','Spin'],classroom:['عرض الدرس','Present'],exit:['رجوع','Back'],modeinfo:['وضع الدراسة','Study mode'],showLabels:['الأسماء','Labels'],headDemo:['الرأس واليد','Head & hand'],allParts:['نظرة عامة','Overview'],seeLimbs:['أظهر الطرف في الإطار','Keep limbs in frame']
});
const facts={
 both:['الجمجمة تحيط بالدماغ، ويتحرّك الفك السفلي عند فتح الفم.','The skull surrounds the brain. The lower jaw moves when you open your mouth.'],
 skull:['تحمي عظام الجمجمة الدماغ وتشكّل محجري العينين.','The skull protects the brain and forms the eye sockets.'],
 brain:['الدماغ يعالج المعلومات ويساعد على التحكّم بالحركة والذاكرة.','The brain processes information and coordinates movement and memory.'],
 hand:['تتكوّن عظام اليد من عظام الرسغ والمشط وسلاميات الأصابع.','The hand includes the wrist bones, palm bones and finger bones.'],
 chest:['يحمي القفص الصدري القلب والرئتين ويتحرّك مع التنفس.','The rib cage protects the heart and lungs and moves as you breathe.'],
 heart:['يضخ القلب الدم إلى الرئتين وإلى بقية الجسم.','The heart pumps blood to the lungs and the rest of the body.'],
 lungs:['ينتقل الأكسجين من الحويصلات الهوائية إلى الدم، ويخرج ثاني أكسيد الكربون في الاتجاه المعاكس.','Oxygen moves from the air sacs into the blood. Carbon dioxide moves the other way.'],
 ribs:['تتصل الأضلاع بالعمود الفقري من الخلف وتساعد على حماية أعضاء الصدر.','Ribs attach to the spine at the back and help protect the organs in the chest.'],
 diaphragm:['عند الشهيق تنقبض هذه العضلة وتتحرّك إلى أسفل فيتّسع الصدر.','When you inhale, this muscle contracts and moves down, making room for the lungs to expand.'],
 trachea:['تنقل القصبة الهوائية الهواء إلى الشُّعب التي تتفرّع داخل الرئتين.','The trachea carries air to the bronchi that branch into the lungs.'],
 esophagus:['تدفع انقباضات عضلات المريء الطعام من الحلق إلى المعدة.','Muscle contractions move food through the esophagus to the stomach.'],
 belly:['يحتوي البطن على المعدة والكبد والأمعاء وأعضاء أخرى.','The abdomen contains the stomach, liver, intestines and other organs.'],
 stomach:['تمزج المعدة الطعام بالعصارات الهاضمة قبل تمريره إلى الأمعاء الدقيقة.','The stomach mixes food with digestive juices before passing it to the small intestine.'],
 liver:['ينتج الكبد العصارة الصفراوية التي تساعد على هضم الدهون.','The liver produces bile to help digest fats.'],
 intestines:['تمتص الأمعاء الدقيقة معظم المغذّيات، وتمتص الأمعاء الغليظة جزءاً من الماء المتبقّي.','The small intestine absorbs most nutrients. The large intestine absorbs some of the remaining water.'],
 kidneys:['ترشّح الكليتان الدم وتزيلان الفضلات والماء الزائد في البول.','The kidneys filter blood and remove waste and excess water in urine.'],
 pancreas:['ينتج البنكرياس إنزيمات للهضم وهرمونات منها الإنسولين.','The pancreas produces digestive enzymes and hormones such as insulin.'],
 spleen:['يساعد الطحال على مقاومة العدوى وإزالة خلايا الدم الحمراء القديمة.','The spleen helps fight infection and removes aging red blood cells.'],
 gallbladder:['تخزّن المرارة العصارة الصفراوية التي ينتجها الكبد.','The gallbladder stores bile made by the liver.'],
 body:['اختر الصدر أو البطن أو الأطراف ثم اختر عضواً لدراسته عن قرب.','Choose the chest, abdomen or limbs, then pick a part to examine closely.'],
 skeleton:['يدعم الهيكل العظمي الجسم ويحمي أعضاءه ويعمل مع العضلات لإحداث الحركة.','The skeleton supports the body, protects organs and works with muscles to produce movement.'],
 organs:['تعمل الأعضاء معاً ضمن أجهزة مثل الجهاز التنفسي والجهاز الهضمي.','Organs work together in systems such as the respiratory and digestive systems.'],
 limbs:['تشمل الأطراف العلوية الذراعين واليدين، والسفلية الساقين والقدمين.','Upper limbs include the arms and hands. Lower limbs include the legs and feet.'],
 spine:['تشكّل الفقرات قناة تحمي الحبل الشوكي.','The vertebrae form a canal that protects the spinal cord.'],
 pelvis:['ينقل الحوض وزن الجزء العلوي من الجسم إلى الساقين عند الوقوف.','The pelvis transfers upper body weight to the legs when standing.'],
 arms:['يمتد عظم العضد من الكتف إلى المرفق، وتشكّل الكعبرة والزند عظمي الساعد.','The humerus extends from shoulder to elbow. The radius and ulna form the forearm.'],
 legs:['عظم الفخذ فوق الركبة، والظنبوب والشظية أسفلها.','The femur sits above the knee. The tibia and fibula are below it.'],
 feet:['تساعد عظام القدم وأقواسها على دعم الوزن أثناء المشي.','Foot bones and arches help support your weight while walking.']
};
const aliases={
 gallbladder:'gall bladder|gallbladder|مراره|مرارتي',diaphragm:'diaphragm|حجاب حاجز|حجاب الحاجز',trachea:'trachea|windpipe|قصبه هوائيه|قصبه الهوائيه|قصبات',esophagus:'esophagus|oesophagus|مريء|مريئ',heart:'heart|قلبي|قلب|گلبي|گلب',lungs:'lungs|lung|رئه|رئتان|رئتين|رئات|ريه|ريتين|رئتي|ريتين',ribs:'rib cage|ribcage|ribs|قفص صدري|قفص الصدري|قفص صدري|اضلاع|ضلوع',liver:'liver|كبد|چبد',stomach:'stomach|معده|معدتي',intestines:'bowel|colon|intestine|امعاء|امعا|قولون|مصران',kidneys:'kidney|كليه|كليتين|كليتان|الكلي|الكلاوي',pancreas:'pancreas|بنكرياس',spleen:'spleen|طحال',spine:'spine|vertebra|backbone|عمود الفقري|عمود فقري|فقرات',pelvis:'pelvis|حوض',brain:'brain|دماغ|مخ|دماغي',skull:'skull|jaw|جمجمه|جمجمتي|الفك',hand:'hands|hand|finger|يدك|يدي|اليد|كف|اصابع|ايدي|ايد|اليدين|يدين',arms:'arm|elbow|ذراع|ساعد|مرفق',feet:'foot|feet|قدم|اقدام',legs:'leg|thigh|knee|ساق|رجل|ركبه|فخذ',limbs:'limbs|اطراف',skeleton:'skeleton|bones|هيكل|عظام',organs:'organs|اعضاء',chest:'chest|thorax|صدر',belly:'belly|abdomen|بطن',both:'head|face|راس|وجه|دمج|fusion',scan:'reveal|كشف',body:'body|جسم|الجسد|كامل'};
register(words,sections,aliases,facts);
const comparison=createComparison({catalog,tr,choose:changePart,current:()=>({zone,key:selected,ar})})
words.backAtlas=['العودة إلى الأطلس','Back to atlas'];
words.title=words.mirrorTitle;
function norm(s){return s.toLowerCase().replace(/[أإآٱ]/g,'ا').replace(/[ً-ٟـ]/g,'').replace(/[ى]/g,'ي').replace(/ة/g,'ه').trim()}
function parseCommand(s){
 let n=norm(s),part;
 for(const [k,v] of Object.entries(aliases))if(v.split('|').some(a=>n.includes(a))){part=k;break}
 let act=/اشرح|وظيف|شيسوي|شنو|explain|what|describe|tell me about|function/.test(n)?'read':/صغر|رجع|رجوع|reset|back to|zoom out|smaller|بع[دّ]/.test(n)?'back':/zoom|closer|larger|bigger|enlarge|expand|magnify|كبر|قرب|وسع|تكبير|اعرض بالتفصيل/.test(n)?'zoom':/دور|لف|rotate|turn|يمين|يسار/.test(n)?(/left|يسار/.test(n)?'left':'right'):/اخف|خفي|شيل|hide/.test(n)?'hide':/اسماء|تسميات|labels/.test(n)?'names':/وقف|توقف|stop|pause/.test(n)?'pause':null;
 return {part,act};
}
let closeUp=false,mediaZoom=null;
function say(key){
 if(!window.speechSynthesis)return;
 const line=new SpeechSynthesisUtterance(key);line.lang=ar?'ar-SA':'en-US';
 const v=speechSynthesis.getVoices().find(v=>v.localService&&v.lang.startsWith(ar?'ar':'en'));
 if(v)line.voice=v;
 speechSynthesis.cancel();speechSynthesis.speak(line)
}
function explain(key=selected,speak=false){
 answerKey=key;$('answer').hidden=false;
 const v=(facts[key]||facts.both)[ar?0:1];$('answer').querySelector('span').textContent=v;
 $('answer').querySelector('.ref')?.remove();$('answer').querySelector('span').insertAdjacentHTML('afterend',reading(key,ar));
 if(speak)say(v)
}
function dismiss(){answerKey=null;$('answer').hidden=true;window.speechSynthesis?.cancel()}
function setZoom(enabled){
 if(zone==='systems'&&source!=='demo'&&bodySample){
   // Freeze the zoom and center at the moment of the click. The wearer can
   // still move closer and farther without the source image chasing them.
   const face=bodySample.facial
   const x=face?(face.left.x+face.right.x)/2:(W/2-frame.x)/frame.w
   const y=face?(face.left.y+face.right.y)/2:(H*.43-frame.y)/frame.h
   const span=face?Math.hypot((face.left.x-face.right.x)*frame.w,(face.left.y-face.right.y)*frame.h):0
   mediaZoom=enabled?{x,y,factor:span?clamp(W*.255/span,1.2,3.5):1.65}:null
   applyVideoFrame()
   $('mag').querySelector('span').textContent=tr(enabled?'shrink':'magnify')
   $('mag').setAttribute('aria-pressed',String(enabled))
   hint()
   return
 }
 closeUp=enabled;zoom=enabled?1.17:1;rot=null;turn=0;syncVideoZoom();
 $('mag').querySelector('span').textContent=tr(enabled?'shrink':'magnify');$('mag').setAttribute('aria-pressed',String(enabled));
 if(enabled)note('rotateHelp');else hint();
}
function options(e,a,sel){
 e.replaceChildren(...a.map(k=>new Option(tr(k),k,false,k===sel)))
}
function drawMenus(){
 comparison.sync()
 options($('zone'),Object.keys(sections),zone);options($('focus'),sections[zone],selected);
 $('focus').disabled=zone==='hand';$('words').placeholder=tr('ask');
 $('mag').querySelector('span').textContent=tr(closeUp||mediaZoom?'shrink':'magnify')
 $('mag').setAttribute('aria-pressed',String(!!(closeUp||mediaZoom)))
 $('present').querySelector('span').textContent=tr(document.body.classList.contains('teacher')?'exit':'classroom');
 const g={systems:catalog,head:['both','skull','brain','scan'],hand:['hand'],chest:['chest','heart','lungs','ribs'],belly:['belly','stomach','liver','kidneys'],body:['body','skeleton','organs','limbs']}[zone];
 const area=document.querySelector('.modes');area.hidden=zone==='hand';area.classList.toggle('anatomy',zone==='systems');
 area.replaceChildren(...g.map(k=>{
 const b=document.createElement('button');b.dataset.mode=k;b.setAttribute('aria-pressed',String(k===selected));
 b.innerHTML=(zone==='systems'?'<img alt="" src="../thumb/'+(k==='dual'?'split':k)+'.png">':ico(icons[k]?k:'both'))+'<span>'+tr(k)+'</span>';b.onclick=()=>changePart(k);return b}));
 syncHandButton();$('labels').hidden=false;
 $('rec').disabled=busy||source==='photo';
 if(answerKey)explain(answerKey);syncControls();
 if(!quizOn())renderQuiz();$('dock').querySelector('h1').textContent=tr(document.body.classList.contains('teacher')?selected:'title')
}
function choosePart(k){document.body.classList.remove('teacher');if(listener)listener.abort();if(source!=='demo')clearMedia();changePart(k);$('stage').scrollIntoView({block:'nearest'})}
let parentView=null;
function changePart(k){
 parentView=null;
 if(!homeOf(k))return;
 dismiss();const was=zone;zone=homeOf(k);selected=k;rot=null;turn=0;rotationPaused=false;zoom=1;closeUp=false;split=.5;
 
 if(was!==zone)mediaZoom=null
 if(zone!=='head')challenge=null;
 comparison.select(k,zone)
 if(zone==='systems'){
   if(comparison.active()){const [left,right]=visibleLayers();system.select(left);secondSystem.select(right)}
   else system.select(selected)
   if(source==='demo'&&selected==='brainmap'&&(!comparison.active()||[comparison.left,comparison.right].includes('original')))closeUp=true
 }
 $('returnHome').href='../?layer='+(selected==='vascular'?'veins&both=1':zone==='systems'&&isLens(selected)?(selected==='brainmap'?'nerves':'bones'):zone==='systems'&&selected!=='dual'?selected:zone==='body'&&selected==='organs'?'organs':'split');
 mode=zone==='head'?selected:'both';drawMenus();status();hint();
 if(!lensVisible()){lensHands=false;trackedHands=[];syncHandButton()}
 if(source!=='demo'&&was!==zone)refreshTrack();if(document.body.classList.contains('teacher'))explain(k);
}
function quizOn(){return document.body.classList.contains('quizzing')}
function execute(s,spoken=false){
 if(!s||busy||challenge||quizOn())return;
 if(parseLesson(s)){renderQuiz();renderQuiz.instance.start(parseLesson(s));return}
 const {part,act}=parseCommand(s);
 if(!part&&!act){note('wrong');return}
 if(part)changePart(part);else if(['back'].includes(act)&&parentView){const k=parentView;changePart(k);return}
 if(act==='read')explain(selected,spoken);
 if(act==='zoom'||act==='back')setZoom(act==='zoom');
 if(act==='left'||act==='right'){if(source!=='demo'&&!closeUp)setZoom(true);rot={rx:rot?.rx||0,ry:(rot?.ry||0)+(act==='left'?-1:1)*.68}}
 if(act==='pause'){rot=rot||{rx:0,ry:(zone==='head'?demoPose(clock()).ry:.32*Math.sin(clock()*.43))}}
 if(act==='hide'||act==='names'){showLabels=act!=='hide';$('labels').setAttribute('aria-pressed',String(showLabels))}
 if(!act&&spoken&&part)say(tr(part));if(act==='back'&&!part){rot=null;turn=0}
}
$('zone').onchange=()=>changePart(sections[$('zone').value][0]);
$('focus').onchange=()=>changePart($('focus').value);
$('mag').onclick=()=>{if(parentView){const k=parentView;changePart(k)}else setZoom(!(closeUp||mediaZoom))};
$('explain').onclick=()=>{if(answerKey)dismiss();else explain()};
$('speakFact').onclick=()=>say($('answer').querySelector('span').textContent);
$('command').onsubmit=e=>{e.preventDefault();execute($('words').value);$('words').blur()};
const voiceAPI=window.SpeechRecognition||window.webkitSpeechRecognition;
function listen(){
 if(!voiceAPI){note('noVoice');$('words').focus();return}
 if(listener){listener.stop();return}
 window.speechSynthesis?.cancel();
 const rec=new voiceAPI();listener=rec;let received=false;
 rec.lang=ar?'ar-IQ':'en-US';rec.continuous=false;rec.interimResults=false;rec.maxAlternatives=3;
 rec.onresult=e=>{received=true;let a=Array.from(e.results[0]).map(o=>o.transcript);let cmd=a.find(s=>{let p=parseCommand(s);return p.part||p.act})||a[0];$('words').value=cmd;execute(cmd,true)};
 rec.onerror=()=>{if(listener===rec&&!received)note('voiceFail')};
 rec.onend=()=>{if(listener===rec){listener=null;$('talk').classList.remove('listening');$('talk').querySelector('span').textContent=tr('talk');if(!received)note('voiceFail')}};
 try{rec.start();$('talk').classList.add('listening');$('talk').querySelector('span').textContent=tr('listening')}catch{listener=null;note('voiceFail')}
}
$('talk').onclick=()=>{if(!voiceAPI){note('noVoice');$('words').focus();return}if(!voiceReady)$('micHelp').showModal();else listen()};
$('allow').onclick=()=>{voiceReady=true;$('micHelp').close();listen()};
$('justType').onclick=()=>{$('micHelp').close();$('words').focus()};

function syncControls(){
 $('labels').setAttribute('aria-pressed',String(showLabels));$('challenge').hidden=zone!=='head';
 $('present').disabled=busy||recOn()||quizOn()
}
$('present').onclick=()=>{
 if(document.body.classList.contains('teacher')){document.body.classList.remove('teacher');dismiss()}
 else {if(source!=='demo')clearMedia();document.body.classList.add('teacher');explain()}
 drawMenus();window.scrollTo(0,0)
};
cv.addEventListener('dblclick',()=>{rot=null;split=.5;comparison.center();setZoom(false)});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('teacher')&&!$('details').open&&!$('micHelp').open)$('present').click()});

// The quiz retains answers only while this page is open.
function renderQuiz() {
  if (!renderQuiz.instance) renderQuiz.instance = makeAtlasQuiz();
  renderQuiz.instance();
}
function makeAtlasQuiz(){
  const quizCSS=document.createElement('style');
  quizCSS.textContent=`
  #quizStart{color:var(--mint);border-color:#555555;background:#262626;gap:6px;padding:6px 14px}
  #quizStart:hover{border-color:var(--mint);background:#323232}
  #quizStart svg{width:19px;height:19px}
  body.quizzing #dock > :not(#quizPanel){display:none!important}
  #quizPanel{width:100%}
  #quizPanel .mq-meta,#quizPanel .mq-actions{display:flex;align-items:center;justify-content:space-between;gap:12px}
  #quizPanel .mq-meta{font-size:.98rem;line-height:1.4;color:#c6c6c6}
  #quizPanel .mq-meta strong{color:var(--mint);font-size:1rem}
  #quizPanel .mq-track{display:flex;gap:7px;margin:14px 0 30px}
  #quizPanel .mq-track i{flex:1;height:5px;background:#383838;border-radius:10px}
  #quizPanel .mq-track i.mq-now{background:#adadad}
  #quizPanel .mq-track i.mq-hit{background:var(--mint)}
  #quizPanel .mq-track i.mq-miss{background:#bdbdbd}
  #quizPanel .mq-track i.mq-skip{background:#c2c2c2}
  #quizPanel h2{font-size:clamp(1.8rem,2.8vw,2.45rem);line-height:1.23;margin:0 0 7px}
  #quizPanel p{font-size:1.05rem;line-height:1.55}
  #quizPanel .mq-options{display:grid;gap:10px;margin:23px 0 18px}
  #quizPanel .mq-option{width:100%;padding:12px 15px;font-size:1.13rem;text-align:start;justify-content:flex-start;gap:15px;min-height:60px;outline-offset:2px}
  #quizPanel .mq-key{display:grid;place-items:center;flex:0 0 32px;width:32px;height:32px;border:1px solid #535353;border-radius:9px;color:#cdcdcd;font:700 .97rem var(--font)}
  #quizPanel .mq-option:disabled{opacity:1;border-color:var(--line);background:#161616;color:#a9a9a9}
  #quizPanel .mq-option.mq-hit{color:#e2e2e2;border-color:#9a9a9a;background:#242424}
  #quizPanel .mq-option.mq-miss{color:#d0d0d0;border-color:#6b6b6b;background:#232323}
  #quizPanel .mq-hit .mq-key,#quizPanel .mq-miss .mq-key{color:inherit;border-color:transparent;font:700 22px Arial}
  #quizPanel .mq-response{border-inline-start:3px solid var(--mint);padding-inline-start:14px;margin:16px 0 21px}
  #quizPanel .mq-response strong{color:var(--mint);font-size:1.12rem}
  #quizPanel .mq-response.mq-miss{border-color:#bdbdbd}
  #quizPanel .mq-response.mq-miss strong{color:#bdbdbd}
  #quizPanel .mq-response p{margin-top:3px;color:#e5e5e5}
  #quizPanel .mq-actions button{flex:1;min-height:47px}
  #quizPanel .mq-score{font:bold clamp(3rem,6vh,5rem)/1.1 Arial;color:var(--mint);font-variant-numeric:tabular-nums;margin:0 0 16px}
  #quizPanel .mq-list{margin:16px 0 24px}
  #quizPanel .mq-list details{border-bottom:1px solid #353535;padding:10px 0}
  #quizPanel .mq-list details summary{display:flex;align-items:center;gap:8px;list-style:none;margin:0;font-size:1rem;color:var(--ink);font-weight:700}
  #quizPanel .mq-list summary::-webkit-details-marker{display:none}
  #quizPanel .mq-list summary::after{content:'+';font:20px Arial;color:#bfbfbf}
  #quizPanel .mq-list details[open] summary::after{content:'−'}
  #quizPanel .mq-list small{margin-inline-start:auto;font-size:.91rem;font-weight:400;color:var(--mint)}
  #quizPanel .mq-list small.mq-miss{color:#c1c1c1}
  #quizPanel .mq-list small.mq-skip{color:#d0d0d0}
  #quizPanel .mq-list p{margin-top:8px}
  @media(max-width:800px){
    #quizStart{padding-inline:10px}#quizStart svg{display:none}
    body.quizzing .stage{width:min(100%,max(188px,24svh))}
    #quizPanel .mq-meta,#quizPanel .mq-meta strong{font-size:.94rem}
    #quizPanel .mq-track{margin:6px 0 12px;height:4px}
    #quizPanel h2{font-size:1.42rem;margin:2px 0 3px}
    #quizPanel p{font-size:1rem;line-height:1.4}
    #quizPanel .mq-options{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:12px 0}
    #quizPanel .mq-option{padding:8px 1px;gap:4px;min-height:60px;flex-direction:column;justify-content:center;text-align:center;font-size:.95rem;line-height:1.18;overflow-wrap:anywhere}
    #quizPanel .mq-key,#quizPanel .mq-hit .mq-key,#quizPanel .mq-miss .mq-key{flex:0 0 auto;height:auto;width:auto;border:0;font-size:.9rem}
    #quizPanel .mq-response{margin:10px 0 12px;padding-inline-start:10px}
    #quizPanel .mq-response strong{font-size:1rem}
    #quizPanel .mq-actions button{min-height:42px;padding:6px 10px}
    #quizPanel .mq-score{font-size:2.5rem;margin:0 0 8px}
    #quizPanel .mq-list{margin:10px 0 15px}
    #quizPanel .mq-list details{padding:7px 0}
  }
  @media(max-width:380px){.nav #quizStart{padding-inline:7px;font-size:.85rem}.nav #lang{padding-inline:8px}.nav{gap:4px}.brand{gap:5px}.brand b{letter-spacing:1.7px}}
  `;
  document.head.appendChild(quizCSS);
  // Basic anatomy references: Cleveland Clinic, "Skeletal System" and
  // "Organs in the Body", NIDDK, "Your Digestive System & How It Works".
  const bank={
    heart:['القلب','Heart','يضخّ البطين الأيمن الدم إلى الرئتين، ويضخّه البطين الأيسر إلى بقية الجسم.','The right ventricle pumps blood to the lungs. The left ventricle pumps it to the rest of the body.'],
    lungs:['الرئتان','Lungs','ينتقل الأكسجين من الحويصلات الهوائية إلى الدم، ويعبر ثاني أكسيد الكربون في الاتجاه المعاكس.','In tiny air sacs, oxygen moves into the blood and carbon dioxide moves out of it.'],
    stomach:['المعدة','Stomach','تنقبض عضلات المعدة لخلط الطعام بالعصارات الهاضمة قبل انتقاله إلى الأمعاء الدقيقة.','Muscles mix food with digestive juices before it passes into the small intestine.'],
    kidneys:['الكليتان','Kidneys','ترشّح الكليتان الدم وتطرحان الفضلات والماء الزائد في البول.','The kidneys filter blood and remove waste and excess water in urine.'],
    liver:['الكبد','Liver','ينتج الكبد العصارة الصفراوية التي تساعد على هضم الدهون.','The liver makes bile, a fluid that helps digest fats.'],
    intestines:['الأمعاء','Intestines','تمتص الأمعاء الدقيقة معظم المغذّيات، وتستعيد الأمعاء الغليظة الماء من الفضلات.','The small intestine absorbs most nutrients, while the large intestine recovers water from waste.'],
    brain:['الدماغ','Brain','يستقبل الدماغ إشارات من الحواس ويستخدمها لتوجيه حركات الجسم.','The brain uses information from your senses to guide your movements.'],
    skull:['الجمجمة','Skull','تحيط عظام الجمجمة بالدماغ وتحميه، وتشكّل أيضاً محجري العينين.','The skull protects the brain and forms the sockets around the eyes.'],
    ribs:['القفص الصدري','Rib cage','تحمي الأضلاع القلب والرئتين وتتحرّك مع كل نفس.','The ribs protect the heart and lungs and move with each breath.'],
    pelvis:['الحوض','Pelvis','ينقل الحوض وزن الجزء العلوي من الجسم إلى الساقين عند الوقوف.','When you stand, the pelvis transfers weight from the upper body to the legs.'],
    spine:['العمود الفقري','Spine','تشكّل الفقرات المتراصّة قناة تحمي الحبل الشوكي.','Stacked vertebrae form a protective passage around the spinal cord.'],
    pancreas:['البنكرياس','Pancreas','يرسل البنكرياس إلى الأمعاء الدقيقة إنزيمات تساعد على هضم الدهون والبروتينات والكربوهيدرات.','The pancreas sends enzymes to the small intestine to help digest fats, proteins and carbohydrates.'],
    hand:['اليد','Hand','في الإبهام سلاميتان، وفي كل إصبع من الأصابع الأربعة الأخرى ثلاث سلاميات.','The thumb has two phalanges. Each of the other four digits has three.'],
    legs:['الفخذان والساقان','Thighs and legs','يلتقي عظم الفخذ بعظم الظنبوب عند مفصل الركبة.','The femur in the thigh meets the tibia in the lower leg at the knee.'],
    arms:['الذراعان والساعدان','Arms and forearms','يتصل عظم العضد بعظمَي الساعد، الكعبرة والزند، عند المرفق.','At the elbow, the upper arm bone meets both forearm bones, the radius and ulna.']
  };
  for(const k of ['veins','arteries','muscles','nerves','joints'])bank[k]=[...words[k],...facts[k]]
  const button=$('quizStart'),panel=$('quizPanel');
  const lang=(a,e)=>ar?a:e, label=k=>bank[k][ar?0:1], fact=k=>bank[k][ar?2:3];
  const num=n=>String(n).replace(/[0-9]/g,d=>ar?'٠١٢٣٤٥٦٧٨٩'[Number(d)]:d);
  
  const pool=Object.keys(bank);
  const mark=q=>!q.answer?'':q.answer==='skip'?'mq-skip':q.answer===q.key?'mq-hit':'mq-miss';
  const outcome=q=>q.answer==='skip'?lang('كُشفت الإجابة','Revealed'):q.answer===q.key?lang('صحيح','Correct'):lang('للمراجعة','Review');
  let active=false,rounds=[],index=0,code=parseLesson(params.get('challenge'))||'101'
  function switcher(){
    const choices=Object.entries(lessons).map(([id,titles])=>'<option value="'+id+'" '+(id===code?'selected':'')+'>'+id+' · '+titles[ar?0:1]+'</option>').join('')
    return '<select id="lesson" aria-label="'+lang('التحدّي','Challenge')+'">'+choices+'</select>'
  }
  const tally=()=>rounds.filter(q=>q.key===q.answer).length;
  const focusQuestion=()=>{
    panel.querySelector('h2')?.focus({preventScroll:true});
    if (window.matchMedia('(max-width:800px)').matches) document.querySelector('.stage')?.scrollIntoView({block:'start'});
  };
  function show(){
    const q=rounds[index];
    if(q)choosePart(q.key);
    draw();focusQuestion()
  }
  function begin(id){
    active=true;index=0;code=parseLesson(id)||code
    rounds=questions(code,pool)
    document.body.classList.add('quizzing');show()
  }
  panel.onchange=e=>{if(e.target.id==='lesson')begin(e.target.value)}
  async function copyCode(btn){
    const text=shareText(code,ar)
    try{await navigator.clipboard.writeText(text);btn.textContent=lang('تم نسخ التحدّي','Challenge copied')}
    catch{const field=document.createElement('textarea');field.readOnly=true;field.value=text;btn.replaceWith(field);field.focus();field.select()}
  }

  function exit(){
    active=false;
    document.body.classList.remove('quizzing');draw();
    syncControls();button.focus({preventScroll:true});
    if(window.matchMedia('(max-width:800px)').matches)window.scrollTo(0,0)
  }
  button.onclick=()=>active?exit():begin();
  function draw(){
    button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m2 8 10-5 10 5-10 5zM6 10v6q6 5 12 0v-6m4-2v8"/></svg>'+ (active?lang('خروج','Exit'):lang('اختبار','Quiz'));
    button.setAttribute('aria-expanded',String(active));button.setAttribute('aria-controls','quizPanel');
    panel.hidden=!active;
    if(!active)return;
    const q=rounds[index],score=tally();
    const action=(key,text,primary=false)=>'<button type="button" data-quiz="'+key+'" class="'+(primary?'primary':'')+'">'+text+'</button>';
    const quit=action('exit',lang('استكشاف','Explore'));
    if(!q){
      panel.innerHTML='<div class="mq-score" dir="ltr">'+num(score)+' / '+num(rounds.length)+'</div>'+
      '<h2 tabindex="-1">'+(score===rounds.length?lang('كلّ الإجابات صحيحة!','A perfect round!'):lang('انتهى الاختبار','Quiz complete'))+'</h2>'+
      '<p>'+lang('اختر أيّ جزء لمراجعة وظيفته.','Select a part to review its function.')+'</p>'+
      '<div class="mq-list">'+rounds.map(item=>'<details><summary>'+label(item.key)+'<small class="'+mark(item)+'">'+outcome(item)+'</small></summary><p>'+fact(item.key)+'</p>'+reading(item.key,ar)+'</details>').join('')+'</div>'+
      '<section class="lesson-result"><bdi>corefoldlabs · '+code+'</bdi><p>'+lang('أرسل الرقم لزملائك ليجرّبوا الأسئلة نفسها. اكتبوه في بحث corefoldlabs.','Give classmates this code. Enter it in corefoldlabs search to play the same five questions.')+'</p><div>'+action('share',lang('نسخ التحدّي','Copy challenge'))+action('again',lang('إعادة المحاولة','Try again'))+'</div></section>'+
      '<div class="mq-actions">'+action('new',lang('التحدّي التالي','Next challenge'),true)+quit+'</div>';
      panel.querySelectorAll('details').forEach((d,i)=>d.ontoggle=()=>{if(active&&d.open&&index===rounds.length)choosePart(rounds[i].key)});
      return;
    }
    let answered=!!q.answer;
    const heading=lang('ماذا يعرض النموذج؟','What does the model show?');
    const progress=lang('السؤال '+num(index+1)+' من '+num(rounds.length),'Question '+num(index+1)+' of '+num(rounds.length));
    let response='';
    if(answered){
      const msg=q.answer===q.key?lang('أحسنت! ','Correct! '):lang('الإجابة الصحيحة هي ','The answer is ');
      response='<div class="mq-response '+mark(q)+'" aria-live="polite"><strong>'+msg+label(q.key)+'</strong><p>'+fact(q.key)+'</p>'+reading(q.key,ar)+'</div>'
    }
    const options=q.choices.map((key,i)=>{
      const style=answered?(key===q.key?'mq-hit':key===q.answer?'mq-miss':''):'';
      const symbol=style==='mq-hit'?'✓':style==='mq-miss'?'×':(ar?'أبج':'ABC')[i];
      return '<button type="button" data-quiz="'+i+'" class="mq-option '+style+'" '+(answered?'disabled':'')+'><span class="mq-key" aria-hidden="true">'+symbol+'</span>'+label(key)+'</button>'
    }).join('');
    const advance=answered?action('next',index+1===rounds.length?lang('النتيجة','View results'):lang('السؤال التالي','Next question'),true):action('skip',lang('كشف الإجابة','Reveal answer'));
    panel.innerHTML=(!index&&!answered?switcher():'<p class="lesson-id" dir="ltr">corefoldlabs · '+code+'</p>')+'<div class="mq-meta"><strong>'+progress+'</strong><span>'+lang('النقاط ','Score ')+num(score)+'</span></div>'+
    '<div class="mq-track" aria-hidden="true">'+rounds.map((r,i)=>'<i class="'+(mark(r)||(i===index?'mq-now':''))+'"></i>').join('')+'</div>'+
    '<h2 tabindex="-1">'+heading+'</h2>'+
    (!answered?'<p>'+lang('تأمّل النموذج واختر إجابة واحدة.','Look at the model and choose one answer.')+'</p>':'')+
    '<div class="mq-options">'+options+'</div>'+response+'<div class="mq-actions">'+advance+quit+'</div>'
  }
  panel.onclick=e=>{
    const b=e.target.closest('button[data-quiz]');if(!b||!active)return;
    const val=b.dataset.quiz,q=rounds[index];
    if(val==='exit')return exit();
    if(val==='new')return begin(String((Number(code)-100)%4+101))
    if(val==='again')return begin(code)
    if(val==='share')return copyCode(b)

    if(!q)return;
    if(val==='next'&&q.answer){index++;show();return}
    if(q.answer)return;
    if(val==='skip')q.answer='skip';
    else if(q.choices[Number(val)])q.answer=q.choices[Number(val)];
    else return;
    draw();
    const feedback=panel.querySelector('.mq-response');
    feedback.tabIndex=-1;feedback.focus({preventScroll:true});
    panel.querySelector('.mq-actions').scrollIntoView({block:'nearest'});
  };
  draw.start=begin;return draw;
}

const probe=document.createElement('canvas'),pc=probe.getContext('2d',{willReadFrequently:true});
let facing='user',multiHands=[],bodyFinder=null,visionAPI,binaries,poseLoad=null,runSerial=0,prevKind='';
const mirror=()=>source==='live'&&facing==='user'&&zone!=='chest'&&zone!=='belly'&&zone!=='body'&&zone!=='systems';
let activeMedia=null,frame=null,stream=null,inputURL=null,tracker=null,faceFinder,handFinder,tickMs=-1,handT=-1,blinkAt=-10,recStart=0,mediaURL=null;
function bytes(id){const text=atob($('data-'+id).textContent),u=new Uint8Array(text.length);for(let i=0;i<text.length;i++)u[i]=text.charCodeAt(i);return u}
const fileURL=(bytes,type)=>URL.createObjectURL(new Blob([bytes],{type}));
const moduleURL=id=>fileURL(bytes(id),'text/javascript');
const remotePack=true;
async function raw(id){
 const packed=remotePack?await fetch('./'+id+'.gzdata').then(r=>{if(!r.ok)throw Error('missing '+id);return r.blob()}):new Blob([bytes(id)]);
 return new Uint8Array(await new Response(packed.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
}
let runtimeLoad,initSerial=Promise.resolve();
function models(){
 const group=bodyZone()?'pose':zone;
 const work=async()=>{
 if(!runtimeLoad)runtimeLoad=Promise.all([import(moduleURL('vision')),raw('wasm')]).then(([mp,w])=>{visionAPI=mp;binaries={wasmLoaderPath:moduleURL('loader'),wasmBinaryPath:fileURL(w,'application/wasm')}}).catch(e=>{runtimeLoad=null;throw e});
 await runtimeLoad;
 const cfg=async(k)=>({baseOptions:{modelAssetBuffer:await raw(k),delegate:'CPU'},runningMode:'VIDEO'});
 const createFace=async()=>visionAPI.FaceLandmarker.createFromOptions(binaries,{...await cfg('face'),numFaces:1,outputFaceBlendshapes:true,outputFacialTransformationMatrixes:true,minFaceDetectionConfidence:.45,minTrackingConfidence:.47})
 if(group==='pose'){
  if(!bodyFinder){
    const options={...await cfg('pose'),numPoses:1,minPoseDetectionConfidence:.44,minPosePresenceConfidence:.43,minTrackingConfidence:.45}
    try{bodyFinder=await visionAPI.PoseLandmarker.createFromOptions(binaries,{...options,outputSegmentationMasks:true})}
    catch{bodyFinder=await visionAPI.PoseLandmarker.createFromOptions(binaries,options)}
  }
  if(!faceFinder){
   try{faceFinder=await createFace()}
   catch(error){console.warn('Face model unavailable, using pose landmarks',error)}
  }
  if(lensHands&&lensVisible()&&!handFinder){
    try{handFinder=await visionAPI.HandLandmarker.createFromOptions(binaries,{...await cfg('hand'),numHands:2,minHandDetectionConfidence:.44,minTrackingConfidence:.45})}
    catch(error){console.warn('Hand tracker unavailable',error);lensHands=false}
  }
 }else{
  if(group==='head'&&!faceFinder)faceFinder=await createFace();
  if(!handFinder)handFinder=await visionAPI.HandLandmarker.createFromOptions(binaries,{...await cfg('hand'),numHands:2,minHandDetectionConfidence:.44,minTrackingConfidence:.45});
 }
 };
 return initSerial=initSerial.catch(()=>{}).then(work)
}
async function refreshTrack(){
 let local=++runSerial;busy=true;status();note('loadingnote');trackedBody=null;pose=hand=frame=bodyPoints=null;multiHands=[];
 try{await models();if(local!==runSerial)return;track(clock(),true);busy=false;status();hint();if(source==='photo'&&!pose&&!hand&&!trackedBody)note(bodyZone()?'bodyMiss':'notfound')}
 catch(e){if(local!==runSerial)return;console.warn(e);clearMedia();note('modelerr')}
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
// Keep one frame for the image and its landmarks. A slow detector must not
// place an older pose over a newer frame of someone approaching the camera.
const outline=bodyOutline(W,H)
let bodyProfile=null
function detectBody(timestamp,crop,still=false){
 let result=bodyFinder.detectForVideo(probe,timestamp)
 // When switching from another media file the first prediction can still
 // refer to its old tracking region. Reacquire on the current still.
 if(still&&!result.landmarks.length){
  result.close();result=bodyFinder.detectForVideo(probe,++tickMs)
 }
 try{
  const marks=result.landmarks[0]
  const points=marks?sensorPoints(marks,crop,result.worldLandmarks[0],probe.width/probe.height):null
  const shape=outline.update(marks,result.segmentationMasks?.[0],crop)
  let facial=null
  // Use the same input, timestamp, crop and projection for both detectors.
  // Distant faces with only a few pixels between eyes keep the pose fit.
  const broad=marks&&Math.abs(marks[11].x-marks[12].x)*probe.width>76
  const near=!marks||broad||Math.abs(marks[2].x-marks[5].x)*probe.width>13
  if(faceFinder&&near&&(zone==='systems'||zone==='body')){
   try{
    const detection=faceFinder.detectForVideo(probe,tickMs)
    facial=faceAnchors(detection.faceLandmarks[0],marks,crop,probe.width/probe.height)
   }catch(error){
    console.warn('Continuing with pose landmarks',error)
    faceFinder.close();faceFinder=null
   }
  }
  trackedHands=[]
  if(lensHands&&lensVisible()&&handFinder){
   try{
    const inset=(1-crop)*.5
    const hands=handFinder.detectForVideo(probe,tickMs).landmarks
    trackedHands=hands.map(points=>points.map(p=>({x:inset+p.x*crop,y:inset+p.y*crop,z:p.z*crop})))
   }catch(error){console.warn('Hand tracking paused',error);lensHands=false;syncHandButton()}
  }
  return {marks,points,shape,facial}
 }finally{result.close()}
}
const bodyImage=document.createElement('canvas'),bodyContext=bodyImage.getContext('2d')
let bodySample=null,detectorCrop=1,misses=0
function clearBodySample(){
 mediaZoom=null;trackedHands=[];bodySample=null;bodyProfile=null;outline.clear();bodyImage.width=0;detectorCrop=1;misses=0
}
function updateBodyFit(){
 trackedBody=bodyPoints?solveBody(bodyPoints,rest,bodyProfile,fit.bodyWidth,fit.headSize):null
 if(!trackedBody&&bodyProfile?.facial)trackedBody=faceOnly(bodyProfile.facial,rest,fit.headSize)
 fitStatus()
}
function applyVideoFrame(){
 if(!bodySample||!bodyZone())return
 const {width,height,points}=bodySample
 frame=bodySample.still||videoFrame(width,height,W,H,fit.frameZoom)
 if(mediaZoom&&zone==='systems'){
   const w=frame.w*mediaZoom.factor,h=frame.h*mediaZoom.factor
   frame={w,h,x:w>W?clamp(W*.5-mediaZoom.x*w,W-w,0):(W-w)/2,
     y:h>H?clamp(H*.425-mediaZoom.y*h,H-h,0):(H-h)*.43}
 }
 bodyPoints=projectBody(points,frame)
 bodyProfile=projectProfile(bodySample.shape,frame)||{}
 bodyProfile.torsoRatio=bodySample.ratio
 bodyProfile.facial=projectFace(bodySample.facial,frame)
 updateBodyFit()
}
function trackVideoBody(width,height,timestamp,force){
 const resized=!!bodySample?.still||bodySample?.width!==width||bodySample?.height!==height
 if(resized){
  const limit=Math.min(1,1920/Math.max(width,height))
  bodyImage.width=Math.round(width*limit);bodyImage.height=Math.round(height*limit)
  const control=$('frameZoom'),{initial,max}=videoZoom(width,height,W,H)
  control.max=max;control.defaultValue=initial;control.value=initial;control.oninput()
 }
 if(force||resized){detectorCrop=1;misses=0}
 bodyContext.drawImage(activeMedia,0,0,bodyImage.width,bodyImage.height)
 const crop=detectorCrop,left=(1-crop)/2
 pc.drawImage(bodyImage,bodyImage.width*left,bodyImage.height*left,bodyImage.width*crop,bodyImage.height*crop,0,0,probe.width,probe.height)
 const {marks,points:raw,shape,facial}=detectBody(timestamp,crop)
 let points=null,profile=null
 if(marks){
  misses=0
  const prev=force||resized||bodySample.crop!==crop?null:bodySample.points
  points=filterBody(raw,prev,width/height,latestTime-(bodySample?.time??latestTime))
  profile=filterProfile(shape,bodySample?.shape,points,prev)
  // Return to the full detector input as the person approaches its edges.
  if(crop<1&&marks.some(p=>p.visibility>.5&&
    (p.x<.06||p.x>.94||p.y<.06||p.y>.94)))detectorCrop=1
 }else if(facial){detectorCrop=1;misses=0}
 else if(++misses>=3){
  // Only the detector searches a smaller area. The video never zooms.
  detectorCrop=crop===1?.58:1;misses=0
 }
 const prior=bodySample&&!resized&&latestTime>=bodySample.time&&latestTime-bodySample.time<.4&&bodySample.points?bodySample.ratio:null
 const ratio=torsoRatio(points,width/height,prior)
 bodySample={width,height,points,shape:profile,facial,crop,ratio,time:latestTime}
 applyVideoFrame()
}

function track(t,force=false){
 if(!activeMedia)return;
 if(activeMedia===video&&(video.readyState<2||(!force&&latestTime===video.currentTime)))return;
 const width=activeMedia.videoWidth||activeMedia.naturalWidth,height=activeMedia.videoHeight||activeMedia.naturalHeight;
 if(!width||!height)return;
 latestTime=activeMedia===video?video.currentTime:0;
 const factor=Math.min(1,800/Math.max(width,height)),a=Math.round(width*factor),b=Math.round(height*factor);
 if(probe.width!==a||probe.height!==b){probe.width=a;probe.height=b}
 const timestamp=tickMs=Math.max(tickMs+1,Math.round(performance.now()));
 if(bodyZone()&&activeMedia===video)return trackVideoBody(width,height,timestamp,force);
 pc.drawImage(activeMedia,0,0,a,b);
 const result=zone==='head'?faceFinder.detectForVideo(probe,timestamp):null,face=result?.faceLandmarks[0],flipped=mirror();
 if(bodyZone()){
   // Only still images use the span of the visible limbs to compose a portrait.
   const {marks,points,shape,facial}=detectBody(timestamp,1,true);
   let sc=Math.max(W/width,H/height);
   if((zone==='body'||zone==='systems')&&width/height>.72){
    const good=marks?.filter(q=>q.visibility>.5)||[];
    const span=good.length?(Math.max(...good.map(q=>q.x))-Math.min(...good.map(q=>q.x)))+.11:W/H;
    sc=Math.min(sc,W/(width*clamp(span,.18,1)))
   }
   const w=width*sc,h=height*sc,cx=marks?(marks[11].x+marks[12].x)*.5:.5;
   const still={x:w>W?clamp(W*.5-cx*w,W-w,0):(W-w)/2,y:(H-h)*.43,w,h}
   bodySample={still,width,height,points,shape,facial}
   applyVideoFrame();return;
 }
 const wantHand=zone==='hand'||showHand||mode==='scan'||challenge;
 let rawHand;
 if((wantHand&&(force||t-handT>.070||source!=='live'))||!hand){
  rawHand=wantHand?handFinder.detectForVideo(probe,timestamp).landmarks:[];handT=t
 }
 const scale=zone==='hand'&&width>height?Math.min(W/width,H/height):Math.max(W/width,H/height),w=width*scale,h=height*scale;
 const xcenter=face?(face[33].x+face[263].x)*.5:rawHand?.length?rawHand[0][9].x:.5;
 let dx=clamp(W/2-w*xcenter,W-w,0);
 if(frame&&!force)dx=mix(frame.x,dx,.14);
 frame={x:dx,y:(H-h)/2,w,h};
 const map=v=>({x:flipped?W-(dx+v.x*w):dx+v.x*w,y:frame.y+v.y*h,z:v.z*w});
 if(face){
   const pt=i=>map(face[i]),mid=(i,j)=>{let l=pt(i),r=pt(j);return {x:(l.x+r.x)/2,y:(l.y+r.y)/2,z:(l.z+r.z)/2}};
   const an=mid(33,133),bn=mid(362,263),A=flipped?bn:an,B=flipped?an:bn;
   const separation=dist(A,B),m=result.facialTransformationMatrixes?.[0]?.data;
   const r=m?new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().fromArray(m),'ZXY'):null;
   const angles={rx:clamp((r?.x||0)+.03,-.82,.82),ry:clamp(r?r.y*(flipped?-1:1):Math.asin(clamp((B.z-A.z)/separation,-.99,.99)),-1.29,1.29),rz:-Math.atan2(B.y-A.y,B.x-A.x)};
   const vals=Object.fromEntries((result.faceBlendshapes[0]?.categories||[]).map(v=>[v.categoryName,v.score]));
   const blink=clamp(((vals.eyeBlinkLeft||0)+(vals.eyeBlinkRight||0))*.62),jawOpen=clamp(((vals.jawOpen||0)-.025)*1.9);
   if(blink>.44&&!prevBlink){lastFlash=t;blinkAt=t;prevBlink=true}else if(blink<.21)prevBlink=false;
   const shape={x:(A.x+B.x)/2,y:(A.y+B.y)/2,s:separation/.806,...angles,jaw:jawOpen,blink};
   if(pose&&!force){for(let k of ['x','y','s','rx','ry','rz','jaw'])shape[k]=mix(pose[k],shape[k],.61)}
   pose=shape;
 }else{pose=null;prevBlink=false}
 if(rawHand!==undefined||handT===t){
  if(rawHand?.length){
   multiHands=rawHand.map(h=>h.map(map));const hh=multiHands[0];if(hand&&!force&&dist(hand[9],hh[9])<W*.35){hh.forEach((pt,i)=>{for(let k of ['x','y','z'])pt[k]=mix(hand[i][k],pt[k],.65)})}
   hand=hh
  }else {hand=null;multiHands=[]}
 }
 if(!wantHand)hand=null;
 if(challenge&&!challenge.end&&t>=challenge.start&&t<challenge.start+12&&t>challenge.next){
  let which=challenge.i,pass=which===0?blinkAt>=challenge.start:which===1?pose?.jaw>.32:!!hand;
  if(pass){challenge.i++;challenge.next=t+.42;lastFlash=t}
  if(challenge.i===3)endChallenge(true,t);
 }
}
function endChallenge(ok,t){challenge.end=t;note(ok?'done':'again');status()}
function updateCh(t){
 if(!challenge)return;
 if(!challenge.end&&t>=challenge.start+12)endChallenge(false,t);
 if(challenge.end&&t-challenge.end>3){challenge=null;status()}
}
function clearMedia(){
 runSerial++;clearBodySample();multiHands=[];trackedBody=bodyPoints=null;closeUp=false;zoom=1;
 if(recOn())finishCapture();
 stream?.getTracks().forEach(track=>track.stop());stream=null;video.pause();video.srcObject=null;video.removeAttribute('src');video.load();
 if(inputURL)URL.revokeObjectURL(inputURL);inputURL=null;activeMedia=pose=frame=hand=challenge=null;prevBlink=false;lastFlash=blinkAt=-10;latestTime=-1;
 source='demo';busy=false;rot=null;split=.5;fingerLock=0;hint();status();drawMenus()
}
function videoSetup(url){
 return new Promise((resolve,reject)=>{
 const done=()=>{video.onloadeddata=null;video.onerror=null;clearTimeout(timeout)};
 const timeout=setTimeout(()=>{done();reject(Error('Video timed out'))},18000);
 video.onloadeddata=()=>{done();resolve()};video.onerror=()=>{done();reject(Error('Video error'))};
 if(url)video.src=url;else video.srcObject=stream;
 })
}
async function start(kind,file){
 if(busy)return false;
 clearMedia();const seq=++runSerial;busy=true;status();note('loadingnote');
 let fail=kind==='live'?'cameraerr':'fileerr';
 try{
   let item;
   if(kind==='live'){
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:facing},width:{ideal:960},height:{ideal:1280}},audio:false});
    video.loop=false;await videoSetup(null);await video.play();item=video;
   }else{
    inputURL=URL.createObjectURL(file);
    if(kind==='film'){video.loop=true;await videoSetup(inputURL);item=video}
    else {item=new Image();item.src=inputURL;await item.decode()}
   }
   fail='modelerr';await models();if(seq!==runSerial)return false;
   activeMedia=item;source=kind;
   track(clock(),true);if(source==='film'){try{await video.play()}catch{}}
   if(kind==='live'){let trk=stream.getVideoTracks()[0];trk.onended=()=>{if(stream?.getVideoTracks()[0]===trk){clearMedia();note('cameraerr')}}}
   busy=false;status();hint();if(!pose&&!hand&&!trackedBody&&kind==='photo')note(bodyZone()?'bodyMiss':'notfound');return true
 }catch(e){console.warn(e);clearMedia();note(fail);return false}
}
$('flip').onclick=()=>{if(source!=='live'||busy)return;facing=facing==='user'?'environment':'user';start('live')};
$('cam').onclick=()=>{if(source!=='demo')clearMedia();else start('live')};
$('upload').onclick=()=>$('picker').click();
$('picker').onchange=e=>{let f=e.target.files[0];if(f)start(f.type.startsWith('video')||/\.(mov|mp4|webm|m4v)$/i.test(f.name)?'film':'photo',f);e.target.value=''};
$('play').onclick=()=>{if(video.paused)video.play().catch(()=>note('fileerr'));else video.pause()};
video.onpause=()=>{$('play').innerHTML=ico('play');$('play').ariaLabel='Play'};
video.onplaying=()=>{$('play').innerHTML=ico('pause');$('play').ariaLabel='Pause'};
$('seek').oninput=()=>{if(Number.isFinite(video.duration))video.currentTime=video.duration*$('seek').value/100};
video.ontimeupdate=()=>{if(source==='film'&&isFinite(video.duration)){$('seek').value=100*video.currentTime/video.duration;$('dur').textContent=Math.floor(video.currentTime)+' / '+Math.round(video.duration)+' s'}};
$('challenge').onclick=async()=>{
 if(challenge){challenge=null;hint();status();return}
 if(zone!=='head'){changePart('both');await initSerial.catch(()=>{});if(busy)return}
 if(source!=='live'){if(source!=='demo'){note('startChallenge');return}if(!await start('live'))return}
 changePart('both');challenge={start:clock()+1.35,i:0,next:0,end:null};note('ongoing');status()
};
function result(blob,isVid=false){
 if(!blob?.size){note(isVid?'noRec':'stillErr');return}
 if(mediaURL)URL.revokeObjectURL(mediaURL);
 let ext=isVid?(blob.type.includes('mp4')?'mp4':'webm'):'png';
 let filename='corefoldlabs-'+Date.now()+'.'+ext;
 finalFile=new File([blob],filename,{type:blob.type.split(';')[0]});
 $('save').href=mediaURL=URL.createObjectURL(finalFile);$('save').download=filename;
 $('result').hidden=false;$('nativeShare').hidden=!navigator.canShare?.({files:[finalFile]});status();
 if(isVid)note('ready');
 $('save').click()
}
$('nativeShare').onclick=async()=>{try{await navigator.share({files:[finalFile],title:'corefoldlabs · by Mohammed Dala Ali'})}catch{}};
$('snap').onclick=()=>{
 // A split or swap can happen between animation frames.
 paint(clock())
 cv.toBlob(b=>result(b),'image/png')
}
function finishCapture(){if(recOn())recorder.stop();status()}
$('rec').onclick=()=>{
 if(recOn()){finishCapture();return}
 if(!window.MediaRecorder||!cv.captureStream){note('noRec');return}
 try{
 const type=['video/mp4;codecs=avc1.42E01F','video/mp4','video/webm;codecs=vp8','video/webm'].find(x=>MediaRecorder.isTypeSupported(x));
 const out=cv.captureStream(30),chunks=[],instance=new MediaRecorder(out,{...(type?{mimeType:type}:{}),videoBitsPerSecond:5200000});recorder=instance;
 instance.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
 instance.onstop=()=>{out.getTracks().forEach(v=>v.stop());if(recorder===instance)recorder=null;result(new Blob(chunks,{type:instance.mimeType||type}),true);status()};
 instance.onerror=()=>{note('noRec');out.getTracks().forEach(v=>v.stop())};
 if(source==='film'&&video.paused)video.play().catch(()=>note('fileerr'));
 recStart=performance.now();instance.start();note('liveRec');status()
 }catch(e){console.warn(e);note('noRec')}
};
window.addEventListener('pagehide',()=>{listener?.abort();window.speechSynthesis?.cancel();clearMedia()});
let lastPaint=0,lastTrack=0,lastRecStatus=0;
function loop(ms){
 let t=ms/1000;
 if(ms-lastPaint>(source==='demo'&&!recOn()?(zone==='systems'?65:44):31)){
   if(noMotion&&source==='demo'&&!recOn())t=0;
   lastPaint=ms;
   if(!busy&&!closeUp&&(source==='live'||source==='film')&&ms-lastTrack>=32){
    lastTrack=ms;try{track(t)}catch(e){console.warn(e);clearMedia();note('modelerr')}
   }
   updateCh(t);if(!busy)paint(t);
   if(recOn()&&ms-lastRecStatus>180){lastRecStatus=ms;status();if(ms-recStart>=30000)finishCapture()}
 }
 requestAnimationFrame(loop)
}
try{
 translate();await Promise.all([init3D(),document.fonts.load('bold 24px Taj')]);
 const layer=params.get('layer');
 changePart(homeOf(layer)?layer:'dual');
 if(zone==='systems'&&['left','right'].includes(params.get('half')))comparison.setEnabled(true,params.get('half'));
 if(params.has('quiz')||parseLesson(params.get('challenge')))$('quizStart').click();
 else if(params.has('command')){const cmd=params.get('command').slice(0,100);$('words').value=cmd;execute(cmd)}
 paint(clock());$('loading').hidden=true;requestAnimationFrame(loop)
}catch(e){console.error(e);$('loading').textContent=tr('nogl')+' / WebGL 2';all('main button').forEach(b=>b.disabled=true)}

