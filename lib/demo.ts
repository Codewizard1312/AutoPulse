export type Vehicle={id:string;name:string;brand:string;model:string;year:number;fuel:string;type:string;odometer:number;intervalKm:number;intervalMonths:number;registration:string};
export type Entry={id:string;vehicleId:string;date:string;[k:string]:any};
export type State={vehicles:Vehicle[];services:Entry[];fuel:Entry[];expenses:Entry[];tyres:Entry[];warnings:Entry[];reminders:Entry[];audio:Entry[];invoices:Entry[]};
const id='demo-1';
export const empty:State={vehicles:[],services:[],fuel:[],expenses:[],tyres:[],warnings:[],reminders:[],audio:[],invoices:[]};
const ago=(n:number)=>new Date(Date.now()-n*86400000).toISOString().slice(0,10);
export const demo:State={
vehicles:[{id,name:'My Tiago',brand:'Tata',model:'Tiago XT',year:2022,fuel:'Petrol',type:'Car',odometer:32640,intervalKm:10000,intervalMonths:12,registration:'DEMO • 01'},{id:'demo-2',name:'My Jupiter',brand:'TVS',model:'Jupiter ZX',year:2018,fuel:'Petrol',type:'Scooter',odometer:18600,intervalKm:3000,intervalMonths:6,registration:'DEMO • 02'}],
services:[{id:'s1',vehicleId:id,date:ago(70),odometer:29000,workshop:'Sample workshop',service:'Periodic maintenance',parts:2800,labor:1000,cost:3800,notes:'Oil and filter replacement'},{id:'s2',vehicleId:id,date:ago(230),odometer:21000,workshop:'Sample workshop',service:'Regular service',parts:1600,labor:800,cost:2400},{id:'s3',vehicleId:'demo-2',date:ago(130),odometer:16500,workshop:'Sample workshop',service:'Regular service',parts:900,labor:450,cost:1350}],
fuel:Array.from({length:8},(_,i)=>({id:'f'+i,vehicleId:id,date:ago(56-i*7),odometer:29400+i*450,litres: i===0?30: [30,28,31,29,27,29,30,29][i],cost: [30,28,31,29,27,29,30,29][i]*95,full:true,conditions:'Mixed'})),
expenses:[{id:'e1',vehicleId:id,date:ago(3),category:'Parking',cost:350,description:'Monthly parking'},{id:'e2',vehicleId:id,date:ago(25),category:'Insurance',cost:6800,description:'Policy renewal'},{id:'e3',vehicleId:id,date:ago(48),category:'Maintenance',cost:1100,description:'Wiper replacement'},{id:'e4',vehicleId:id,date:ago(90),category:'Other',cost:550,description:'Car wash'}],
tyres:[{id:'t1',vehicleId:id,date:ago(12),position:'Front left',condition:'Minor wear',notes:'Manual demo inspection'}],
warnings:[{id:'w1',vehicleId:id,date:ago(5),symbol:'None reported',severity:'Information'}],
reminders:[{id:'r1',vehicleId:id,date:ago(-12),title:'Tyre pressure inspection',done:false},{id:'r2',vehicleId:id,date:ago(-35),title:'Insurance renewal review',done:false}],
audio:[],invoices:[]
};
