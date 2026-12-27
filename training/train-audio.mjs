// Numerical simulated engine-like harmonic signals, not actual recordings.
// Distinct seeds form independent simulated training examples.
import fs from 'node:fs';import {audioFeatures} from '../lib/audio-classifier.mjs';
let seed=814;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
const rows=[];const sr=8000;
for(let i=0;i<160;i++){
 const y=i%2,f=25+random()*55,phase=random()*6.28,amp=.03+random()*.08,noise=.004+random()*.012;
 let a=new Float32Array(sr*4),impulse=0;for(let j=0;j<a.length;j++){let t=j/sr,base=2*Math.PI*f*t+phase+(y?.5*Math.sin(2*Math.PI*(1.4+f/45)*t):.03*Math.sin(2*Math.PI*t));if(y&&random()<.0018)impulse=.25+random()*.35;impulse*=.94;let envelope=1+(y?.25: .02)*Math.sin(2*Math.PI*2.8*t);a[j]=amp*envelope*(Math.sin(base)+.45*Math.sin(2*base)+.18*Math.sin(3*base))+(random()-.5)*noise+impulse*(random()>.5?1:-1)}
 rows.push({x:audioFeatures(a,sr).features,y});
}
const avg=a=>a.reduce((s,x)=>s+x,0)/a.length;let train=rows.slice(0,120),test=rows.slice(120),d=train[0].x.length,mean=Array.from({length:d},(_,i)=>avg(train.map(r=>r.x[i]))),scale=mean.map((m,i)=>Math.max(.0001,Math.sqrt(avg(train.map(r=>(r.x[i]-m)**2))))),X=train.map(r=>r.x.map((v,i)=>(v-mean[i])/scale[i]));let coeff=Array(d).fill(0),bias=0;
for(let k=0;k<800;k++){let grad=Array(d).fill(0),db=0;for(let j=0;j<X.length;j++){let z=bias+X[j].reduce((s,v,i)=>s+v*coeff[i],0),e=1/(1+Math.exp(-z))-train[j].y;db+=e;for(let i=0;i<d;i++)grad[i]+=e*X[j][i]}bias-=.06*db/X.length;coeff=coeff.map((v,i)=>v-.06*(grad[i]/X.length+.07*v))}
let correct=test.filter(r=>(bias+r.x.reduce((s,v,i)=>s+(v-mean[i])/scale[i]*coeff[i],0)>0?1:0)===r.y).length;
fs.writeFileSync(new URL('../lib/audio-model.json',import.meta.url),JSON.stringify({mean,scale,coeff,bias,prototypes:X,distanceLimit:5,training:train.length,syntheticTest:test.length,correct,scope:'Simulated harmonic & impulse patterns only, not validated road vehicle recordings'},null,2)+'\n');console.log('Synthetic signal model',correct+'/'+test.length)
