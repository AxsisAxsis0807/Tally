import { BUTTON_LIMITS, ICONS, MAX_PREVIEW_BUTTONS, addButton, removeButton, moveButton, normalizeButtonNumber, normalizeDelta } from './custom-buttons.js';
import { normalizeHex } from './appearance.js';
import { label } from './preview-i18n.js';
function make(doc,tag,text){const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;return e;}
function button(doc,caption,fn){const b=make(doc,'button',caption);b.type='button';b.className='mui-button';b.addEventListener('click',fn);return b;}
function field(doc,parent,caption,type,value,change){
 const row=make(doc,'label');row.style.cssText='display:grid;gap:4px;margin:8px 0;min-width:0';row.append(make(doc,'span',caption));
 const input=make(doc,'input');input.type=type;input.style.cssText='max-width:100%;min-width:0;font:inherit';input.setAttribute('aria-label',caption);
 if(type==='checkbox'){input.checked=value;input.addEventListener('change',()=>change(input.checked,input));}
 else{input.value=String(value);input.addEventListener(type==='number'?'change':'input',()=>change(input.value,input));}
 row.append(input);parent.append(row);return input;
}
export function appendCustomButtonSettings(parent,doc,key,ctx,render){
 const t=k=>label(doc.documentElement.lang,k), a=ctx.settings[key];
 const outer=make(doc,'details');outer.style.cssText='border-top:1px solid var(--mui-border);padding:12px 0';
 outer.append(make(doc,'summary',t(key==='main'?'mainButtons':'subButtons')));
 const update=()=>render(ctx);
 for(const k of ['enabled','arbitrary','direct'])field(doc,outer,t('custom_'+k),'checkbox',a.controls[k],v=>{a.controls[k]=v;update();});
 const list=make(doc,'div');outer.append(list);
 function rebuild(focusId,action){
  list.replaceChildren();const state=a.controls;
  for(let i=0;i<state.buttons.length;i++){
   const b=state.buttons[i], group=make(doc,'details');group.style.cssText='border:1px solid var(--mui-border);border-radius:8px;padding:8px;margin:8px 0;min-width:0';
   group.open=b.id===focusId;const title=make(doc,'summary',t('custom_button')+' '+(i+1));group.append(title);
   const modify=(k,v)=>{b[k]=v;update();};
   field(doc,group,t('custom_label'),'text',b.label,v=>modify('label',v)).maxLength=80;
   const delta=field(doc,group,t('custom_delta'),'number',b.delta,(v,input)=>{const n=normalizeDelta(v,b.delta);input.value=String(n);modify('delta',n);});delta.step='any';
   const picker=field(doc,group,t('color'),'color',b.color,v=>{const n=normalizeHex(v,b.color);hex.value=n;modify('color',n);});
   const hex=field(doc,group,t('hex'),'text',b.color,v=>{if(/^#[0-9a-f]{6}$/i.test(v)){const n=normalizeHex(v,b.color);picker.value=n;modify('color',n);}});hex.addEventListener('change',()=>{hex.value=b.color;});
   field(doc,group,t('custom_visible'),'checkbox',b.visible,v=>modify('visible',v));
   const icon=make(doc,'select');icon.className='mui-select';icon.setAttribute('aria-label',t('custom_icon'));icon.style.cssText='max-width:100%;width:100%';
   for(const value of ICONS){const option=make(doc,'option',t('icon_'+value));option.value=value;icon.append(option);}icon.value=b.icon;icon.addEventListener('change',()=>{if(ICONS.includes(icon.value))modify('icon',icon.value);});group.append(icon);
   for(const [k,r] of Object.entries(BUTTON_LIMITS)){
    const slider=field(doc,group,t('button_'+k)+' '+t('custom_slider'),'range',b[k],v=>commit(v));
    const numeric=field(doc,group,t('button_'+k)+' '+t('custom_number'),'number',b[k],v=>commit(v));
    for(const el of [slider,numeric]){el.min=String(r.min);el.max=String(r.max);el.step='1';el.value=String(b[k]);}
    numeric.addEventListener('input',()=>{const next=normalizeButtonNumber(k,numeric.value,b[k],false);slider.value=String(next);modify(k,next);});
    function commit(v){const n=normalizeButtonNumber(k,v,b[k],true);slider.value=String(n);numeric.value=String(n);modify(k,n);}
   }
   const actions=make(doc,'div');actions.style.cssText='display:flex;flex-wrap:wrap;gap:6px';
   const up=button(doc,t('custom_up'),()=>{a.controls=moveButton(a.controls,b.id,-1);update();rebuild(b.id,'up');});
   const down=button(doc,t('custom_down'),()=>{a.controls=moveButton(a.controls,b.id,1);update();rebuild(b.id,'down');});
   const del=button(doc,t('custom_remove'),()=>{a.controls=removeButton(a.controls,b.id);update();rebuild(null,'add');});
   up.disabled=i===0;down.disabled=i===state.buttons.length-1;actions.append(up,down,del);group.append(actions);list.append(group);
   if(b.id===focusId&&action){const target=action==='up'?up:action==='down'?down:title;(target.disabled?title:target).focus();}
  }
  const add=button(doc,t('custom_add'),()=>{const next=addButton(a.controls,a.color);if(next){a.controls=next;update();rebuild(next.buttons.at(-1).id,'new');}});
  add.disabled=state.buttons.length>=MAX_PREVIEW_BUTTONS;list.append(add);if(action==='add')add.focus();
 }
 rebuild();parent.append(outer);
}
