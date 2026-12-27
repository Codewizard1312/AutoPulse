import test from 'node:test';import assert from 'node:assert/strict';import sharp from 'sharp';
import {tyreInspect,warningInspect,imageQuality} from '../lib/vision.mjs';
import {inspectionAdvice,scenarioRange} from '../lib/inspection-advice.mjs';
import {health} from '../lib/core.mjs';
async function pixels(file){let {data,info}=await sharp(new URL('../public/inspection/'+file,import.meta.url).pathname).resize({width:480,height:480,fit:'inside'}).ensureAlpha().raw().toBuffer({resolveWithObject:true});return [data,info.width,info.height]}
test('crack-like synthetic hold-integration fixture is flagged from pixel data',async()=>{let r=tyreInspect(...await pixels('tyre-cracks.jpg'));assert.equal(r.kind,'cracks');assert.ok(r.regions.length>0)});
test('clean synthetic integration fixture has no strong cracking flag, never certified safe',async()=>{let r=tyreInspect(...await pixels('tyre-clean.jpg'));assert.equal(r.kind,'unflagged');assert.match(r.reason,/does not establish/)});
test('amber dashboard fixture matches check engine and locates indicator',async()=>{let r=warningInspect(...await pixels('dashboard-check-engine.jpg'));assert.equal(r.label,'Check engine');assert.equal(r.detections.length,1);assert.ok(r.regions[0].x>.4&&r.regions[0].x<.6)});
test('blank image is rejected by both workflows',()=>{const d=new Uint8Array(100*100*4).fill(120);assert.equal(imageQuality(d,100,100).ok,false);assert.equal(tyreInspect(d,100,100).kind,'unknown');assert.equal(warningInspect(d,100,100).kind,'unknown')});
test('critical tyre advice and non-quote cost scenario',()=>{const a=inspectionAdvice('Surface cracking',true,'Car');assert.equal(a.tone,'critical');assert.match(a.costLabel,/if confirmed/);assert.deepEqual(scenarioRange(a.cost,0),{low:3250,high:8750})});
test('check engine advice does not quote an unconfirmed repair',()=>{let a=inspectionAdvice('Check engine',false);assert.match(a.costLabel,/repair unknown/);assert.deepEqual(scenarioRange(a.cost,0),{low:400,high:1500})});
test('scenario rejects invalid ranges and computes tax',()=>{assert.equal(scenarioRange([100,20,0,200],0),null);assert.equal(scenarioRange([100,200,10,20],101),null);assert.deepEqual(scenarioRange([100,200,100,200],18),{low:236,high:472})});
test('uncertain observation does not imply healthy coverage',()=>{let v={id:'v',odometer:0};let h=health(v,[],[{vehicleId:'v',condition:'Uncertain'}],[{vehicleId:'v',symbol:'Uncertain',severity:'Unknown'}]);assert.equal(h.coverage,0);assert.equal(h.score,null)});
test('reviewed cracking triggers critical override',()=>assert.equal(health({id:'v',odometer:0},[],[{vehicleId:'v',condition:'Surface cracking'}],[]).critical,true));
test('synthetic visible cut candidate prioritizes professional review',async()=>{let r=tyreInspect(...await pixels('tyre-cut.jpg'));assert.equal(r.kind,'cut');assert.match(r.label,/cut/)});
test('ambiguous synthetic bulge sample flags sidewall damage instead of asserting subtype',async()=>{let r=tyreInspect(...await pixels('tyre-bulge.jpg'));assert.ok(['bulge','sidewall'].includes(r.kind));assert.match(r.label,/bulge/i)});
