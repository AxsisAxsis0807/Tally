import { GAUGES } from './preview-model.js';
import { GAUGE_LIMITS, VALUE_MODES, createAppearance, normalizeGaugeInput, normalizeHex } from './appearance.js';
import { label } from './preview-i18n.js';

function el(doc,tag,text){const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;return e;}
function row(doc,caption){
 const r=el(doc,'div');r.style.cssText='display:grid;gap:5px;margin:12px 0;min-width:0';
 r.append(el(doc,'span',caption));return r;
}
function field(doc,caption,type,value,onChange){
 const input=el(doc,'input');input.type=type;input.setAttribute('aria-label',caption);
 input.style.cssText='max-width:100%;min-width:0;font:inherit';
 if(type==='checkbox'){input.checked=value;input.addEventListener('change',()=>onChange(input.checked));}
 else{input.value=value;input.addEventListener('input',()=>onChange(input.value));}
 return input;
}
function choices(doc,caption,values,value,onChange,t){
 const input=el(doc,'select');input.className='mui-select';input.setAttribute('aria-label',caption);
 input.style.cssText='max-width:100%;width:100%;min-width:0';
 for(const key of values){const option=el(doc,'option',t(key==='remaining'?'remainingMode':key));option.value=key;input.append(option);}
 input.value=value;input.addEventListener('change',()=>onChange(input.value));return input;
}
export function appendAppearanceSettings(parent,doc,settingsKey,ctx,render){
 const role=settingsKey==='secondary'?'sub':'main';const a=ctx.settings[settingsKey];
 const t=k=>label(doc.documentElement.lang,k);
 const details=el(doc,'details');details.style.cssText='border-top:1px solid var(--mui-border);padding:12px 0';
 details.append(el(doc,'summary',t(role==='sub'?'subAppearance':'mainAppearance')));
 const update=(key,value)=>{a[key]=value;render(ctx);};
 for(const key of ['name','unit']){
  const r=row(doc,t(key));r.append(field(doc,t(key),'text',a[key],v=>update(key,v)));details.append(r);
 }
 const colorRow=row(doc,t('color'));
 const picker=el(doc,'input');picker.type='color';picker.value=a.color;picker.setAttribute('aria-label',t('color'));
 const hex=el(doc,'input');hex.type='text';hex.value=a.color;hex.setAttribute('aria-label',t('hex'));hex.style.cssText='max-width:100%;min-width:0';
 picker.addEventListener('input',()=>{const next=normalizeHex(picker.value,a.color);hex.value=next;update('color',next);});
 hex.addEventListener('input',()=>{const next=normalizeHex(hex.value,a.color);if(/^#[0-9a-f]{6}$/i.test(hex.value)){picker.value=next;update('color',next);}});
 hex.addEventListener('change',()=>{hex.value=a.color;});colorRow.append(picker,hex);details.append(colorRow);
 for(const key of ['nameVisible','number','goalVisible','percentVisible','reverse']){
  const r=row(doc,t(key));r.append(field(doc,t(key),'checkbox',a[key],v=>update(key,v)));details.append(r);
 }
 for(const [key,values] of [['mode',VALUE_MODES],['gauge',GAUGES]]){
  const r=row(doc,t(key));r.append(choices(doc,t(key),values,a[key],v=>update(key,v),t));details.append(r);
 }
 for(const [key,rule] of Object.entries(GAUGE_LIMITS)){
  const r=row(doc,t(key));const range=el(doc,'input');range.type='range';range.className='mui-slider';
  const numeric=el(doc,'input');numeric.type='number';numeric.style.cssText='width:100%;min-width:0';
  for(const input of [range,numeric]){input.min=String(rule.min);input.max=String(rule.max);input.step='1';input.value=String(a[key]);input.setAttribute('aria-label',t(key)+(input===range?' (slider)':' (number)'));}
  const commit=raw=>{const next=normalizeGaugeInput(key,raw,a[key],true);range.value=String(next);numeric.value=String(next);update(key,next);};
  range.addEventListener('input',()=>commit(range.value));
  numeric.addEventListener('input',()=>{if(numeric.value.trim()==='')return;const n=Number(numeric.value);if(Number.isInteger(n)&&n>=rule.min&&n<=rule.max){range.value=String(n);update(key,n);}});
  numeric.addEventListener('change',()=>commit(numeric.value));
  const reset=el(doc,'button',t('resetItem'));reset.type='button';reset.className='mui-button';reset.addEventListener('click',()=>commit(rule.initial));
  r.append(range,numeric,reset);details.append(r);
 }
 parent.append(details);
}
