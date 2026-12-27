'use client';
import {useEffect,useRef,useState} from 'react';
import {Receipt,ScanLine,Check,Upload,FileText,AlertTriangle,ShieldCheck} from 'lucide-react';
import {parseInvoiceText} from '../lib/intelligence.mjs';
import {money} from '../lib/core.mjs';
const blank={date:'',workshop:'',number:'',parts:'',labor:'',tax:'',total:''};
export default function InvoiceOCR({save}:{save:(v:any)=>void}){
 const [form,F]=useState<Record<string,string>>(blank),[url,U]=useState(''),[pdf,P]=useState(false),[busy,B]=useState(false),[progress,G]=useState(''),[raw,R]=useState(''),[error,E]=useState(''),[review,V]=useState(false),[source,S]=useState(''),[saved,Done]=useState(false);
 const input=useRef<HTMLInputElement>(null),worker=useRef<any>(null),request=useRef(0),preview=useRef('');
 useEffect(()=>()=>{request.current++;if(preview.current)URL.revokeObjectURL(preview.current);worker.current?.terminate?.().catch(()=>{})},[]);
 const parts=['parts','labor','tax','total'],filled=parts.every(k=>form[k]!==''&&Number.isFinite(+form[k])&&+form[k]>=0),correct=filled&&Math.abs(+form.parts+ +form.labor+ +form.tax- +form.total)<=.02;
 async function scan(file:File){
  if(busy)return;if(file.size>20*1024*1024){E('Invoice exceeds 20 MB.');return}
  const isPdf=file.type==='application/pdf'||/\.pdf$/i.test(file.name);if(!isPdf&&!file.type.startsWith('image/')){E('Choose a supported PDF or invoice photograph.');return}
  let id=++request.current;if(preview.current)URL.revokeObjectURL(preview.current);let link=URL.createObjectURL(file);preview.current=link;U(link);P(isPdf);B(true);E('');G('Preparing document…');F({...blank});R('');V(false);Done(false);S('');
  try{
   let text='',images:(Blob|HTMLCanvasElement)[]=[];
   if(isPdf){
    const pdfjs=await import('pdfjs-dist');pdfjs.GlobalWorkerOptions.workerSrc='/ocr/pdf.worker.min.mjs';
    let doc=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,disableAutoFetch:true}).promise;
    try{for(let i=1;i<=Math.min(doc.numPages,3);i++){let page=await doc.getPage(i),data=await page.getTextContent();let lines:string[]=[],line='',lastY:number|null=null;
      for(let item of data.items){if(!('str' in item))continue;let y=item.transform[5];if(lastY!==null&&Math.abs(y-lastY)>3){lines.push(line);line=''}line+=(line?' ':'')+item.str;lastY=y;if(item.hasEOL){lines.push(line);line='';lastY=null}}if(line)lines.push(line);
      let pageText=lines.join('\n');if(pageText.trim().length>30)text+='\n'+pageText;else{let viewport=page.getViewport({scale:1.6}),canvas=document.createElement('canvas');canvas.width=viewport.width;canvas.height=viewport.height;await page.render({canvas,viewport}).promise;images.push(canvas)}}
      if(doc.numPages>3&&id===request.current)G('First 3 pages only');
    }finally{await doc.destroy()}
   }else images.push(file);
   if(images.length){let {createWorker}=await import('tesseract.js');let w=await createWorker('eng',1,{workerPath:'/ocr/worker.min.js',corePath:'/ocr/tesseract-core-lstm.wasm.js',langPath:'/ocr',workerBlobURL:false,logger:(m:any)=>{if(id===request.current)G(m.status+(m.progress?' · '+Math.round(m.progress*100)+'%':''))}});worker.current=w;
    try{await w.setParameters({tessedit_pageseg_mode:'3' as any});for(let img of images){let r=await w.recognize(img);text+='\n'+r.data.text}}finally{await w.terminate();worker.current=null}
   }
   if(id!==request.current)return;R(text.trim());F({...blank,...parseInvoiceText(text)});S(images.length?'Local Tesseract OCR':'PDF text extraction');G('Extraction complete');if(!text.trim())E('No text was recognized. Try a clearer image or enter details manually.');
  }catch(e:any){if(id===request.current)E('Automatic extraction was unsuccessful. Review the preview and enter fields manually. '+(e?.message??''))}
  finally{if(id===request.current)B(false)}
 }
 async function sample(){let r=await fetch('/inspection/invoice-sample.png');if(!r.ok){E('Example could not be loaded');return}scan(new File([await r.blob()],'service_invoice_demo.png',{type:'image/png'}))}
 function change(key:string,value:string){F(x=>({...x,[key]:value}));V(false);Done(false)}
 function submit(e:React.FormEvent){e.preventDefault();if(!correct||!review)return;save({...form,parts:+form.parts,labor:+form.labor,tax:+form.tax,total:+form.total,method:source||'manual'});Done(true)}
 return <div className="vision-workspace"><section className="vision-banner"><div className="vision-banner-main"><span className="vision-kicker"><Receipt size={15}/> INVOICE INTELLIGENCE</span><h2>Scan. Extract. Verify.</h2><p>Read printed invoice text on-device, extract likely fields and verify every amount before adding a service record.</p><div className="vision-pills"><span><ShieldCheck size={14}/> Private local processing</span><span><ScanLine size={14}/> Tesseract OCR</span></div></div><div className="vision-emblem"><Receipt size={62} strokeWidth={1.2}/></div></section>
 <div className="vision-layout"><section className="panel vision-input"><div className="vision-section-head"><h3>Service invoice</h3><span className="vision-label">Image or PDF</span></div><input ref={input} type="file" accept="image/*,application/pdf" hidden aria-label="Upload invoice" onChange={e=>{if(e.target.files?.[0])scan(e.target.files[0])}}/><div className={'vision-view '+(url&&!pdf?'has-image':'')}>{url?(pdf?<a className="button" href={url} target="_blank" rel="noreferrer"><FileText size={18}/> Open PDF preview</a>:<div className="vision-photo"><img src={url} alt="Invoice preview"/></div>):<div className="vision-drop"><Receipt size={36}/><strong>Upload a service invoice</strong><p>English printed invoices · up to 20 MB</p></div>}</div><div className="vision-actions"><button className="button primary" disabled={busy} onClick={()=>input.current?.click()}><Upload size={16}/> {url?'Choose another':'Upload and extract'}</button><button className="button" disabled={busy} onClick={sample}>Try sample invoice</button></div>{busy&&<p role="status" className="notice">{progress}</p>}{error&&<p className="notice red" role="alert">{error}</p>}{raw&&<details><summary>Recognized text</summary><pre className="ocr-raw">{raw}</pre></details>}<p className="vision-help">PDF extraction processes at most three pages. Scanned pages are rendered for OCR. Text extraction accuracy varies by document.</p></section>
 <section className="panel vision-output"><div className="vision-section-head"><div><span className="vision-label">{source||'MANUAL REVIEW'}</span><h3>Invoice details</h3></div><ScanLine size={22} className="vision-accent"/></div><form className="vision-review" onSubmit={submit}>{[['date','Invoice date','date'],['workshop','Workshop','text'],['number','Invoice number','text'],['parts','Parts subtotal (₹)','number'],['labor','Labour subtotal (₹)','number'],['tax','Tax (₹)','number'],['total','Total (₹)','number']].map(([k,label,type])=><label className="field" key={k}>{label}<input type={type} min={type==='number'?'0':undefined} step={type==='number'?'.01':undefined} required value={form[k]} onChange={e=>change(k,e.target.value)}/></label>)}<div className={'notice '+(correct?'green':'warn')}>{correct?'Arithmetic check passed: '+money(+form.total):filled?'Total does not match parts + labour + tax.':'Confirm all invoice totals.'}</div><label className="vision-confirm"><input type="checkbox" checked={review} onChange={e=>V(e.target.checked)}/> I have reviewed and corrected the extracted fields.</label><button className="button primary" type="submit" disabled={busy||!correct||!review||saved}><Check size={16}/> {saved?'Invoice saved':'Save verified invoice'}</button></form></section></div></div>
}
