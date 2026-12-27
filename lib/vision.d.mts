export type Region={x:number;y:number;w:number;h:number;color?:string;label?:string;score?:number};
export type VisionResult={kind:string;label:string;reason:string;quality:{ok:boolean;reason:string;brightness:number;contrast:number;detail:number};score?:number|null;regions:Region[];detections?:Region[]};
export function tyreInspect(data:Uint8ClampedArray|Uint8Array,w:number,h:number):VisionResult;
export function warningInspect(data:Uint8ClampedArray|Uint8Array,w:number,h:number):VisionResult;
export function imageQuality(data:Uint8ClampedArray|Uint8Array,w:number,h:number):VisionResult['quality'];
export function tyreFeatures(data:Uint8ClampedArray|Uint8Array,w:number,h:number):any;
