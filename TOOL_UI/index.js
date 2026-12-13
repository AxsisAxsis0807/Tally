import css from './preview.css?inline';
import { DEFAULT_PREVIEW, GAUGES, PANELS, STATES, previewFixture, gaugeFraction } from './preview-model.js';
import { label } from './preview-i18n.js';

// Ephemeral visual state, scoped to one mounted document. Never stored or sent.
const contexts=new WeakMap();
function node(doc,tag,cls,text){const e=doc.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function disabledButton(doc,text){const b=node(doc,'button','tally-btn',text);b.type='button';b.disabled=true;return b;}
function gauge(doc,mode,fraction,color){
 const g=node(doc,'div','tally-gauge tally-gauge--'+mode);g.setAttribute('aria-hidden','true');
 g.style.setProperty('--fraction',String(fraction));g.style.setProperty('--gauge-color',color);
 if(mode==='segments'){for(let i=0;i<20;i++){const s=node(doc,'span');s.style.setProperty('--segment-fill',String(Math.max(0,Math.min(1,fraction*20-i))));g.append(s);}}
 if(mode==='circle'){const center=node(doc,'span','tally-circle-center');g.append(center);}
 if(mode==='standard'||mode==='gradient')g.append(node(doc,'span','tally-fill'));
 return g;
}
function render(ctx){
 const {doc,root,settings:s,obs}=ctx;const t=k=>label(doc.documentElement.lang,k);const f=previewFixture(s.state);
 const mainColor=s.state.startsWith('failure')?'#FBBF24':f.color||'#FBBF24';
 const subColor='#EF4444';
 root.replaceChildren();root.className='tally-preview'+(obs?' tally-obs':'');
 if(!obs)root.append(node(doc,'div','tally-preview-label',t('preview')));
 if(s.attempt)root.append(node(doc,'div','tally-attempt','ATTEMPT #3'));
 const timing=node(doc,'section','tally-timing');
 if(s.timer){
 timing.append(node(doc,'span','tally-muted',t('elapsed')),node(doc,'div','tally-time',f.elapsed));
 if(s.splits){
 const splits=node(doc,'div','tally-splits');
 for(const [n,time] of [[25,'00:51:12'],[50,'01:43:22'],[75,'02:58:04']]){
 if(f.win<n)continue;const row=node(doc,'div','tally-split');row.append(node(doc,'span','','✓ '+n+' WIN'),node(doc,'span','',time));splits.append(row);}
 if(s.state==='success'||s.state==='failure'){const row=node(doc,'div','tally-split tally-final');row.append(node(doc,'span','',t('final')),node(doc,'span','',f.elapsed));splits.append(row);}
 timing.append(splits);
 }}
 if(s.timer&&s.timerPosition==='top')root.append(timing);
 const counters=node(doc,'div','tally-counters'+(s.sub?' tally-dual':''));
 function counter(name,value,goal,color,role){
 const card=node(doc,'section','tally-counter tally-panel--'+s.panel);card.dataset.counter=role;card.style.setProperty('--counter-color',color);
 card.append(node(doc,'h2','tally-name',name));
 const amount=node(doc,'div','tally-amount');
 if(!obs&&s.panel==='compact')amount.append(disabledButton(doc,'−1'));
 if(s.number){const n=node(doc,'div','tally-number');n.append(node(doc,'span','tally-current',String(value)),node(doc,'span','tally-goal',' / '+goal));amount.append(n);}
 if(!obs&&s.panel==='compact')amount.append(disabledButton(doc,'+1'));
 if(amount.childElementCount)card.append(amount);
 if(s.gauge!=='none')card.append(gauge(doc,s.gauge,gaugeFraction(value,goal,s.reverse),color));
 card.append(node(doc,'span','tally-muted',Math.round(gaugeFraction(value,goal)*100)+'%'));
 const onSub=s.state.startsWith('failure');if(s.message&&f.message&&((role==='sub'&&onSub)||(role==='main'&&!onSub)))card.append(node(doc,'div','tally-message',f.message));
 if(!obs&&s.panel!=='hidden'&&s.panel!=='compact'){const controls=node(doc,'div','tally-controls');controls.append(disabledButton(doc,'−1'),disabledButton(doc,'+1'));card.append(controls);}
 return card;
 }
 const primary=counter('WIN',f.win,100,mainColor,'main');
 if(s.sub){const secondary=counter('LOSE',f.lose,10,subColor,'sub');counters.append(...(s.side==='left'?[secondary,primary]:[primary,secondary]));}else counters.append(primary);
 root.append(counters);
 if(s.timer&&s.timerPosition==='bottom')root.append(timing);
 if(s.stats){const stats=node(doc,'div','tally-stats');const entries=[[t('remaining'),String(100-f.win)]];if(s.sub)entries.push([t('rate'),(f.win/(f.win+f.lose)*100).toFixed(1)+'%'],[t('matches'),String(f.win+f.lose)]);for(const [name,value] of entries){const cell=node(doc,'div','tally-stat');cell.append(node(doc,'span','tally-muted',name),node(doc,'strong','',value));stats.append(cell);}root.append(stats);}
 if(!obs&&s.panel!=='hidden'){const actions=node(doc,'div','tally-actions');for(const k of ['reset','undo','redo','locked'])actions.append(disabledButton(doc,t(k)));root.append(actions,node(doc,'small','tally-muted',t('inactive')));}
}
export function renderToolSlot(container){
 const doc=container.ownerDocument;const style=node(doc,'style');style.textContent=css;
 const root=node(doc,'div');container.append(style,root);
 const ctx={doc,root,settings:{...DEFAULT_PREVIEW},obs:new URLSearchParams(doc.defaultView.location.search).get('obs')==='true'};
 contexts.set(doc,ctx);render(ctx);
 const observer=new doc.defaultView.MutationObserver(()=>render(ctx));observer.observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 return ()=>{observer.disconnect();if(contexts.get(doc)===ctx)contexts.delete(doc);style.remove();root.remove();};
}
export function renderDisplayPreview(body){
 const doc=body.ownerDocument,ctx=contexts.get(doc);if(!ctx||ctx.obs)return;
 const t=k=>label(doc.documentElement.lang,k);const s=ctx.settings;
 const section=node(doc,'div','tally-preview-settings');
 section.append(node(doc,'p','',t('preview')));
 const fields=[['state',STATES],['gauge',GAUGES],['panel',PANELS],['sub'],['side',['left','right']],['timer'],['timerPosition',['top','bottom']],['splits'],['stats'],['attempt'],['number'],['reverse'],['message']];
 for(const [key,options] of fields){const row=node(doc,'label','mui-setting-row');row.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:12px;margin:12px 0;';row.append(node(doc,'span','',t(key)));const input=node(doc,options?'select':'input');if(options){for(const v of options){const o=node(doc,'option','',t(v));o.value=v;input.append(o);}input.value=s[key];}else{input.type='checkbox';input.checked=s[key];}input.addEventListener('change',()=>{s[key]=options?input.value:input.checked;if(key==='state'&&s.state.startsWith('failure')){s.sub=true;section.querySelector('[data-field=sub]').checked=true;}render(ctx);});input.dataset.field=key;row.append(input);section.append(row);}
 const restore=node(doc,'button','mui-menu-item',t('restore'));restore.type='button';restore.addEventListener('click',()=>{Object.assign(s,DEFAULT_PREVIEW);for(const input of section.querySelectorAll('[data-field]')){const key=input.dataset.field;if(input.type==='checkbox')input.checked=s[key];else input.value=s[key];}render(ctx);});section.append(restore);body.append(section);
}
