// U08/U09: visual state metadata only; never decides actual challenge results.
export const MESSAGE_STATES=Object.freeze(['checkpointNear','checkpoint','goalNear','success','failureNear','failure']);
export const MESSAGE_POSITIONS=Object.freeze(['above','below','afterGauge']);
export const MESSAGE_DURATION=Object.freeze({min:1,max:30,initial:3,step:1});
export function isTerminalMessage(state){return state==='success'||state==='failure';}
export function createMessageSettings(state,fixture){
 return {enabled:true,text:fixture.message,stateColor:fixture.color,customColor:false,color:fixture.color,
  customScale:false,scale:100,customWeight:false,weight:800,position:'afterGauge',duration:MESSAGE_DURATION.initial};
}
export function createMessages(fixtures){return Object.fromEntries(MESSAGE_STATES.map(state=>[state,createMessageSettings(state,fixtures[state])]));}
const hex=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
export function normalizeDuration(raw,previous,commit=false){
 if(!['number','string'].includes(typeof raw)||String(raw).trim()==='')return previous;
 const n=Number(raw);if(!Number.isFinite(n))return previous;
 const next=Math.max(MESSAGE_DURATION.min,Math.min(MESSAGE_DURATION.max,Math.round(n)));
 return commit||next===n?next:previous;
}
export function stateColorFor(settings,state,fixture){
 const color=Object.hasOwn(settings,state)?settings[state]?.stateColor:null;
 return hex(color)?color:hex(fixture?.color)?fixture.color:null;
}
export function resolveMessage(settings,state,typography,visible=true,expired=false){
 if(!visible||!MESSAGE_STATES.includes(state)||!Object.hasOwn(settings,state))return null;
 const entry=settings[state];
 if(!entry?.enabled||typeof entry.text!=='string'||!entry.text.trim()||(!isTerminalMessage(state)&&expired))return null;
 const color=entry.customColor&&hex(entry.color)?entry.color:typography.customColor&&hex(typography.color)?typography.color:hex(entry.stateColor)?entry.stateColor:null;
 return {text:entry.text,position:MESSAGE_POSITIONS.includes(entry.position)?entry.position:'afterGauge',
  style:{...typography,...(entry.customScale?{scale:entry.scale}:{}),...(entry.customWeight?{weight:entry.weight}:{})},color,
  duration:isTerminalMessage(state)?null:normalizeDuration(entry.duration,MESSAGE_DURATION.initial,true)};
}
// Explicit duration preview only. Selecting or editing a state shows its static fixture.
export function createMessagePlayback(clock,onExpire){
 let handle=null,expired=null,generation=0;
 function reset(){generation++;if(handle!==null)clock.clearTimeout(handle);handle=null;expired=null;}
 return {reset,expired:state=>expired===state,
  play(state,seconds){reset();if(!MESSAGE_STATES.includes(state)||isTerminalMessage(state))return;
   const version=generation;handle=clock.setTimeout(()=>{if(version!==generation)return;handle=null;expired=state;onExpire();},normalizeDuration(seconds,MESSAGE_DURATION.initial,true)*1000);
  }};
}
