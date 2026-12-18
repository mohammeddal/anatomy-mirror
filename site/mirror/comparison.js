import {lensKeys} from './lens-view.js'

// Left and right always refer to the image on the screen, including in RTL.
// No CSS masks over the exported canvas. Only the draggable grip lives in HTML.
export function createComparison({catalog,tr,choose,current}){
  const $=id=>document.getElementById(id)
  const handle=$('divider'),stage=$('stage')
  const choices=['original',...lensKeys,...catalog.filter(k=>k!=='dual'),'vascular']
  let enabled=false,left='xray',right='original',position=50,drag=null,activeSide='left'
  const active=()=>enabled&&current().zone==='systems'&&!document.body.matches('.teacher,.quizzing')
  function place(value){
    position=Math.max(0,Math.min(100,Math.round(value)))
    handle.style.left=position+'%'
    handle.setAttribute('aria-valuenow',position)
    handle.setAttribute('aria-valuetext',tr('onLeft')+' '+position+'%, '+tr('onRight')+' '+(100-position)+'%')
    handle.querySelector('span').style.transform='translateX('+(position<5?14:position>95?-14:0)+'px)'
  }
  function dragTo(e){
    const r=stage.getBoundingClientRect()
    place(100*(e.clientX-r.left)/r.width)
  }
  handle.onpointerdown=e=>{
    if(!active()||drag!==null)return
    drag=e.pointerId
    handle.setPointerCapture(drag)
    e.preventDefault()
  }
  handle.onpointermove=e=>{if(e.pointerId===drag)dragTo(e)}
  handle.onpointerup=handle.onpointercancel=handle.onlostpointercapture=e=>{if(e.pointerId===drag)drag=null}
  handle.ondblclick=()=>place(50)
  handle.onkeydown=e=>{
    const step=e.shiftKey?10:1
    const value={ArrowLeft:position-step,ArrowRight:position+step,Home:0,End:100,Enter:50}[e.key]
    if(value!==undefined){e.preventDefault();place(value)}
  }
  function swap(){
    const before=left
    left=right
    right=before
    activeSide=activeSide==='left'?'right':'left'
  }
  function primary(){
    return activeSide==='left'?left:right
  }
  function setSide(side,key){
    if(!choices.includes(key))return
    const other=side==='left'?'right':'left'
    if(key===(side==='left'?right:left))swap()
    else if(side==='left')left=key
    else right=key
    activeSide=key==='original'?other:side
    choose(primary())
  }
  function setEnabled(value,side='left'){
    enabled=value
    if(enabled){
      const key=current().key==='dual'?'xray':current().key
      left=side==='left'?key:'original'
      right=side==='right'?key:'original'
      activeSide=side
      place(50)
      choose(key)
    }else choose(primary())
  }
  for(const key of lensKeys)$(key).onclick=()=>choose(key)
  $('half').onclick=()=>setEnabled(!enabled)
  $('swapLayers').onclick=()=>{swap();choose(primary())}
  $('centerLine').onclick=()=>place(50)
  $('leftLayer').onchange=e=>setSide('left',e.target.value)
  $('rightLayer').onchange=e=>setSide('right',e.target.value)

  function select(key,zone){
    if(zone!=='systems'||key==='dual'){enabled=false;return}
    if(!enabled)return
    if(key===left||key===right)activeSide=key===left?'left':'right'
    else if(activeSide==='left')left=key
    else right=key
  }
  function sync(){
    const {zone,key,ar}=current()
    $('lensBar').hidden=zone!=='systems'
    handle.hidden=!active()
    $('halves').hidden=!enabled
    $('half').setAttribute('aria-pressed',enabled)
    for(const k of lensKeys)$(k).setAttribute('aria-pressed',k===key)
    for(const id of ['swapLayers','centerLine','divider']){
      $(id).title=tr(id)
      $(id).setAttribute('aria-label',tr(id))
    }
    for(const [id,side,label] of [['leftLayer',left,'onLeft'],['rightLayer',right,'onRight']]){
      const el=$(id)
      el.parentElement.dir=ar?'rtl':'ltr'
      el.setAttribute('aria-label',tr(label))
      el.replaceChildren(...choices.map(k=>new Option(tr(k),k,false,k===side)))
    }
    place(position)
  }
  return {active,sync,select,setEnabled,dragTo,center:()=>place(50),
    get left(){return left},get right(){return right},get fraction(){return position/100}}
}
