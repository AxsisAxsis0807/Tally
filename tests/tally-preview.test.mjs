import test from 'node:test';import assert from 'node:assert/strict';
import {DEFAULT_PREVIEW,STATES,GAUGES,PANELS,previewFixture,gaugeFraction} from '../TOOL_UI/preview-model.js';
import {label} from '../TOOL_UI/preview-i18n.js';
test('simple preview, optional modules off',()=>{assert.equal(DEFAULT_PREVIEW.sub,false);assert.equal(DEFAULT_PREVIEW.timer,false);assert.equal(DEFAULT_PREVIEW.gauge,'standard');assert.equal(DEFAULT_PREVIEW.panel,'standard');});
test('all seven visual fixtures and five gauges/four panels exist',()=>{assert.equal(STATES.length,7);assert.equal(GAUGES.length,5);assert.equal(PANELS.length,4);assert.equal(previewFixture('success').win,100);assert.equal(previewFixture('failure').lose,10);assert.equal(previewFixture('goalNear').message,'ONE MORE!');});
test('gauge fractions are bounded and reversible',()=>{assert.equal(gaugeFraction(200,100),1);assert.equal(gaugeFraction(-5,100),0);assert.equal(gaugeFraction(25,100,true),.75);assert.equal(gaugeFraction(1,0),0);});
test('all preview controls localized',()=>{for(const lang of ['ja','en','ko','zh','es'])for(const key of ['preview','appearance','timerPosition','failureNear','restore','inactive'])assert.notEqual(label(lang,key),key);});
