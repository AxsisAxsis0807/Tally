// Visual button configuration only. No operation mutates a counter.
export const BUTTON_LIMITS=Object.freeze({
 size:Object.freeze({min:10,max:32,initial:16}),
 width:Object.freeze({min:25,max:100,initial:50}),
 height:Object.freeze({min:44,max:120,initial:44}),
 gap:Object.freeze({min:0,max:24,initial:8}),
 radius:Object.freeze({min:0,max:32,initial:8}),
 opacity:Object.freeze({min:0,max:100,initial:100})
});
export const MAX_PREVIEW_BUTTONS=24;
export const ICONS=Object.freeze(['none','plus','minus','arrowUp','arrowDown','star']);
export function createButton(id,delta=5){
 return {id,delta,label:'',color:'#FBBF24',icon:'none',visible:true,
 ...Object.fromEntries(Object.entries(BUTTON_LIMITS).map(([key,r])=>[key,r.initial]))};
}
export function createControls(role){
 const color=role==='sub'?'#EF4444':'#FBBF24';
 return {enabled:false,arbitrary:false,direct:false,nextId:5,buttons:[-5,5,-10,10].map((d,i)=>({...createButton(i+1,d),color}))};
}
export function addButton(state,color){
 if(state.buttons.length>=MAX_PREVIEW_BUTTONS)return null;
 const b={...createButton(state.nextId),color};
 return {...state,nextId:state.nextId+1,buttons:[...state.buttons,b]};
}
export function removeButton(state,id){
 if(!state.buttons.some(b=>b.id===id))return state;
 return {...state,buttons:state.buttons.filter(b=>b.id!==id)};
}
export function moveButton(state,id,direction){
 if(direction!==-1&&direction!==1)return state;
 const i=state.buttons.findIndex(b=>b.id===id),j=i+direction;
 if(i<0||j<0||j>=state.buttons.length)return state;
 const buttons=[...state.buttons];[buttons[i],buttons[j]]=[buttons[j],buttons[i]];
 return {...state,buttons};
}
export function normalizeButtonNumber(key,raw,previous,commit=false){
 if(!Object.hasOwn(BUTTON_LIMITS,key)||!['number','string'].includes(typeof raw)||String(raw).trim()==='')return previous;
 const r=BUTTON_LIMITS[key],n=Number(raw);
 if(!Number.isFinite(n))return previous;
 if(!commit&&(!Number.isInteger(n)||n<r.min||n>r.max))return previous;
 return Math.max(r.min,Math.min(r.max,Math.round(n)));
}
export function normalizeDelta(raw,previous){
 if(!['number','string'].includes(typeof raw)||String(raw).trim()==='')return previous;
 const n=Number(raw);
 // A conservative visual-preview input bound, not a production counter limit.
 return Number.isFinite(n)&&n!==0&&Math.abs(n)<=1e9?n:previous;
}
export function buttonCaption(b){
 const glyph={none:'',plus:'+',minus:'−',arrowUp:'↑',arrowDown:'↓',star:'★'}[b.icon]||'';
 const delta=b.delta>0?'+'+b.delta:'−'+Math.abs(b.delta);
 return [glyph,b.label||delta].filter(Boolean).join(' ');
}
export function visibleButtons(state){return state.enabled?state.buttons.filter(b=>b.visible):[];}
