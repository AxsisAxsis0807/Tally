import css from './preview.css?inline';
import { createPreviewSettings, PANELS, STATES, previewFixture, gaugeFraction } from './preview-model.js';
import { formatPreviewValue } from './appearance.js';
import { appendAppearanceSettings } from './appearance-settings.js';
import { label } from './preview-i18n.js';
import { visibleButtons, buttonCaption } from './custom-buttons.js';
import { appendCustomButtonSettings } from './custom-button-settings.js';
import { applyTextStyle } from './typography.js';
import { appendTypographySettings } from './typography-settings.js';
import { resolveMessage, stateColorFor, createMessagePlayback } from './messages.js';
import { appendMessageSettings } from './message-settings.js';
import { createEffectLayer, playEffect, eventForState } from './animations.js';
import { setPreviewContext, getPreviewContext, deletePreviewContext } from './preview-registry.js';
import { createToolSettings } from './settings-model.js';
import { renderRemote } from './remote-view.js';

// Ephemeral visual state, scoped to one mounted document. Never stored or sent.
function node(doc,tag,cls,text){const e=doc.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function disabledButton(doc,text){const b=node(doc,'button','tally-btn',text);b.type='button';b.disabled=true;return b;}
function previewControls(doc,a,value,t){
 const wrapper=node(doc,'div','tally-extra-controls');
 const buttons=visibleButtons(a.controls);
 if(buttons.length){
  const list=node(doc,'div','tally-custom-list');list.style.gap=Math.max(...buttons.map(b=>b.gap))+'px';
  for(const b of buttons){
   const button=disabledButton(doc,buttonCaption(b));button.className+=' tally-custom-btn';
   for(const [k,v] of Object.entries({'--custom-color':b.color,'--custom-size':b.size+'px','--custom-width':b.width+'%','--custom-height':b.height+'px','--custom-gap':b.gap+'px','--custom-radius':b.radius+'px','--custom-opacity':b.opacity/100}))button.style.setProperty(k,String(v));
   list.append(button);
  }
  wrapper.append(list);
 }
 for(const [flag,caption,sample,actions] of [['arbitrary','custom_arbitrary','35',['−','+']],['direct','custom_direct',String(value),[t('custom_apply')]]]){
  if(!a.controls[flag])continue;
  const row=node(doc,'div','tally-value-edit'),name=node(doc,'label','tally-muted',t(caption)),input=node(doc,'input','tally-preview-input');
  input.type='number';input.value=sample;input.step='any';input.setAttribute('aria-label',a.name+' '+t(caption));input.disabled=true;
  name.append(input);row.append(name,...actions.map(k=>disabledButton(doc,k)));wrapper.append(row);
 }
 return wrapper.childElementCount?wrapper:null;
}
function gauge(doc,a,fraction,color){
 const mode=a.gauge;
 const g=node(doc,'div','tally-gauge tally-gauge--'+mode);g.setAttribute('aria-hidden','true');
 const props={'--fraction':fraction,'--gauge-color':color,'--gauge-thickness':a.thickness+'px','--gauge-length':a.length+'%','--gauge-radius':a.radius+'px','--track-opacity':a.trackOpacity/100,'--fill-opacity':a.fillOpacity/100,'--circle-size':Math.round(a.length*1.3)+'px'};
 for(const [key,value] of Object.entries(props))g.style.setProperty(key,String(value));
 if(mode==='circle'){
  const ns='http://www.w3.org/2000/svg';const svg=doc.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 140 140');
  const radius=48,circ=2*Math.PI*radius;
  for(const progress of [false,true]){
   const ring=doc.createElementNS(ns,'circle');ring.setAttribute('cx','70');ring.setAttribute('cy','70');ring.setAttribute('r',String(radius));ring.setAttribute('fill','none');
   ring.setAttribute('stroke',progress?color:'var(--mui-border)');ring.setAttribute('stroke-width',String(a.thickness));ring.setAttribute('opacity',String((progress?a.fillOpacity:a.trackOpacity)/100));
   if(progress){ring.setAttribute('stroke-dasharray',String(circ));ring.setAttribute('stroke-dashoffset',String(circ*(1-fraction)));ring.setAttribute('transform','rotate(-90 70 70)');ring.setAttribute('stroke-linecap',a.radius?'round':'butt');if(fraction===0)ring.setAttribute('visibility','hidden');}
   svg.append(ring);
  }
  g.append(svg);return g;
 }
 function layers(parent,part){const track=node(doc,'span','tally-track');const fill=node(doc,'span','tally-fill');fill.style.width=(part*100)+'%';parent.append(track,fill);}
 if(mode==='segments'){for(let i=0;i<20;i++){const segment=node(doc,'span','tally-segment');layers(segment,Math.max(0,Math.min(1,fraction*20-i)));g.append(segment);}}
 else layers(g,fraction);
 return g;
}
function render(ctx){
 const {doc,root,settings:s,obs}=ctx;const t=k=>label(doc.documentElement.lang,k);
 if(ctx.remote){renderRemote(root,doc,t);return;}
 const f=previewFixture(s.state);
 const stateColor=stateColorFor(s.messages,s.state,f);
 const mainColor=s.state.startsWith('failure')?s.main.color:stateColor||s.main.color;
 const subColor=s.state.startsWith('failure')?stateColor||s.secondary.color:s.secondary.color;
 root.replaceChildren();root.className='tally-preview'+(obs?' tally-obs':'');
 const display=(ctx.toolSettings&&ctx.toolSettings.display)||{};
 root.dataset.bg=display.background||'normal';root.dataset.align=display.align||'center';root.dataset.panel=display.panel?'on':'off';
 root.classList.toggle('tally-has-padding',(display.paddingY||0)+(display.paddingX||0)>0);
 root.classList.toggle('tally-has-gap',(display.gap||0)>0);
 root.style.setProperty('--tally-pad-y',String(display.paddingY||0));root.style.setProperty('--tally-pad-x',String(display.paddingX||0));
 root.style.setProperty('--tally-gap',String(display.gap||0));root.style.setProperty('--tally-panel-opacity',String(display.panelOpacity??85));
 root.style.setProperty('--tally-text-shadow',(display.textShadow||0)>0?'0 2px '+display.textShadow+'px rgba(0,0,0,.55)':'none');
 root.append(createEffectLayer(doc));
 if(!obs)root.append(node(doc,'div','tally-preview-label',t('preview')));
 if(s.attempt)root.append(node(doc,'div','tally-attempt','ATTEMPT #3'));
 const timing=node(doc,'section','tally-timing');
 if(s.timer){
 timing.append(node(doc,'span','tally-muted',t('elapsed')),node(doc,'div','tally-time',f.elapsed));
 if(s.splits){
 const splits=node(doc,'div','tally-splits');
 for(const [n,time] of [[25,'00:51:12'],[50,'01:43:22'],[75,'02:58:04']]){
 if(f.win<n)continue;const row=node(doc,'div','tally-split');row.append(node(doc,'span','','✓ '+n+' '+s.main.name),node(doc,'span','',time));splits.append(row);}
 if(s.state==='success'||s.state==='failure'){const row=node(doc,'div','tally-split tally-final');row.append(node(doc,'span','',t('final')),node(doc,'span','',f.elapsed));splits.append(row);}
 timing.append(splits);
 }}
 if(s.timer&&s.timerPosition==='top')root.append(timing);
 const counters=node(doc,'div','tally-counters'+(s.sub?' tally-dual':''));
 function counter(a,value,goal,color,role){
 const card=node(doc,'section','tally-counter tally-panel--'+s.panel);card.dataset.counter=role;card.style.setProperty('--counter-color',color);
 const activeColor=(role==='sub'&&s.state.startsWith('failure'))||(role==='main'&&!s.state.startsWith('failure'))?stateColor:null;
 const onSub=s.state.startsWith('failure');
 const message=((role==='sub'&&onSub)||(role==='main'&&!onSub))?resolveMessage(s.messages,s.state,a.typography.message,s.message,ctx.messagePlayback.expired(s.state)):null;
 const placeMessage=position=>{if(message?.position===position)card.append(applyTextStyle(node(doc,'div','tally-message',message.text),message.style,'message',message.color));};
 if(a.nameVisible)card.append(applyTextStyle(node(doc,'h2','tally-name',a.name),a.typography.name,'name'));
 placeMessage('above');
 const amount=node(doc,'div','tally-amount');
 if(!obs&&s.panel==='compact')amount.append(disabledButton(doc,'−1'));
 if(a.number){const v=formatPreviewValue(value,goal,a);const n=node(doc,'div','tally-number');n.append(applyTextStyle(node(doc,'span','tally-current',v.current),a.typography.current,'current',activeColor));if(v.suffix)n.append(applyTextStyle(node(doc,'span','tally-goal',v.suffix),a.typography.goal,'goal'));amount.append(n);}
 if(!obs&&s.panel==='compact')amount.append(disabledButton(doc,'+1'));
 if(amount.childElementCount)card.append(amount);
 placeMessage('below');
 if(a.gauge!=='none')card.append(gauge(doc,a,gaugeFraction(value,goal,a.reverse),activeColor||color));
 if(a.percentVisible)card.append(applyTextStyle(node(doc,'span','tally-muted tally-percent',Math.round(gaugeFraction(value,goal)*100)+'%'),a.typography.percent,'percent'));
 placeMessage('afterGauge');
 if(!obs&&s.panel!=='hidden'&&s.panel!=='compact'){const controls=node(doc,'div','tally-controls');controls.append(disabledButton(doc,'−1'),disabledButton(doc,'+1'));card.append(controls);}
 if(!obs&&s.panel!=='hidden'){const extras=previewControls(doc,a,value,t);if(extras)card.append(extras);}
 return card;
 }
 const primary=counter(s.main,f.win,100,mainColor,'main');
 if(s.sub){const secondary=counter(s.secondary,f.lose,10,subColor,'sub');counters.append(...(s.side==='left'?[secondary,primary]:[primary,secondary]));}else counters.append(primary);
 for(const card of [...counters.children])if(!card.childElementCount)card.remove();
 counters.classList.toggle('tally-dual',counters.childElementCount===2);
 if(counters.childElementCount)root.append(counters);
 if(s.timer&&s.timerPosition==='bottom')root.append(timing);
 if(s.stats){const stats=node(doc,'div','tally-stats');const entries=[[t('remaining'),String(100-f.win)]];if(s.sub)entries.push([t('rate'),(f.win/(f.win+f.lose)*100).toFixed(1)+'%'],[t('matches'),String(f.win+f.lose)]);for(const [name,value] of entries){const cell=node(doc,'div','tally-stat');cell.append(node(doc,'span','tally-muted',name),node(doc,'strong','',value));stats.append(cell);}root.append(stats);}
 if(!obs&&s.panel!=='hidden'){const actions=node(doc,'div','tally-actions');for(const k of ['reset','undo','redo','locked'])actions.append(disabledButton(doc,t(k)));root.append(actions,node(doc,'small','tally-muted',t('inactive')));}
 if(!obs){const feedback=node(doc,'section','tally-feedback');const head=node(doc,'div','tally-feedback-head');head.append(node(doc,'strong','',t('ac_feedback')),node(doc,'span','tally-muted',t('ac_reviews0')));feedback.append(head,node(doc,'p','tally-muted',t('ac_emptyReviews')));root.append(feedback);}
}
export function renderToolSlot(container){
 const doc=container.ownerDocument;const style=node(doc,'style');style.textContent=css;
 const root=node(doc,'div');container.append(style,root);
 const params=new URLSearchParams(doc.defaultView.location.search);
 const ctx={doc,root,settings:createPreviewSettings(),toolSettings:createToolSettings(),obs:params.get('obs')==='true',remote:params.get('remote')==='true'};
 ctx.requestRender=()=>render(ctx);
 ctx.messagePlayback=createMessagePlayback(doc.defaultView,()=>render(ctx));
 setPreviewContext(doc,ctx);render(ctx);
 const observer=new doc.defaultView.MutationObserver(()=>render(ctx));observer.observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 return ()=>{ctx.messagePlayback.reset();observer.disconnect();if(getPreviewContext(doc)===ctx)deletePreviewContext(doc);style.remove();root.remove();};
}
export function renderDisplayPreview(body){
 const doc=body.ownerDocument,ctx=getPreviewContext(doc);if(!ctx||ctx.obs)return;
 const t=k=>label(doc.documentElement.lang,k);const s=ctx.settings;
 const section=node(doc,'div','tally-preview-settings');
 section.append(node(doc,'p','',t('preview')));
   const selectState=state=>{if(!STATES.includes(state))return;ctx.messagePlayback.reset();s.state=state;section.querySelector('[data-field=state]').value=state;if(state.startsWith('failure')){s.sub=true;section.querySelector('[data-field=sub]').checked=true;}render(ctx);const fx=eventForState(state);if(fx)playEffect(ctx.root,doc,s.animation,fx,doc.defaultView);};
 const fields=[['state',STATES],['panel',PANELS],['sub'],['side',['left','right']],['timer'],['timerPosition',['top','bottom']],['splits'],['stats'],['attempt'],['message']];
 for(const [key,options] of fields){
  const row=node(doc,'label','mui-setting-row');row.style.cssText='display:grid;gap:5px;margin:12px 0;min-width:0';row.append(node(doc,'span','',t(key)));
  const input=node(doc,options?'select':'input');input.style.cssText='max-width:100%;min-width:0';input.setAttribute('aria-label',t(key));
  if(options){input.className='mui-select';for(const v of options){const o=node(doc,'option','',t(v));o.value=v;input.append(o);}input.value=s[key];}
  else{input.type='checkbox';input.checked=s[key];}
  input.dataset.field=key;
  input.addEventListener('change',()=>{
   if(key==='state'){selectState(input.value);return;}
   s[key]=options?input.value:input.checked;
   if(key==='sub'&&!s.sub&&s.state.startsWith('failure')){selectState('normal');return;}
   if(key==='message')ctx.messagePlayback.reset();
   render(ctx);
  });
  row.append(input);section.append(row);
 }
 appendAppearanceSettings(section,doc,'main',ctx,render);
 appendAppearanceSettings(section,doc,'secondary',ctx,render);
 appendCustomButtonSettings(section,doc,'main',ctx,render);
 appendCustomButtonSettings(section,doc,'secondary',ctx,render);
 appendTypographySettings(section,doc,'main',ctx,render);
 appendTypographySettings(section,doc,'secondary',ctx,render);
 appendMessageSettings(section,doc,ctx,render,selectState);
 const restore=node(doc,'button','mui-button',t('restore'));restore.type='button';
 restore.addEventListener('click',()=>{ctx.messagePlayback.reset();ctx.settings=createPreviewSettings();render(ctx);section.remove();renderDisplayPreview(body);});
 section.append(restore);body.append(section);
}
