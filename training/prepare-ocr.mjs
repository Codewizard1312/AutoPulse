// Copy version-pinned npm package browser assets to the static export input.
// No OCR document is sent to this server or to the package host.
import fs from 'node:fs';import path from 'node:path';
let out='public/ocr';fs.mkdirSync(out,{recursive:true});
for(let [src,name] of [
 ['node_modules/tesseract.js/dist/worker.min.js','worker.min.js'],
 ['node_modules/tesseract.js/dist/worker.min.js.LICENSE.txt','worker.min.js.LICENSE.txt'],
 ['node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js','tesseract-core-lstm.wasm.js'],
 ['node_modules/tesseract.js-core/LICENSE','TESSERACT-LICENSE'],
 ['node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz','eng.traineddata.gz'],
 ['node_modules/pdfjs-dist/build/pdf.worker.min.mjs','pdf.worker.min.mjs'],
 ['node_modules/pdfjs-dist/LICENSE','PDFJS-LICENSE'],
])fs.copyFileSync(src,path.join(out,name));
console.log('Local OCR assets prepared');
