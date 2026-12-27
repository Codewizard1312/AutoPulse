import sharp from 'sharp';import fs from 'node:fs';import {damageFeatures} from '../lib/vision.mjs';
const classes=['clean','cracks','bulge','cut'],rows=[];
for(let label of classes){let path=new URL('tyre-'+label+'-training.jpg',import.meta.url).pathname,{width,height}=await sharp(path).metadata();
 for(let j=0;j<2;j++)for(let i=0;i<3;i++)for(let k=0;k<3;k++){
  let crop=k===1?15:0,b=k===2?.88:1,left=Math.floor(i*width/3)+4+crop,top=Math.floor(j*height/2)+4+crop;
  let {data,info}=await sharp(path).extract({left,top,width:Math.floor(width/3)-8-2*crop,height:Math.floor(height/2)-8-2*crop}).resize({width:480,height:480,fit:'inside'}).modulate({brightness:b}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  let f=damageFeatures(data,info.width,info.height);if(f.tiles.length>=4)rows.push({label,holdout:j===1&&i===2,x:f.features})
 }
}
const train=rows.filter(r=>!r.holdout),test=rows.filter(r=>r.holdout),avg=a=>a.reduce((s,x)=>s+x,0)/a.length,d=train[0].x.length,mean=Array.from({length:d},(_,i)=>avg(train.map(r=>r.x[i]))),scale=mean.map((m,i)=>Math.max(.001,Math.sqrt(avg(train.map(r=>(r.x[i]-m)**2))))),X=train.map(r=>r.x.map((v,i)=>(v-mean[i])/scale[i]));
const models=classes.map(label=>{let coef=Array(d).fill(0),bias=0;for(let k=0;k<900;k++){let grad=Array(d).fill(0),db=0;for(let j=0;j<X.length;j++){let z=bias+X[j].reduce((s,v,i)=>s+v*coef[i],0),err=(1/(1+Math.exp(-z))-(train[j].label===label?1:0));db+=err;for(let i=0;i<d;i++)grad[i]+=err*X[j][i]}bias-=.05*db/X.length;coef=coef.map((v,i)=>v-.05*(grad[i]/X.length+.12*v))}return {coef,bias}});
let validate=test.filter((_,i)=>i%3===0).map(r=>{let rank=models.map((m,i)=>({class:classes[i],score:1/(1+Math.exp(-(m.bias+r.x.reduce((s,v,j)=>s+(v-mean[j])/scale[j]*m.coef[j],0))))})).sort((a,b)=>b.score-a.score);return {expected:r.label,predicted:rank[0].class,score:rank[0].score}});
fs.writeFileSync(new URL('../lib/tyre-multiclass.json',import.meta.url),JSON.stringify({mean,scale,models,classes,prototypes:X,distanceLimit:2.8,trainingVariants:train.length,validation:validate,scope:'Artificial appearance classes, no real-world validation'},null,2)+'\n');console.table(validate)
