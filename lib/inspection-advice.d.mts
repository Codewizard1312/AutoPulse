export type Advice={title:string;severity:string;tone:string;summary:string;steps:string[];costLabel:string;cost:number[]|null;reference:{title:string;url:string};question:string};
export function inspectionAdvice(condition:string,tyre:boolean,vehicleType?:string):Advice;
export function scenarioRange(cost:number[]|null,tax?:number):{low:number;high:number}|null;
