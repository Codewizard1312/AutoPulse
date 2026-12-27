export const money = n => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(Number(n)||0);
export const km = n => new Intl.NumberFormat('en-IN').format(Number(n)||0)+' km';
export function fuelIntervals(logs) {
  const rows=[...logs].sort((a,b)=>a.odometer-b.odometer);
  const intervals=[];let anchor=null,litres=0,cost=0;
  for(const row of rows){if(!Number.isFinite(row.odometer)||row.litres<=0)continue;
    if(anchor){litres+=row.litres;cost+=row.cost||0;}
    if(row.full){if(anchor&&row.odometer>anchor.odometer&&litres>0)intervals.push({date:row.date,distance:row.odometer-anchor.odometer,litres,cost,mileage:(row.odometer-anchor.odometer)/litres,costPerKm:cost/(row.odometer-anchor.odometer)});anchor=row;litres=0;cost=0;}
  }
  return intervals;
}
export function serviceStatus(vehicle,services,now=new Date()){
  const past=[...services].filter(s=>s.vehicleId===vehicle.id).sort((a,b)=>b.date.localeCompare(a.date))[0];
  const interval=Number(vehicle.intervalKm)||10000,months=Number(vehicle.intervalMonths)||12;
  if(!past)return {status:'Unknown',score:null,dueKm:null,dueDate:null,detail:'Log a service and your manual-specified interval to calculate schedule compliance.'};
  const due=new Date(past.date+'T00:00:00');due.setMonth(due.getMonth()+months);
  const remain=past.odometer+interval-vehicle.odometer,days=Math.ceil((due-now)/86400000);
  const overdue=remain<0||days<0,soon=remain<=1000||days<=30;
  return {status:overdue?'Overdue':soon?'Due soon':'On schedule',score:overdue?35:soon?72:100,dueKm:Math.max(0,remain),dueDate:due.toISOString().slice(0,10),detail:overdue?'Schedule inspection/service promptly.':soon?'Plan your next service.':'Within your recorded service interval.'};
}
export function health(vehicle,services,tyres,warnings){
  const s=serviceStatus(vehicle,services);
  const tyreByPosition=new Map(); for(const row of tyres.filter(r=>r.vehicleId===vehicle.id))tyreByPosition.set(row.position??'unknown',row); const t=[...tyreByPosition.values()].sort((a,b)=>({ 'Bulge':0,'Significant cut':0,'Exposed cords':0,'Surface cracking':0,'Possible sidewall damage':0,'Uneven wear':1,'Foreign object':1,'Uncertain':1,'Minor wear':2,'No visible damage':3 }[a.condition]??1)-({ 'Bulge':0,'Significant cut':0,'Exposed cords':0,'Surface cracking':0,'Possible sidewall damage':0,'Uneven wear':1,'Foreign object':1,'Uncertain':1,'Minor wear':2,'No visible damage':3 }[b.condition]??1))[0];
  const vehicleWarnings=warnings.filter(r=>r.vehicleId===vehicle.id); const recent=vehicleWarnings.at(-1); const w=recent?.symbol==='None reported'?recent:vehicleWarnings.findLast(r=>r.severity==='Critical')??recent;
  const components=[{name:'Service schedule',weight:45,value:s.score},{name:'Tyre inspection',weight:30,value:t&&t.condition!=='Uncertain'?(t.condition==='No visible damage'?100:t.condition==='Minor wear'?65:20):null},{name:'Warning lights',weight:25,value:w&&w.symbol!=='Uncertain'?(w.symbol==='None reported'?100:w.severity==='Critical'?0:55):null}];
  let observed=components.filter(c=>c.value!==null),coverage=observed.reduce((n,c)=>n+c.weight,0);
  let critical=w?.severity==='Critical'||['Bulge','Significant cut','Exposed cords','Surface cracking','Possible sidewall damage'].includes(t?.condition);
  return {components,coverage,critical,score:coverage?Math.round(observed.reduce((n,c)=>n+c.weight*c.value,0)/coverage):null};
}
export function costEstimate(parts,labor,tax){if([parts,labor,tax].some(x=>!Number.isFinite(x)||x<0)||tax>100)throw Error('Enter valid non-negative costs and tax 0–100%.');const subtotal=parts+labor;return {subtotal,taxAmount:subtotal*tax/100,total:subtotal*(1+tax/100)};}
export function valuation(original,age,annual,condition){if(original<=0||age<0||annual<0||annual>100||condition<=0||condition>1)throw Error('Invalid assumptions');return Math.round(original*Math.pow(1-annual/100,age)*condition);}
export function parseCsv(text) {const lines=text.trim().split(/\r?\n/); if(lines.length<2)throw Error('Include a header and at least one data row.'); const headers=lines.shift().split(',').map(x=>x.trim()); return lines.filter(Boolean).map(l=>{const fields=l.split(',');if(fields.length!==headers.length)throw Error('Malformed CSV row');return Object.fromEntries(headers.map((h,i)=>[h,fields[i].trim()]));});}
export const warningReference=[
{symbol:'None reported',severity:'Information',meaning:'No warning light was manually reported.',action:'Continue routine checks; this is not a vehicle inspection.'},
{symbol:'Engine oil pressure',severity:'Critical',meaning:'May indicate insufficient oil pressure.',action:'Stop safely, switch off the engine and consult a mechanic or roadside assistance.'},
{symbol:'Coolant temperature',severity:'Critical',meaning:'May indicate overheating.',action:'Stop safely and switch off. Do not open a hot coolant cap. Seek assistance.'},
{symbol:'Brake system',severity:'Critical',meaning:'May indicate parking brake or brake-system issue.',action:'If the indicator stays on after releasing the parking brake, stop safely and seek assistance.'},
{symbol:'Check engine',severity:'Attention',meaning:'Engine/emissions system reports a fault.',action:'Consult the owner’s manual and arrange diagnosis. If flashing or accompanied by poor running, stop safely and seek help.'},
{symbol:'Battery charging',severity:'Attention',meaning:'Charging system may have a fault.',action:'Consult manual and arrange diagnosis promptly; safely stop if other critical symptoms appear.'},
{symbol:'ABS',severity:'Attention',meaning:'Anti-lock brake system may be unavailable.',action:'Arrange professional diagnosis and drive cautiously only if the manual permits.'},
{symbol:'Airbag',severity:'Attention',meaning:'Supplemental restraint system may have a fault.',action:'Arrange inspection promptly.'},
{symbol:'Tyre pressure',severity:'Attention',meaning:'Pressure monitoring reports low pressure or a fault.',action:'Stop somewhere safe and check tyre pressure against the manufacturer specification.'},
{symbol:'Low fuel',severity:'Information',meaning:'Fuel level is low.',action:'Refuel at a safe opportunity.'},
{symbol:'Traction control',severity:'Attention',meaning:'May indicate system activity or a fault.',action:'Consult your vehicle manual; persistent warnings require inspection.'},
{symbol:'Diesel particulate filter',severity:'Attention',meaning:'DPF requires attention.',action:'Follow model-specific owner manual guidance or seek inspection.'},
{symbol:'EV system warning',severity:'Attention',meaning:'Vehicle electrical or propulsion system warning.',action:'Consult model-specific manual and seek professional assistance.'}
];
