import { MESSAGE_STATES, MESSAGE_POSITIONS, MESSAGE_DURATION, isTerminalMessage, createMessageSettings, normalizeDuration } from './messages.js';
import { TEXT_LIMITS, normalizeTextNumber } from './typography.js';
import { previewFixture } from './preview-model.js';
import { normalizeHex } from './appearance.js';
import { label } from './preview-i18n.js';
function el(doc,tag,text){const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;return n;}
function row(doc,caption){const n=el(doc,'div');n.style.cssText='display:grid;gap:5px;margin:10px 0;min-width:0';n.append(el(doc,'span',caption));return n;}
function control(doc,type,caption){const n=el(doc,'input');n.type=type;n.setAttribute('aria-label',caption);n.style.cssText='max-width:100%;min-width:0;font:inherit';return n;}
function button(doc,caption,fn){const n=el(doc,'button',caption);n.type='button';n.className='mui-button';n.addEventListener('click',fn);return n;}
export function appendMessageSettings(parent,doc,ctx,render,selectState){
 const t=k=>label(doc.documentElement.lang,k);
 const outer=el(doc,'details');outer.style.cssText='border-top:1px solid var(--mui-border);padding:12px 0';
 outer.append(el(doc,'summary',t('msg_settings')),el(doc,'p',t('msg_note')));
 for(const state of MESSAGE_STATES){
  const group=el(doc,'details');group.style.cssText='border:1px solid var(--mui-border);border-radius:8px;padding:8px;margin:8px 0;min-width:0';
  const title=el(doc,'summary',t(state));group.append(title);
  const fields=el(doc,'div');group.append(fields);
  function rebuild(){
   fields.replaceChildren();const s=ctx.settings.messages[state];
   const update=(key,value)=>{s[key]=value;ctx.messagePlayback.reset();render(ctx);};
   const enabled=row(doc,t('msg_enabled')),check=control(doc,'checkbox',t('msg_enabled'));check.checked=s.enabled;
   check.addEventListener('change',()=>update('enabled',check.checked));enabled.append(check);fields.append(enabled);
   const textRow=row(doc,t('msg_text')),text=el(doc,'textarea');text.value=s.text;text.maxLength=240;text.rows=2;text.setAttribute('aria-label',t('msg_text'));text.style.cssText='width:100%;min-width:0;box-sizing:border-box;font:inherit;resize:vertical';
   text.addEventListener('input',()=>update('text',text.value));textRow.append(text);fields.append(textRow);
   for(const key of ['stateColor','color']){
    const r=row(doc,t('msg_'+key)),picker=control(doc,'color',t('msg_'+key)),hex=control(doc,'text',t('msg_'+key)+' HEX');picker.value=s[key];hex.value=s[key];
    picker.addEventListener('input',()=>{const v=normalizeHex(picker.value,s[key]);hex.value=v;update(key,v);});
    hex.addEventListener('input',()=>{if(/^#[0-9a-f]{6}$/i.test(hex.value)){const v=normalizeHex(hex.value,s[key]);picker.value=v;update(key,v);}});
    hex.addEventListener('change',()=>{hex.value=s[key];});r.append(picker,hex);fields.append(r);
   }
   for(const key of ['customColor','customScale','customWeight']){
    const r=row(doc,t('msg_'+key)),toggle=control(doc,'checkbox',t('msg_'+key));toggle.checked=s[key];toggle.addEventListener('change',()=>update(key,toggle.checked));r.append(toggle);fields.append(r);
   }
   const p=row(doc,t('msg_position')),select=el(doc,'select');select.className='mui-select';select.style.cssText='width:100%;min-width:0';select.setAttribute('aria-label',t('msg_position'));
   for(const value of MESSAGE_POSITIONS){const opt=el(doc,'option',t('msg_pos_'+value));opt.value=value;select.append(opt);}
   select.value=s.position;select.addEventListener('change',()=>{if(MESSAGE_POSITIONS.includes(select.value))update('position',select.value);});p.append(select);fields.append(p);
   for(const key of ['scale','weight',...(isTerminalMessage(state)?[]:['duration'])]){
    const rule=key==='duration'?MESSAGE_DURATION:TEXT_LIMITS[key],normalize=key==='duration'?(raw,old,commit)=>normalizeDuration(raw,old,commit):(raw,old,commit)=>normalizeTextNumber(key,raw,old,commit);
    const r=row(doc,t('msg_'+key)),slider=control(doc,'range',t('msg_'+key)+' '+t('custom_slider')),number=control(doc,'number',t('msg_'+key)+' '+t('custom_number'));slider.className='mui-slider';
    for(const n of [slider,number]){n.min=String(rule.min);n.max=String(rule.max);n.step=String(rule.step);n.value=String(s[key]);}
    const commit=raw=>{const v=normalize(raw,s[key],true);slider.value=number.value=String(v);update(key,v);};
    slider.addEventListener('input',()=>commit(slider.value));number.addEventListener('input',()=>{const v=normalize(number.value,s[key],false);slider.value=String(v);if(v!==s[key])update(key,v);});number.addEventListener('change',()=>commit(number.value));
    r.append(slider,number,button(doc,t('resetItem'),()=>commit(createMessageSettings(state,previewFixture(state))[key])));fields.append(r);
   }
   if(isTerminalMessage(state))fields.append(el(doc,'p',t('msg_persistent')));
   fields.append(button(doc,t('msg_preview'),()=>{selectState(state);ctx.messagePlayback.play(state,s.duration);render(ctx);}));
   fields.append(button(doc,t('msg_reset'),()=>{ctx.settings.messages[state]=createMessageSettings(state,previewFixture(state));ctx.messagePlayback.reset();render(ctx);rebuild();title.focus();}));
  }
  rebuild();outer.append(group);
 }
 parent.append(outer);
}
