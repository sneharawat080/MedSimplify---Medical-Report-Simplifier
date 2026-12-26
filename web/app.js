import {parseReport,summarize,SAMPLE,statusLabel} from './parser.js';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let current=null, filter='all', readToken=0, verified=false;
const glossary=[
 [/\b(hemoglobin|hgb|hb)\b/i,'Hemoglobin','A protein in red blood cells that carries oxygen.'],
 [/\b(wbc|white blood cells?)\b/i,'White blood cells','Cells that are part of the immune system.'],
 [/\b(platelets?|plt)\b/i,'Platelets','Blood components that help form clots.'],
 [/\b(glucose|blood sugar)\b/i,'Glucose','A sugar measured in the blood.'],
 [/\bsodium\b/i,'Sodium','An electrolyte measured in blood or other samples.'],
 [/\bvitamin d\b/i,'Vitamin D','A nutrient involved in bone health.'],
 [/\b(creatinine)\b/i,'Creatinine','A waste product measured in tests that can inform kidney assessment.'],
 [/\b(cholesterol|ldl|hdl)\b/i,'Cholesterol','A type of fat-like substance measured in lipid tests.']
];
const setError=(s='')=>{$('error').textContent=s;$('error').hidden=!s;};
const setFile=(s='')=>{$('fileinfo').textContent=s;$('fileinfo').hidden=!s;};
function clearResult(){current=null;filter='all';verified=false;$('details').hidden=true;$('results').innerHTML='<div class="empty"><span class="empty-icon">≡</span><h4>Ready to organize your report</h4><p>Review the source text and click Organize report.</p></div>';}
function loadSample(run=true){++readToken;$('analyze').disabled=false;$('file').value='';$('report').value=SAMPLE;setFile('Synthetic sample loaded · No real patient data');setError();clearResult();if(run)analyze();$('workspace').scrollIntoView({behavior:'smooth',block:'start'});}
function reset(){++readToken;$('file').value='';$('report').value='';setFile();setError();clearResult();$('analyze').disabled=false;$('report').focus();}
function analyze(){setError();const text=$('report').value.trim();if(!text){clearResult();setError('Add report text or try the synthetic sample first.');return;}current=parseReport(text);filter='all';verified=false;render();}
const statusTone=s=>s==='within'?'within':s==='not-compared'?'unknown':'outside';
function render(){
 if(!current)return;
 const {rows,unmatched}=current,counts=summarize(rows);
 const shown=rows.filter(r=>filter==='all'||(filter==='outside'?['above','below'].includes(r.status):r.status===filter));
 $('results').innerHTML=`<div class="stats"><div><span>Result rows</span><strong>${rows.length}</strong></div><div><span>Within range</span><strong class="green">${counts.within}</strong></div><div><span>Outside range</span><strong class="ambertext">${counts.above+counts.below}</strong></div><div><span>Needs review</span><strong>${counts['not-compared']}</strong></div></div>
 <div class="filterbar"><span>Filter results</span><select id="result-filter" aria-label="Filter results">${[['all','All results'],['within','Within report range'],['outside','Outside report range'],['not-compared','Needs review']].map(([id,label])=>`<option value="${id}" ${id===filter?'selected':''}>${label}</option>`).join('')}</select></div>
 ${shown.length?`<div class="resulttable">${shown.map(r=>`<article class="resultrow"><div class="resulttitle"><strong>${esc(r.name)}</strong><span class="status ${statusTone(r.status)}">${statusLabel[r.status]}</span></div><div class="values"><div><small>Reported value</small><b>${esc(r.valueText)} <span>${esc(r.unit)}</span></b></div><div><small>Report reference range</small><b>${r.range?esc(r.range.original):'Not compared'}</b></div></div>${!r.range&&r.rangeText?`<p class="warning">Unrecognized range: ${esc(r.rangeText)}. Verify manually.</p>`:!r.range?'<p class="warning">No usable two-sided reference range was provided.</p>':''}<details><summary>View source line</summary><code>${esc(r.source)}</code></details></article>`).join('')}</div>`:'<div class="empty compact"><h4>No matching result rows</h4><p>Try another filter or review the original text and format rows as test | value | unit | range.</p></div>'}
 <label class="verify"><input type="checkbox" id="verified" ${verified?'checked':''}><span>I have checked the extracted values, units and ranges against the original report.</span></label>`;
 $('details').hidden=false;
 $('glossary').innerHTML=glossary.filter(([rx])=>rows.some(r=>rx.test(r.name))).map(([,name,description])=>`<div class="definition"><strong>${name}</strong><p>${description}</p></div>`).join('')||'<p class="muted">No glossary matches. Ask your healthcare professional about unfamiliar terms.</p>';
 const questions=['What do these results mean in my individual circumstances?','Which results should we discuss or follow up on?'];
 if(counts.above+counts.below)questions.push('What might explain results outside the printed reference ranges?');
 if(counts['not-compared']||unmatched.length)questions.push('Can we confirm the units, reference ranges and any lines the tool could not structure?');
 $('questions').innerHTML=questions.map(q=>`<li>${esc(q)}</li>`).join('');
 $('unmatched').textContent=unmatched.length?unmatched.join('\n'):'No unmatched lines.';
 $('export').disabled=!verified||!rows.length;
 $('result-filter').addEventListener('change',e=>{filter=e.target.value;render();$('result-filter').focus();});
 $('verified').addEventListener('change',e=>{verified=e.target.checked;$('export').disabled=!verified||!rows.length;});
}
async function readPDF(file){
 const pdfjs=await import('pdfjs-dist');
 const worker=await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
 pdfjs.GlobalWorkerOptions.workerSrc=worker.default;
 const doc=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,useSystemFonts:true}).promise;
 try{
  if(doc.numPages>50) throw new Error('This demo supports PDFs with up to 50 pages.');
  const all=[];
  for(let page=1;page<=doc.numPages;page++){
   const p=await doc.getPage(page),content=await p.getTextContent();
   let line='',lastY=null;
   for(const item of content.items){if(!('str' in item))continue;const y=item.transform?.[5];if(lastY!==null&&Math.abs(y-lastY)>3&&line.trim()){all.push(line.trim());line='';}line+=(line?' ':'')+item.str;if(item.hasEOL&&line.trim()){all.push(line.trim());line='';}lastY=y;}
   if(line.trim())all.push(line.trim());
  }
  if(!all.join('').trim())throw new Error('No selectable text found. Scanned or image-only PDFs need OCR, which is not supported in this browser demo.');
  return all.join('\n');
 }finally{await doc.destroy();}
}
async function importFile(file){
 const token=++readToken;clearResult();setError();setFile();$('report').value='';$('analyze').disabled=false;
 if(!file)return;
 const ext=file.name.toLowerCase().split('.').pop();
 if(!['txt','pdf'].includes(ext)){setError('Choose a TXT or text-based PDF report.');return;}
 if(file.size>10*1024*1024){setError('The file exceeds the 10 MB limit.');return;}
 try{
  $('analyze').disabled=true;setFile('Reading '+file.name+' locally…');
  const text=ext==='pdf'?await readPDF(file):await file.text();
  if(token!==readToken)return;
  if(!text.trim())throw new Error('This file contains no usable text.');
  if(text.length>100000)throw new Error('This report exceeds the 100,000 character limit.');
  $('report').value=text;setFile(file.name+' · Ready to review');
 }catch(e){if(token===readToken){setFile();setError(e.message||'Could not read this report.');}}
 finally{if(token===readToken)$('analyze').disabled=false;}
}
$('analyze').addEventListener('click',analyze);
$('clear').addEventListener('click',reset);
$('hero-sample').addEventListener('click',()=>loadSample());
$('load-sample').addEventListener('click',()=>loadSample());
$('empty-sample').addEventListener('click',()=>loadSample());
$('report').addEventListener('input',()=>{readToken++;$('analyze').disabled=false;setFile();setError();clearResult();});
$('file').addEventListener('change',e=>importFile(e.target.files[0]));
$('drop').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('file').click();}});
$('drop').addEventListener('dragover',e=>{e.preventDefault();$('drop').classList.add('drag');});
$('drop').addEventListener('dragleave',()=>$('drop').classList.remove('drag'));
$('drop').addEventListener('drop',e=>{e.preventDefault();$('drop').classList.remove('drag');importFile(e.dataTransfer.files[0]);});
$('export').addEventListener('click',()=>{
 if(!verified||!current)return;
 const notes=['MedSimplify — Report review notes','Educational prototype. Not a diagnosis. Confirm results with your healthcare professional.','',...current.rows.map(r=>`${r.name}: ${r.valueText} ${r.unit} | ${r.range? r.range.original:'Not compared'} | ${statusLabel[r.status]}\nSource: ${r.source}`),'','Unmatched source lines:',...current.unmatched,'','Questions:',...Array.from($('questions').children).map(q=>'- '+q.textContent)].join('\n');
 const url=URL.createObjectURL(new Blob([notes],{type:'text/plain'})),a=document.createElement('a');a.href=url;a.download='medsimplify-review.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
