import { createControls } from './custom-buttons.js';
import { createTypography } from './typography.js';
// Phase 1 only: independent visual settings, not actual counter or goal state.
export const GAUGE_LIMITS = Object.freeze({
 thickness: Object.freeze({min:2,max:40,initial:12}),
 length: Object.freeze({min:10,max:100,initial:100}),
 radius: Object.freeze({min:0,max:20,initial:8}),
 trackOpacity: Object.freeze({min:0,max:100,initial:100}),
 fillOpacity: Object.freeze({min:0,max:100,initial:100})
});
export const VALUE_MODES = Object.freeze(['total','remaining','percentage','current']);
export function createAppearance(role='main'){
 return {name:role==='sub'?'LOSE':'WIN',color:role==='sub'?'#EF4444':'#FBBF24',
  controls:createControls(role),typography:createTypography(),nameVisible:true,number:true,goalVisible:true,percentVisible:true,gauge:'standard',reverse:false,mode:'total',unit:'',
  ...Object.fromEntries(Object.entries(GAUGE_LIMITS).map(([key,rule])=>[key,rule.initial]))};
}
export function normalizeGaugeInput(key,raw,previous,commit=false){
 const rule=GAUGE_LIMITS[key];
 if(!rule||!Object.hasOwn(GAUGE_LIMITS,key))return previous;
 if((typeof raw!=='string'&&typeof raw!=='number')||String(raw).trim()==='')return previous;
 const n=Number(raw);
 if(!Number.isFinite(n))return previous;
 if(!commit&&(n<rule.min||n>rule.max||!Number.isInteger(n)))return previous;
 return Math.min(rule.max,Math.max(rule.min,Math.round(n)));
}
export function normalizeHex(raw,previous){
 return typeof raw==='string'&&/^#[0-9a-f]{6}$/i.test(raw)?raw.toUpperCase():previous;
}
export function formatPreviewValue(value,goal,a){
 const percent=goal>0?Math.round(value/goal*100):0;
 let current=String(value),suffix='';
 if(a.mode==='remaining')current=String(Math.max(0,goal-value));
 else if(a.mode==='percentage')current=percent+'%';
 else if(a.mode==='total'&&a.goalVisible)suffix=' / '+goal;
 if(a.unit&&a.mode!=='percentage')suffix+=(suffix?' ':' ')+a.unit;
 return {current,suffix};
}
