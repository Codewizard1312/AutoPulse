// AutoPulse local computer vision. Pixel inputs are RGBA, not filenames.
// Model limited to demo photo domains; it is not a vehicle safety assessment.
import model from './vision-model.json' with {type:'json'};
import damageModel from './tyre-multiclass.json' with {type:'json'};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0;
const quantile=(a,p)=>{if(!a.length)return 0;let s=[...a].sort((a,b)=>a-b);return s[Math.floor((s.length-1)*p)]};
export function imageQuality(data,w,h){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<24||h<24||data.length!==w*h*4)return {ok:false,reason:'Image is too small or invalid.',brightness:0,contrast:0,detail:0};
 let n=w*h,g=new Float32Array(n),sum=0,sq=0,detail=0;
 for(let i=0;i<n;i++){let p=i*4,v=.299*data[p]+.587*data[p+1]+.114*data[p+2];g[i]=v;sum+=v;sq+=v*v}
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let i=y*w+x;detail+=Math.abs(4*g[i]-g[i-1]-g[i+1]-g[i-w]-g[i+w])}
 let brightness=sum/n,contrast=Math.sqrt(Math.max(0,sq/n-brightness**2)),sharp=detail/((w-2)*(h-2));
 let reason=contrast<7?'Image has too little contrast. Retake in even light.':sharp<1.4?'Photo appears too smooth or blurred. Move closer and focus.':brightness<7?'Photo is too dark. Retake safely in better light.':'';
 return {ok:!reason,reason,brightness,contrast,detail:sharp};
}
function gray(data){const n=data.length/4,g=new Float32Array(n),chroma=new Float32Array(n);for(let i=0;i<n;i++){let j=i*4,r=data[j],a=data[j+1],b=data[j+2];g[i]=.299*r+.587*a+.114*b;chroma[i]=Math.max(r,a,b)-Math.min(r,a,b)}return {g,chroma}}
// Local dark-ridge and directional texture descriptors. The same function is used for training and inference.
export function tyreFeatures(data,w,h){
 const {g,chroma}=gray(data),tiles=[],step=Math.max(20,Math.floor(Math.min(w,h)/6));
 let rubber=0,tot=0;
 for(let y=4;y<h-4;y++)for(let x=4;x<w-4;x++){let i=y*w+x;if(g[i]>18&&g[i]<154&&chroma[i]<36)rubber++;tot++}
 for(let y0=3;y0<h-step-3;y0+=Math.max(10,Math.floor(step*.72)))for(let x0=3;x0<w-step-3;x0+=Math.max(10,Math.floor(step*.72))){
 let count=0,full=0,texture=0,weak=0,strong=0,deep=0,eg=0,edge=0,diag=0,rough=0,balance=[0,0,0,0],vsum=0,v2=0;
 for(let y=y0;y<y0+step;y++)for(let x=x0;x<x0+step;x++){
  full++;let i=y*w+x,v=g[i];if(v<15||v>160||chroma[i]>38)continue;
  count++;vsum+=v;v2+=v*v;
  let neighbors=[(g[i-2]+g[i+2])/2,(g[i-2*w]+g[i+2*w])/2,(g[i-2*w-2]+g[i+2*w+2])/2,(g[i-2*w+2]+g[i+2*w-2])/2];
  let ridges=neighbors.map(n=>Math.max(0,n-v)),max=Math.max(...ridges),min=Math.min(...ridges),d=ridges.indexOf(max);
  let gx=Math.abs(g[i+1]-g[i-1]),gy=Math.abs(g[i+w]-g[i-w]);
  texture+=max;rough+=Math.abs(4*v-g[i-1]-g[i+1]-g[i-w]-g[i+w]);
  if(max>=4&&max<17&&max-min>=2.5){weak++;balance[d]++;if(d>=2)diag++}
  if(max>=17&&max<40)strong++;
  if(max>=40)deep++;
  if(gx+gy>15)eg++;
  edge+=gx+gy;
 }
 if(count/full<.60||count<100)continue;
 let entropy=0;for(let v of balance){let p=v/Math.max(1,weak);if(p)entropy-=p*Math.log(p)}
 tiles.push({x:x0/w,y:y0/h,w:step/w,h:step/h,f:[texture/count,weak/count,strong/count,deep/count,eg/count,edge/count,diag/Math.max(1,weak),entropy/Math.log(4),rough/count,Math.sqrt(Math.max(0,v2/count-(vsum/count)**2)),vsum/count]});
 }
 const features=[];
 for(let i=0;i<11;i++){let val=tiles.map(t=>t.f[i]);features.push(quantile(val,.25),quantile(val,.5),quantile(val,.85))}
 return {features,tiles,rubber:rubber/Math.max(tot,1)};
}
export function damageFeatures(data,w,h){
 const f=tyreFeatures(data,w,h),{g,chroma}=gray(data),patches=[];
 const step=Math.max(16,Math.floor(Math.min(w,h)/8));
 for(let y=2;y+step<h-2;y+=step)for(let x=2;x+step<w-2;x+=step){
  let sum=0,sq=0,black=0,rubber=0,n=0,rough=0,edge=0;
  for(let yy=y;yy<y+step;yy++)for(let xx=x;xx<x+step;xx++){
   let i=yy*w+xx,v=g[i];sum+=v;sq+=v*v;n++;if(v<25)black++;if(v>=25&&v<150&&chroma[i]<32)rubber++;
   rough+=Math.abs(4*v-g[i-1]-g[i+1]-g[i-w]-g[i+w]);edge+=Math.abs(g[i+1]-g[i-1])+Math.abs(g[i+w]-g[i-w]);
  }
  if(rubber/n>.45)patches.push([sum/n,Math.sqrt(Math.max(0,sq/n-(sum/n)**2)),black/n,rough/n,edge/n,rubber/n])
 }
 let ext=[];for(let i=0;i<6;i++){let v=patches.map(p=>p[i]);ext.push(quantile(v,.15),quantile(v,.5),quantile(v,.9),quantile(v,.98))}
 return {...f,features:[...f.features,...ext,f.rubber,patches.length/Math.max(1,Math.floor(w/step)*Math.floor(h/step))]};
}
function multiclass(data,w,h){
 if(!damageModel.models.length)return null;let f=damageFeatures(data,w,h),x=f.features.map((v,i)=>(v-damageModel.mean[i])/damageModel.scale[i]);
 let out=damageModel.models.map((m,i)=>({kind:damageModel.classes[i],score:1/(1+Math.exp(-(m.bias+x.reduce((s,v,j)=>s+v*m.coef[j],0))))})).sort((a,b)=>b.score-a.score);
 let dist=Math.min(...damageModel.prototypes.map(p=>Math.sqrt(mean(p.map((v,i)=>(v-x[i])**2)))));
 if(dist>damageModel.distanceLimit)return null;
 if(out[0].score>=.68&&out[0].score-out[1].score>=.10)return out[0];
 let damage=out.filter(x=>['bulge','cut'].includes(x.kind)),clean=out.find(x=>x.kind==='clean');
 if(damage.length===2&&damage.every(x=>x.score>=.50)&&clean.score<.12)return {kind:'sidewall',score:Math.max(...damage.map(x=>x.score))};
 return null;
}
export function tyreInspect(data,w,h){
 const quality=imageQuality(data,w,h);if(!quality.ok)return {kind:'unknown',label:'Image needs review',reason:quality.reason,quality,regions:[]};
 const f=tyreFeatures(data,w,h);
 if(f.tiles.length<4||f.rubber<.15)return {kind:'unknown',label:'Unsupported or poorly framed image',reason:'Not enough dark, low-saturation rubber-like texture. Crop the sidewall and try again.',quality,regions:[]};
 if(!model.coeff.length)return {kind:'unknown',label:'Experimental model unavailable',reason:'Manual inspection required.',quality,regions:[]};
 const scaled=f.features.map((v,i)=>(v-model.mean[i])/model.scale[i]);
 const z=model.bias+scaled.reduce((s,v,i)=>s+v*model.coeff[i],0),score=1/(1+Math.exp(-z));
 const dist=Math.min(...model.prototypes.map(p=>Math.sqrt(mean(p.map((v,i)=>(v-scaled[i])**2)))));
 let regions=[...f.tiles].sort((a,b)=>(b.f[1]*b.f[7])-(a.f[1]*a.f[7])).slice(0,3).map(({x,y,w,h})=>({x,y,w,h}));
 const multi=multiclass(data,w,h);
 if(multi&&['bulge','cut','sidewall'].includes(multi.kind)&&score<.90)return {kind:multi.kind,label:multi.kind==='bulge'?'Possible sidewall bulge':multi.kind==='cut'?'Possible significant visible cut':'Possible sidewall damage (bulge or cut)',reason:'A limited synthetic-trained appearance classifier flagged a possible damage category. Review immediately with a tyre professional; highlighted texture tiles are not exact defect boundaries.',quality,score:multi.score,regions};
 if(!Number.isFinite(score)||dist>model.distanceLimit)return {kind:'unknown',label:'Outside demo model coverage',reason:'Texture differs from the synthetic training photos. Use manual review; no condition inferred.',quality,score:null,regions:[]};
 if(score>=model.positiveThreshold)return {kind:'cracks',label:'Possible surface cracking',reason:'Experimental texture classifier found crack-like visual patterns. These highlighted tiles are texture candidates, not confirmed defect boundaries.',quality,score,regions};
 if(score<=model.negativeThreshold)return {kind:'unflagged',label:'No strong crack-like pattern flagged',reason:'The limited model did not flag a strong cracking pattern. This does not establish that the tyre is healthy or safe.',quality,score,regions:[]};
 return {kind:'unknown',label:'Inconclusive texture assessment',reason:'The classifier cannot separate cracking from normal molded texture. Review the tyre manually.',quality,score,regions:[]};
}
const W=40,H=28;
function shapeMask(kind){
 const m=new Uint8Array(W*H);
 function line(x1,y1,x2,y2,t=1.5){for(let y=0;y<H;y++)for(let x=0;x<W;x++){let dx=x2-x1,dy=y2-y1,u=clamp(((x-x1)*dx+(y-y1)*dy)/(dx*dx+dy*dy||1),0,1);if(Math.hypot(x-x1-u*dx,y-y1-u*dy)<=t)m[y*W+x]=1}}
 function outline(p,t=1.45){for(let i=1;i<p.length;i++)line(...p[i-1],...p[i],t)}
 if(kind==='Check engine'){
  outline([[6,9],[11,9],[14,4],[23,4],[26,8],[31,8],[31,10],[36,10],[36,20],[31,20],[31,25],[15,25],[10,20],[6,20],[6,9]]);
  line(18,1,25,1,1.2);line(21,1,21,4,1.1);line(2,10,2,20,1.3);line(2,15,6,15,1.1);
 } else if(kind==='Engine oil pressure'){
  outline([[5,9],[23,9],[27,13],[36,8],[39,8],[30,21],[11,21],[5,15],[5,9]]);line(9,4,21,4);line(15,4,15,9);line(1,8,5,11);line(36,15,36,20);line(36,20,34,23);
 } else if(kind==='Battery charging'){
  outline([[2,6],[37,6],[37,25],[2,25],[2,6]]);line(9,1,13,1);line(27,1,31,1);line(11,1,11,6);line(29,1,29,6);line(8,15,16,15);line(12,11,12,19);line(24,15,32,15);
 } else if(kind==='Tyre pressure'){
  outline([[3,4],[3,12],[7,23],[10,26],[30,26],[33,23],[37,12],[37,4]]);line(20,5,20,17,1.5);line(20,22,20,23,1.7);
 }
 return m;
}
const templates=['Check engine','Engine oil pressure','Battery charging','Tyre pressure'].map(label=>({label,mask:shapeMask(label)}));
function resizedMask(src,x0,y0,x1,y1,w){let out=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let ix=clamp(Math.round(x0+x*(x1-x0)/(W-1)),x0,x1),iy=clamp(Math.round(y0+y*(y1-y0)/(H-1)),y0,y1);out[y*W+x]=src[iy*w+ix]}return out;}
function similarity(a,b){
 function one(a,b){let n=0,hit=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(a[y*W+x]){n++;let ok=false;for(let dy=-2;dy<=2&&!ok;dy++)for(let dx=-2;dx<=2;dx++){let yy=y+dy,xx=x+dx;if(yy>=0&&yy<H&&xx>=0&&xx<W&&b[yy*W+xx]){ok=true;break}}if(ok)hit++}return hit/Math.max(n,1)}
 return (one(a,b)+one(b,a))/2;
}
export function warningInspect(data,w,h){
 let quality=imageQuality(data,w,h);if(!quality.ok)return {kind:'unknown',label:'Image needs review',reason:quality.reason,quality,regions:[],detections:[]};
 const n=w*h,mask=new Uint8Array(n);
 for(let i=0;i<n;i++){let j=i*4,r=data[j],g=data[j+1],b=data[j+2];if(r>185&&r-b>72&&r>=g*.95&&g>b*.95&&Math.max(r,g)-Math.min(g,b)>45&&g<r*.98)mask[i]=g>r*.36?1:2}
 // Bridge tiny gaps between illuminated strokes; never conflate white gauge markings.
 const expanded=new Uint8Array(n);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let i=y*w+x;if(mask[i]){for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){let k=i+dy*w+dx;if(!expanded[k])expanded[k]=mask[i]}}}
 let seen=new Uint8Array(n),components=[];const stack=[];
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
 let i=y*w+x,c=expanded[i];if(!c||seen[i])continue;stack.push(i);seen[i]=1;let x0=x,x1=x,y0=y,y1=y,pixels=0,actual=0;
 while(stack.length){let k=stack.pop(),xx=k%w,yy=Math.floor(k/w);x0=Math.min(xx,x0);x1=Math.max(xx,x1);y0=Math.min(yy,y0);y1=Math.max(yy,y1);pixels++;if(mask[k]===c)actual++;
  for(let [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){let a=xx+dx,b=yy+dy,j=b*w+a;if(a>=1&&a<w-1&&b>=1&&b<h-1&&!seen[j]&&expanded[j]===c){seen[j]=1;stack.push(j)}}
 }
 let rw=x1-x0+1,rh=y1-y0+1;if(actual>=14&&rw>=7&&rh>=5&&rw/rh>.55&&rw/rh<3.8&&rw<w*.3&&rh<h*.33)components.push({x0,y0,x1,y1,c,actual});
 }
 let detections=[],candidate=[];
 for(let box of components.sort((a,b)=>b.actual-a.actual).slice(0,12)){
  let {x0,y0,x1,y1,c}=box; // trim expansion to colored intensity bounds
  let xx0=x1,yy0=y1,xx1=x0,yy1=y0;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(mask[y*w+x]===c){xx0=Math.min(xx0,x);xx1=Math.max(xx1,x);yy0=Math.min(yy0,y);yy1=Math.max(yy1,y)}
  if(xx0>=xx1||yy0>=yy1)continue;
  let src=mask.map(v=>v===c?1:0),m=resizedMask(src,xx0,yy0,xx1,yy1,w),region={x:x0/w,y:y0/h,w:(x1-x0+1)/w,h:(y1-y0+1)/h};
  let rank=templates.filter(t=>c===1?['Check engine','Tyre pressure'].includes(t.label):['Engine oil pressure','Battery charging'].includes(t.label)).map(t=>({label:t.label,score:similarity(m,t.mask)})).sort((a,b)=>b.score-a.score);
  let best=rank[0];
  candidate.push({...region,color:c===1?'amber':'red'});
  if(best.score>=.69&&best.score-(rank[1]?.score??0)>=.035)detections.push({...best,...region,color:c===1?'amber':'red'});
 }
 detections.sort((a,b)=>(b.color==='red'?1:0)-(a.color==='red'?1:0)||b.score-a.score);
 if(!detections.length)return {kind:'unknown',label:candidate.length?'Illuminated region found; symbol uncertain':'No supported symbol identified',reason:'Select the symbol manually. No detection does not mean no warning is present.',quality,regions:candidate,detections:[]};
 const primary=detections[0];return {kind:'symbol',label:primary.label,reason:'Experimental illuminated-symbol template match. Confirm against your owner’s manual and check whether the indicator stays on while operating.',quality,score:primary.score,regions:detections,detections};
}
