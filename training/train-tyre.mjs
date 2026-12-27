import sharp from 'sharp';
import fs from 'node:fs';
import {tyreFeatures,tyreInspect} from '../lib/vision.mjs';
const rows=[];
for(const [label,file] of [[0,'tyre-clean-training.jpg'],[1,'tyre-cracks-training.jpg']]){
 const path=new URL(file,import.meta.url).pathname, {width,height}=await sharp(path).metadata();
 for(let j=0;j<2;j++)for(let i=0;i<3;i++){
  const left=Math.floor(i*width/3)+3,top=Math.floor(j*height/2)+3,W=Math.floor(width/3)-6,H=Math.floor(height/2)-6;
  // Each panel is one source group; crops/brightness variants never constitute independent images.
  for(let k=0;k<5;k++){
   const crop=k===1?12:k===2?25:0,bright=k===3?.85:k===4?1.12:1;
   let {data,info}=await sharp(path).extract({left:left+crop,top:top+crop,width:W-2*crop,height:H-2*crop}).resize({width:480,height:480,fit:'inside'}).modulate({brightness:bright}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   let f=tyreFeatures(data,info.width,info.height);if(f.tiles.length>=4)rows.push({label,group:label+'-'+j+'-'+i,x:f.features});
  }
 }
}
const avg=a=>a.reduce((s,x)=>s+x,0)/a.length;
function fit(rows){
 const dim=rows[0].x.length,mean=Array.from({length:dim},(_,i)=>avg(rows.map(r=>r.x[i]))),scale=mean.map((m,i)=>Math.max(.0005,Math.sqrt(avg(rows.map(r=>(r.x[i]-m)**2))))),X=rows.map(r=>r.x.map((x,i)=>(x-mean[i])/scale[i]));
 let coeff=Array(dim).fill(0),bias=0;
 // Balanced logistic regression optimized by full-batch gradient descent, L2 penalty.
 for(let step=0;step<1500;step++){
  let grad=Array(dim).fill(0),db=0;
  for(let i=0;i<X.length;i++){let z=bias+X[i].reduce((s,x,j)=>s+x*coeff[j],0),delta=1/(1+Math.exp(-z))-rows[i].label;db+=delta;for(let j=0;j<dim;j++)grad[j]+=delta*X[i][j]}
  bias-=.06*db/X.length;coeff=coeff.map((v,j)=>v-.06*(grad[j]/X.length+.09*v));
 }
 return {mean,scale,coeff,bias,prototypes:X,distanceLimit:2.6,positiveThreshold:.67,negativeThreshold:.33};
}
function score(model,row){let z=model.bias+row.x.reduce((s,v,i)=>s+(v-model.mean[i])/model.scale[i]*model.coeff[i],0);return 1/(1+Math.exp(-z))}
const groups=[...new Set(rows.map(r=>r.group))];
const cv=groups.map(g=>{let fitModel=fit(rows.filter(r=>r.group!==g));let test=rows.find(r=>r.group===g);let p=score(fitModel,test);return {group:g,label:test.label,score:+p.toFixed(4),predicted:p>=.5?1:0}});
const model=fit(rows);
fs.writeFileSync(new URL('../lib/vision-model.json',import.meta.url),JSON.stringify({...model,version:'tyre-texture-v1',sourcePanels:groups.length,trainingVariants:rows.length},null,2)+'\n');
fs.writeFileSync(new URL('./tyre-training-report.json',import.meta.url),JSON.stringify({method:'L2 logistic regression on dark-ridge texture summaries',source:'2 synthetic generated contact sheets; 6 panels each',sourcePanels:groups.length,trainingVariants:rows.length,protocol:'Leave-one-panel-out; each panel and all its variants excluded together. Panels from each sheet are related; not a statistically independent or real-world benchmark.',crossValidation:cv,correct:cv.filter(x=>x.label===x.predicted).length,total:cv.length,limitations:'Synthetic and narrow domain; no road-vehicle accuracy, bulge, internal damage, tread or pressure claims.'},null,2)+'\n');
console.log('Training variants',rows.length,'panels',groups.length,'group CV',cv.filter(x=>x.label===x.predicted).length+'/'+cv.length);console.table(cv)
