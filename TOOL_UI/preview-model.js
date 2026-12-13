import { createAppearance } from './appearance.js';
import { createMessages } from './messages.js';
import { createAnimations } from './animations.js';
// Phase 1 visual fixtures only. No counter, storage or timer engine.
export const STATES = ['normal','checkpointNear','checkpoint','goalNear','success','failureNear','failure'];
export const GAUGES = Object.freeze(['standard','segments','circle','gradient','none']);
export const PANELS = ['standard','compact','touch','hidden'];
export const DEFAULT_PREVIEW = Object.freeze({state:'normal',panel:'standard',sub:false,side:'right',timer:false,splits:false,stats:false,attempt:false,timerPosition:'bottom',message:true});
export const FIXTURES = Object.freeze({
 normal: {win:67,lose:3,elapsed:'02:34:18',message:'',color:null},
 checkpointNear:{win:49,lose:3,elapsed:'01:42:18',message:'ALMOST THERE!',color:'#60A5FA'},
 checkpoint:{win:50,lose:3,elapsed:'01:43:22',message:'✦ CHECKPOINT REACHED! ✦',color:'#60A5FA'},
 goalNear:{win:99,lose:3,elapsed:'03:42:18',message:'ONE MORE!',color:'#FB923C'},
 success:{win:100,lose:3,elapsed:'03:43:18',message:'✦ GOAL COMPLETE! ✦',color:'#22C55E'},
 failureNear:{win:87,lose:9,elapsed:'03:41:18',message:'LAST CHANCE!',color:'#EF4444'},
 failure:{win:87,lose:10,elapsed:'03:42:18',message:'✦ CHALLENGE FAILED! ✦',color:'#EF4444'}
});
export function previewFixture(state) { return Object.hasOwn(FIXTURES,state)?FIXTURES[state]:FIXTURES.normal; }
export function gaugeFraction(value,goal,reverse=false) {
 const ratio=Number.isFinite(value)&&Number.isFinite(goal)&&goal>0?Math.max(0,Math.min(1,value/goal)):0;
 return reverse?1-ratio:ratio;
}

export function createPreviewSettings(){return {...DEFAULT_PREVIEW,main:createAppearance('main'),secondary:createAppearance('sub'),messages:createMessages(FIXTURES),animation:createAnimations()};}
