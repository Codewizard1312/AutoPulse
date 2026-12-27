import models from './tabular-models.json' with {type:'json'};
const clip=(v,a,b)=>Math.min(b,Math.max(a,v));
function linear(model,x){if(x.some(v=>!Number.isFinite(v)))return null;return model.bias+x.reduce((s,v,i)=>s+model.coef[i]*(v-model.mean[i])/model.scale[i],0)}
export function maintenanceModel({age,odometer,overdueRatio,noServiceHistory,roughUse,batteryAge}){
 let x=[age,odometer/1000,overdueRatio,Number(noServiceHistory),Number(roughUse),batteryAge];if(x.some(v=>!Number.isFinite(v)||v<0)||age>18||odometer>180000||overdueRatio>2||batteryAge>7)return null;
 let z=linear(models.risk,x);if(z===null)return null;let score=1/(1+Math.exp(-z));
 let factors=x.map((v,i)=>({feature:models.risk.features[i],impact:(v-models.risk.mean[i])/models.risk.scale[i]*models.risk.coef[i]})).sort((a,b)=>Math.abs(b.impact)-Math.abs(a.impact));
 return {score,priority:score>.65?'High scenario risk':score>.35?'Moderate scenario risk':'Lower scenario risk',factors,metrics:models.risk.metrics}
}
export function serviceModel({age,odometer,vehicleClass,serviceCategory,workshop}){
 if(age<0||age>18||odometer<0||odometer>180000||![0,1,2].includes(vehicleClass)||![0,1,2,3].includes(serviceCategory)||![0,1].includes(workshop))return null;
 let y=linear(models.cost,[age,odometer/1000,vehicleClass,serviceCategory,workshop,vehicleClass**2,serviceCategory**2]);if(y===null)return null;
 const e=models.cost.metrics.abs_error_p90;return {value:Math.round(Math.max(0,y)),low:Math.max(0,Math.round(y-e)),high:Math.round(Math.max(0,y+e)),metrics:models.cost.metrics}
}
export function resaleModel({age,odometer,condition,owners,accident,original}){
 if(age<0||age>18||odometer<0||odometer>180000||condition<.35||condition>1||owners<1||owners>4||![0,1].includes(accident)||original<50000||original>2500000)return null;
 const x=[age,odometer/1000,condition,owners,accident,age**2],p=linear(models.valuation,x);if(p===null||!Number.isFinite(original))return null;let e=models.valuation.metrics.abs_error_p90;
 return {value:Math.round(original*clip(p,.03,1)),low:Math.round(original*clip(p-e,.03,1)),high:Math.round(original*clip(p+e,.03,1)),metrics:models.valuation.metrics}
}
const med=a=>{let b=[...a].sort((x,y)=>x-y);return b[Math.floor(b.length/2)]};
const supported={rpm:{label:'RPM',floor:100},speed_kmh:{label:'Speed',floor:4},coolant_temp_c:{label:'Coolant temperature',floor:2},engine_load_pct:{label:'Engine load',floor:4},throttle_pct:{label:'Throttle',floor:4},short_fuel_trim_pct:{label:'Short fuel trim',floor:2},battery_voltage_v:{label:'Battery voltage',floor:.2}};
export function analyzeObd(rows){
 if(!Array.isArray(rows)||!rows.length)return {sensors:[],codes:[],readings:0};
 let sensors=[];for(const [key,meta] of Object.entries(supported)){let vals=rows.map(r=>r[key]===''||r[key]==null?NaN:+r[key]);if(vals.length<10||vals.some(v=>!Number.isFinite(v)))continue;
 // Global robust anomaly detector: median absolute deviation, with a feature-specific minimum scale for low-variance readings.
 let center=med(vals),mad=med(vals.map(v=>Math.abs(v-center))),scale=Math.max(meta.floor,1.4826*mad);
 let points=vals.map((value,i)=>({i,value,z:Math.abs(value-center)/scale})).filter(x=>x.z>=3.5);
 // Separate change detector using early/later medians; operating conditions can produce normal changes.
 let k=Math.max(3,Math.floor(vals.length*.2)),first=med(vals.slice(0,k)),last=med(vals.slice(-k)),drift=last-first;
 let driftFlag=['coolant_temp_c','short_fuel_trim_pct','battery_voltage_v'].includes(key)&&Math.abs(drift)>Math.max(meta.floor*3.7,scale*1.25);
 let flag=points.length>=2||driftFlag;
 sensors.push({key,label:meta.label,center,scale,count:points.length,points,drift,driftFlag,flag,min:Math.min(...vals),max:Math.max(...vals)});
 }
 let codes=[...new Set(rows.map(r=>String(r.dtc??'').trim()).filter(x=>/^([PCBU][0-9A-F]{4})$/i.test(x)))];
 return {readings:rows.length,sensors,codes};
}
export function parseInvoiceText(text){
 const lines=String(text).split(/\r?\n/).map(x=>x.trim()).filter(Boolean),compact=lines.join('\n');
 function pick(regex){return compact.match(regex)?.[1]?.trim()??''}
 function amount(re){for(let l of lines.filter(x=>re.test(x))){let nums=l.replace(/\d+(?:\.\d+)?\s*%/g,'').match(/(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?/g);if(nums?.length)return nums.at(-1).replace(/,/g,'')}return ''}
 const number=pick(/(?:invoice\s*(?:number|no\.?|#)\s*[:#-]?\s*)([A-Z0-9][A-Z0-9/-]+)/i);
 const rawDate=pick(/invoice\s*date\s*[:\-]?\s*([^\n]+)/i)||pick(/\bdate\s*[:\-]?\s*([^\n]+)/i);
 let date='';if(rawDate){const d=new Date(rawDate);if(!Number.isNaN(+d))date=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');else{const m=rawDate.match(/(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);if(m)date=m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0')}}
 let header=lines.slice(0,Math.max(0,lines.findIndex(x=>/invoice\s*(?:number|no|#)/i.test(x)))||Math.min(6,lines.length));
 let workshop=pick(/(?:^|\n)workshop(?: name)?\s*:\s*([^\n]+)/i)||header.find(x=>/workshop|automotive|garage|service cent(?:re|er)|motors/i.test(x)&&!/quotation|tax record|not a valid|payment|this document/i.test(x))||'';
 return {workshop,number,date,parts:amount(/parts\s*(sub\s*total|total|cost)/i),labor:amount(/labou?r\s*(sub\s*total|total|charges?)/i),tax:amount(/(?:illustrative\s+tax|\bgst\b|\btax\b)/i),total:amount(/^\s*(?:grand\s+total|total\s*(?:\(INR\)|amount|payable)|amount\s+due)\b/i)||amount(/^\s*total\s*\(/i)||amount(/^\s*[^\d]{0,8}\bAL\s*\(INR\)/i)};
}
