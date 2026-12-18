// Each code identifies a public set of questions. No student data is stored.
export const lessons={
 101:['القلب والدورة الدموية','Heart and circulation','heart','veins','lungs','arteries','ribs'],
 102:['أعضاء البطن','Abdominal organs','stomach','kidneys','liver','intestines','pancreas'],
 103:['عظام الجسم','Bones of the body','spine','pelvis','hand','legs','arms'],
 104:['الحركة والأعصاب','Movement and nerves','muscles','joints','brain','skull','nerves']
}
export function parseLesson(s=''){
 const text=String(s).trim().replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
 const code=text.match(/^(?:corefoldlabs|corefoldlabs|تحدي|challenge)?\s*#?\s*(10[1-4])$/i)?.[1]
 return code&&Object.hasOwn(lessons,code)?code:null
}
export function questions(code,keys){
 const list=lessons[code].slice(2)
 let state=Number(code)*31+21
 const sample=n=>{state=state*16807%2147483647;return state%n}
 return list.map((key,i)=>{
  const same=key==='arteries'?'veins':key==='veins'?'arteries':list[(i+1)%5]
  const others=keys.filter(k=>!list.includes(k))
  const choices=[same,others[sample(others.length)]]
  choices.splice(sample(3),0,key)
  return {key,choices,answer:null}
 })
}
export function shareText(code,ar){
 const instruction=ar?'تحدّي corefoldlabs '+code+' · '+lessons[code][0]+'\nجرّب الأسئلة الخمسة. اكتب '+code+' في بحث corefoldlabs.':'corefoldlabs '+code+' · '+lessons[code][1]+'\nTry the five questions. Enter '+code+' in corefoldlabs search.'
 // A local file or a loopback address is private to its owner's computer.
 if(location.protocol!=='https:'||!/(^|\.)corefoldlabs\.com$/i.test(location.hostname))return instruction
 const link=new URL(location.pathname,location.origin)
 link.searchParams.set('quiz','1');link.searchParams.set('challenge',code)
 link.searchParams.set('lang',ar?'ar':'en');link.searchParams.set('utm_source','classmate')
 return instruction+'\n'+link.href
}
