import { TEXT_PARTS, TEXT_LIMITS, FONT_FAMILIES, createTextStyle, normalizeTextNumber } from './typography.js';
import { normalizeHex } from './appearance.js';
import { label } from './preview-i18n.js';
function el(doc,tag,text){const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;return n;}
function row(doc,caption){const n=el(doc,'div');n.style.cssText='display:grid;gap:5px;margin:10px 0;min-width:0';n.append(el(doc,'span',caption));return n;}
function input(doc,type,caption){const n=el(doc,'input');n.type=type;n.setAttribute('aria-label',caption);n.style.cssText='max-width:100%;min-width:0;font:inherit';return n;}
function button(doc,caption,fn){const n=el(doc,'button',caption);n.type='button';n.className='mui-button';n.addEventListener('click',fn);return n;}
export function appendTypographySettings(parent,doc,settingsKey,ctx,render){
 const t=k=>label(doc.documentElement.lang,k),a=ctx.settings[settingsKey];
 const outer=el(doc,'details');outer.style.cssText='border-top:1px solid var(--mui-border);padding:12px 0';
 outer.append(el(doc,'summary',t(settingsKey==='main'?'type_main':'type_sub')));
 outer.append(el(doc,'p',t('type_priority')));
 for(const part of TEXT_PARTS){
  const group=el(doc,'details');group.style.cssText='border:1px solid var(--mui-border);border-radius:8px;padding:8px;margin:8px 0;min-width:0';
  group.append(el(doc,'summary',t('type_'+part)));
  const fields=el(doc,'div');group.append(fields);
  function rebuild(){
   fields.replaceChildren();const s=a.typography[part];
   const update=(key,value)=>{s[key]=value;render(ctx);};
   const fr=row(doc,t('type_font'));const select=el(doc,'select');select.className='mui-select';select.setAttribute('aria-label',t('type_font'));select.style.cssText='width:100%;min-width:0';
   for(const value of Object.keys(FONT_FAMILIES)){const opt=el(doc,'option',t('type_font_'+value));opt.value=value;select.append(opt);}
   select.value=s.font;select.addEventListener('change',()=>{if(Object.hasOwn(FONT_FAMILIES,select.value))update('font',select.value);});fr.append(select);fields.append(fr);
   for(const key of ['customColor','outline','shadow']){
    const r=row(doc,t('type_'+key)),check=input(doc,'checkbox',t('type_'+key));check.checked=s[key];
    check.addEventListener('change',()=>update(key,check.checked));r.append(check);fields.append(r);
   }
   for(const key of ['color','strokeColor','shadowColor']){
    const r=row(doc,t('type_'+key)),picker=input(doc,'color',t('type_'+key)),hex=input(doc,'text',t('type_'+key)+' HEX');
    picker.value=s[key];hex.value=s[key];
    picker.addEventListener('input',()=>{const next=normalizeHex(picker.value,s[key]);hex.value=next;update(key,next);});
    hex.addEventListener('input',()=>{if(/^#[0-9a-f]{6}$/i.test(hex.value)){const next=normalizeHex(hex.value,s[key]);picker.value=next;update(key,next);}});
    hex.addEventListener('change',()=>{hex.value=s[key];});r.append(picker,hex);fields.append(r);
   }
   for(const [key,rule] of Object.entries(TEXT_LIMITS)){
    const r=row(doc,t('type_'+key)),slider=input(doc,'range',t('type_'+key)+' '+t('custom_slider')),number=input(doc,'number',t('type_'+key)+' '+t('custom_number'));
    slider.className='mui-slider';
    for(const el of [slider,number]){el.min=String(rule.min);el.max=String(rule.max);el.step=String(rule.step);el.value=String(s[key]);}
    const commit=raw=>{const next=normalizeTextNumber(key,raw,s[key],true);slider.value=String(next);number.value=String(next);update(key,next);};
    slider.addEventListener('input',()=>commit(slider.value));
    number.addEventListener('input',()=>{const next=normalizeTextNumber(key,number.value,s[key],false);slider.value=String(next);if(next!==s[key])update(key,next);});
    number.addEventListener('change',()=>commit(number.value));
    r.append(slider,number,button(doc,t('resetItem'),()=>commit(createTextStyle(part)[key])));fields.append(r);
   }
   const reset=button(doc,t('type_reset'),()=>{a.typography[part]=createTextStyle(part);render(ctx);rebuild();group.querySelector('summary')?.focus();});fields.append(reset);
  }
  rebuild();outer.append(group);
 }
 // No file processing or upload during this visual phase.
 const fileRow=row(doc,t('type_file')),file=input(doc,'file',t('type_file'));
 file.accept='.ttf,.otf,.woff2';file.disabled=true;
 fileRow.append(file,el(doc,'small',t('type_file_note')));outer.append(fileRow);
 parent.append(outer);
}
