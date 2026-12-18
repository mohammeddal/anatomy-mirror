// References for the teaching text. No request leaves the device until a link is followed.
const book='https://openstax.org/books/anatomy-and-physiology-2e/pages/'
const heart=['NHLBI · Heart and circulation','https://www.nhlbi.nih.gov/health/heart/blood-flow']
const digestion=['NIDDK · Digestion','https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works']
const chapter=(section,name)=>['OpenStax · '+name,book+section]
const forearm=chapter('8-2-bones-of-the-upper-limb','8.2')
const neural=chapter('12-1-basic-structure-and-function-of-the-nervous-system','12.1')
const chest=chapter('7-4-the-thoracic-cage','7.4')
const circulation=chapter('20-1-structure-and-function-of-blood-vessels','20.1')
const leg=chapter('8-4-bones-of-the-lower-limb','8.4')
const citations={
 heart, lungs:chapter('22-4-gas-exchange','22.4'),stomach:digestion, liver:digestion, intestines:digestion,
 kidneys:['NIDDK · Kidneys','https://www.niddk.nih.gov/health-information/kidney-disease/kidneys-how-they-work'],
 brain:neural,skull:chapter('7-2-the-skull','7.2'),ribs:chest,pelvis:chapter('8-3-the-pelvic-girdle-and-pelvis','8.3'),spine:chapter('7-3-the-vertebral-column','7.3'),
 pancreas:chapter('23-6-accessory-organs-in-digestion-the-liver-pancreas-and-gallbladder','23.6'),hand:forearm,arms:forearm,legs:leg,feet:leg,
 muscles:chapter('10-2-skeletal-muscle','10.2'), joints:chapter('9-6-anatomy-of-selected-synovial-joints','9.6'),
 veins:circulation,arteries:circulation,vascular:circulation,nerves:neural,lymph:['NCI · Lymph nodes','https://www.cancer.gov/publications/dictionaries/cancer-terms/def/lymph-node'],
 gallbladder:digestion,esophagus:digestion,belly:digestion,chest
}
export function reading(key,ar){
 const r=citations[key]
 return r?'<a class="ref" target="_blank" rel="noopener noreferrer" href="'+r[1]+'">'+(ar?'المرجع':'Source')+' · <bdi>'+r[0]+'</bdi> ↗</a>':''
}
export {citations}
