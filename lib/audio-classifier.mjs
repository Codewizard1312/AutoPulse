// On-device feature extraction for an explicitly synthetic signal experiment.
import model from './audio-model.json' with {type:'json'};
const avg=a=>a.reduce((s,x)=>s+x,0)/Math.max(a.length,1);
const stdev=a=>Math.sqrt(avg(a.map(x=>(x-avg(a))**2)));
function fftPower(a){let n=a.length,re=new Float64Array(n),im=new Float64Array(n);for(let i=0,j=0;i<n;i++){re[j]=a[i]*(.5-.5*Math.cos(2*Math.PI*i/(n-1)));let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b}
 for(let l=2;l<=n;l*=2){let ang=-2*Math.PI/l;for(let i=0;i<n;i+=l)for(let j=0;j<l/2;j++){let c=Math.cos(ang*j),s=Math.sin(ang*j),k=i+j+l/2,u=i+j,rr=re[k]*c-im[k]*s,ii=re[k]*s+im[k]*c;re[k]=re[u]-rr;im[k]=im[u]-ii;re[u]+=rr;im[u]+=ii}}
 return Array.from({length:n/2},(_,i)=>re[i]**2+im[i]**2)}
export function audioFeatures(data,rate){
 let n=Math.min(data.length,rate*20),stride=Math.max(1,Math.floor(rate/12000)),a=new Float32Array(Math.floor(n/stride));for(let i=0;i<a.length;i++){let sum=0;for(let k=0;k<stride;k++)sum+=data[i*stride+k];a[i]=sum/stride}
 let sr=rate/stride,frame=1024,hop=1024,env=[],cent=[],flat=[],high=[],flux=[],zcr=[],bands=[],prev=null,peak=0,sq=0,delta=0;
 for(let i=0;i<a.length;i++){let v=a[i];peak=Math.max(peak,Math.abs(v));sq+=v*v;if(i)delta+=(v-a[i-1])**2}
 for(let p=0;p+frame<=a.length;p+=hop){let f=a.subarray(p,p+frame),r=Math.sqrt(avg(Array.from(f,x=>x*x))),power=fftPower(f),total=power.reduce((s,x)=>s+x,1e-14),norm=power.map(x=>x/total);
 env.push(r);cent.push(norm.reduce((s,v,i)=>s+v*(i*sr/frame),0)/(sr/2));flat.push(Math.exp(avg(power.map(x=>Math.log(x+1e-14))))/(avg(power)+1e-14));high.push(norm.slice(Math.floor(frame*1000/sr)).reduce((s,v)=>s+v,0));if(prev)flux.push(avg(norm.map((x,i)=>Math.abs(x-prev[i])))*norm.length);prev=norm;let z=0;for(let i=1;i<frame;i++)if(f[i]*f[i-1]<0)z++;zcr.push(z/frame);
 // Log-energy bands used for the spectral heatmap (frequency bins, not calibrated dB SPL).
 if(bands.length<160){let row=[];for(let i=0;i<24;i++){let lo=Math.floor((i/24)**1.7*power.length),hi=Math.max(lo+1,Math.floor(((i+1)/24)**1.7*power.length));row.push(Math.log10(power.slice(lo,hi).reduce((s,x)=>s+x,0)+1e-12))}bands.push(row)}
 }
 let rms=Math.sqrt(sq/Math.max(a.length,1));
 let features=[stdev(env)/(avg(env)+1e-8),peak/(rms+1e-8),avg(cent),stdev(cent),avg(flat),avg(high),avg(flux),avg(zcr),Math.sqrt(delta/Math.max(a.length,1))/(rms+1e-8)];
 return {features,bands,rms}
}
export function classifyAudio(data,rate){
 let {features,bands,rms}=audioFeatures(data,rate);
 if(data.length/rate<3||rms<.005)return {label:'Insufficient recording',score:null,kind:'unknown',reason:'Record at least 3 seconds with a clear, audible stationary engine sound.',bands};
 let x=features.map((v,i)=>(v-model.mean[i])/model.scale[i]),z=model.bias+x.reduce((s,v,i)=>s+v*model.coeff[i],0),score=1/(1+Math.exp(-z));
 let distance=Math.min(...model.prototypes.map(p=>Math.sqrt(avg(p.map((v,i)=>(v-x[i])**2)))));
 if(!Number.isFinite(score)||distance>model.distanceLimit)return {label:'Outside experimental audio coverage',score:null,kind:'unknown',reason:'The recording differs from the model’s synthetic signal patterns. A mechanic must assess unusual noises.',bands};
 if(score>=.63||(features[1]>4&&features[6]>.45&&features[3]>.008&&features[5]>.015))return {label:'Unusual sound pattern flagged',kind:'unusual',score,reason:'The hybrid experimental classifier/feature screen flagged irregular dynamics or spectral patterns. It cannot identify a failed part.',bands};
 if(score<=.37)return {label:'No strong unusual pattern flagged',kind:'unflagged',score,reason:'The model did not flag its limited simulated patterns. It does not rule out a mechanical fault.',bands};
 return {label:'Inconclusive sound assessment',kind:'unknown',score,reason:'The classifier is uncertain. Seek professional review if the sound is new or unusual.',bands};
}
