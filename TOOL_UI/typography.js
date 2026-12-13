// U07: display-only typography, independent of counter data and shared settings.
export const TEXT_PARTS=Object.freeze(['name','current','goal','percent','message']);
export const FONT_FAMILIES=Object.freeze({
 sans:'var(--mui-font, sans-serif)',mono:'ui-monospace, SFMono-Regular, Consolas, monospace',
 serif:'Georgia, "Times New Roman", serif'
});
export const TEXT_LIMITS=Object.freeze(Object.fromEntries(Object.entries({
 scale:{min:50,max:200,step:5,initial:100},weight:{min:100,max:900,step:100,initial:400},
 spacing:{min:-2,max:12,step:1,initial:0},stroke:{min:0,max:5,step:1,initial:0},
 shadowX:{min:-20,max:20,step:1,initial:0},shadowY:{min:-20,max:20,step:1,initial:2},
 shadowBlur:{min:0,max:24,step:1,initial:4}
}).map(([key,value])=>[key,Object.freeze(value)])));
const WEIGHTS=Object.freeze({name:700,current:800,goal:800,percent:400,message:800});
export function createTextStyle(part){
 return {font:'sans',customColor:false,color:'#FFFFFF',outline:false,strokeColor:'#000000',
 shadow:false,shadowColor:'#000000',
 ...Object.fromEntries(Object.entries(TEXT_LIMITS).map(([k,r])=>[k,r.initial])),
 weight:WEIGHTS[part]||400};
}
export function createTypography(){return Object.fromEntries(TEXT_PARTS.map(part=>[part,createTextStyle(part)]));}
export function normalizeTextNumber(key,raw,previous,commit=false){
 if(!Object.hasOwn(TEXT_LIMITS,key)||!['number','string'].includes(typeof raw)||String(raw).trim()==='')return previous;
 const r=TEXT_LIMITS[key],n=Number(raw);if(!Number.isFinite(n))return previous;
 const rounded=Math.max(r.min,Math.min(r.max,r.min+Math.round((n-r.min)/r.step)*r.step));
 return commit||rounded===n?rounded:previous;
}
const hex=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
export function resolveTextStyle(style,part,stateColor=null){
 const d=createTextStyle(part),s=style||d;
 const n=key=>normalizeTextNumber(key,s[key],d[key],true);
 const stroke=n('stroke'),strokeColor=hex(s.strokeColor)?s.strokeColor:d.strokeColor;
 const color=hex(stateColor)?stateColor:s.customColor&&hex(s.color)?s.color:null;
 const outline=s.outline===true&&stroke>0;
 return {
  '--tally-text-scale':String(n('scale')/100),
  'font-family':Object.hasOwn(FONT_FAMILIES,s.font)?FONT_FAMILIES[s.font]:FONT_FAMILIES.sans,
  'font-weight':String(n('weight')),
  'letter-spacing':n('spacing')+'px',
  ...(color?{color}:{}),
  ...(stroke>0?{'-webkit-text-stroke':stroke+'px '+strokeColor,'paint-order':'stroke fill'}:{}),
  ...(outline?{'-webkit-text-fill-color':'transparent'}:{}),
  ...(s.shadow===true?{'text-shadow':n('shadowX')+'px '+n('shadowY')+'px '+n('shadowBlur')+'px '+(hex(s.shadowColor)?s.shadowColor:d.shadowColor)}:{})
 };
}
export function applyTextStyle(element,style,part,stateColor=null){
 for(const [key,value] of Object.entries(resolveTextStyle(style,part,stateColor)))element.style.setProperty(key,value);
 return element;
}
