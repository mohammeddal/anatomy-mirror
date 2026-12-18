const paths={
 atlas:'<path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
 mirror:'<path d="M3 8V5q0-2 2-2h3m8 0h3q2 0 2 2v3m0 8v3q0 2-2 2h-3m-8 0H5q-2 0-2-2v-3"/><circle cx="12" cy="9" r="3.1"/><path d="M6.5 17q1-3.7 5.5-3.7t5.5 3.7"/>',
 quiz:'<path d="M4 19q4-2 8 .6 4-2.6 8-.6V5q-4-2-8 .6Q8 3 4 5zm8 .6v-14"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.2"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.5 1.5m12.6 12.6 1.5 1.5m0-15.6-1.5 1.5M5.7 18.3l-1.5 1.5"/>',
 moon:'<path d="M20 15A9 9 0 1 1 9 3a9 9 0 0 0 11 12Z"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',
 chevron:'<path d="m6 10 6 6 6-6"/>',back:'<path d="M4 12h16m-9-7-7 7 7 7"/>',
 search:'<circle cx="10" cy="10" r="6.8"/><path d="m15 15 6 6"/>',
 swap:'<path d="M3 8h17l-4-4M21 16H4l4 4"/>',
 mic:'<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0m-7 7v4m-3 0h6"/>',
 dots:[4,12,20].flatMap((x,i)=>[4,12,20].map((y,j)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(2.8-.41*(i+j))+'" stroke="none" fill="currentColor"/>')).join(''),
 split:'<path d="m8 7-5 5 5 5m8-10 5 5-5 5"/>',
 frame:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
 shrink:'<path d="M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6"/>',
 tag:'<path d="M10 3H3v7l10 10 7-7z"/><circle cx="7.4" cy="7.4" r="1"/>',
 close:'<path d="m5 5 14 14M5 19 19 5"/>',
 eye:'<path d="M2 12q10-15 20 0Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>',
 focus:'<path d="M3 8V3h5m8 0h5v5m0 8v5h-5M8 21H3v-5"/><circle cx="12" cy="12" r="3.5"/>',
 reset:'<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
 rotate:'<path d="M4 9c2-3 15-3 17 2 3 6-14 8-18 3-1-1-1-2 0-3m2-6-1 4 4 .7M12 3v2m0 5v4m0 5v2"/>',
 pause:'<path d="M8 5v14m8-14v14" stroke-width="3"/>'
}
export const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+paths[k]+'</svg>'
export const decorate=parent=>parent.querySelectorAll('[data-icon]').forEach(e=>e.insertAdjacentHTML('afterbegin',icon(e.dataset.icon)))
