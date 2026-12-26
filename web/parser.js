export const SAMPLE = `SYNTHETIC EXAMPLE — NOT A REAL PATIENT REPORT
Complete blood count
Hemoglobin | 13.4 | g/dL | 12.0–15.5
WBC | 7.2 | x10^3/µL | 4.0–11.0
Platelets | 260 | x10^3/µL | 150–450
Metabolic panel
Glucose | 108 | mg/dL | 70–99
Sodium | 140 | mmol/L | 135–145
Vitamin D | 24 | ng/mL |
`;
const numeric='[-+]?(?:\\d+(?:\\.\\d+)?|\\.\\d+)';
const literalNumber=new RegExp('^'+numeric+'$');
const rangePattern=new RegExp('^\\s*('+numeric+')\\s*(?:[-–—]|to)\\s*('+numeric+')(?:\\s+([^\\s]+(?:\\s+[^\\s]+)*))?\\s*$','i');
const plainText=s=>s.normalize('NFKC').replace(/\u2212/g,'-').replace(/\u00a0/g,' ').trim();
const unitKey=s=>plainText(s).toLowerCase().replace(/\s+/g,'').replace(/[μµ]/g,'u');
function numericResult(text){const s=plainText(text);return literalNumber.test(s)&&Number.isFinite(Number(s))?Number(s):null;}
function getRange(text,unit){
 const s=plainText(text).replace(/^(?:ref(?:erence)?(?:\s+range)?|normal)\s*[:=]\s*/i,'');
 const m=s.match(rangePattern);
 if(!m)return null;
 const low=Number(m[1]),high=Number(m[2]);
 if(!Number.isFinite(low)||!Number.isFinite(high)||low>high)return null;
 if(m[3]&&(!unit||unitKey(m[3])!==unitKey(unit)))return null;
 return {low,high,original:s};
}
export function parseReport(text){
 const rows=[],unmatched=[];
 for(const original of text.split(/\r?\n/)){
  const line=plainText(original);
  if(!line)continue;
  let parts=null;
  if(line.includes('|')){
   const pieces=line.split('|').map(s=>s.trim());
   if(pieces.length===4||pieces.length===3)parts=pieces;
  }else{
   // Conservative colon format: Test: value unit (reference range).
   const m=line.match(new RegExp('^(.{1,100}?):\\s*('+numeric+')\\s*([^()]*?)\\s*(?:\\(([^()]*)\\))?$'));
   if(m)parts=[m[1].trim(),m[2],m[3].trim(),m[4]||''];
  }
  if(!parts||!parts[0]||!/[A-Za-z]/.test(parts[0])||!parts[2]||numericResult(parts[1])===null){unmatched.push(original);continue;}
  const [name,valueText,unit,rangeText='']=parts,value=numericResult(valueText),range=getRange(rangeText,unit);
  const status=!range?'not-compared':value<range.low?'below':value>range.high?'above':'within';
  rows.push({id:rows.length+1,name,value,valueText,unit,rangeText,range,status,source:original});
 }
 return {rows,unmatched};
}
export function summarize(rows){
 return rows.reduce((s,r)=>({...s,[r.status]:s[r.status]+1}),{within:0,above:0,below:0,'not-compared':0});
}
export const statusLabel={'within':'Within report range','above':'Above report range','below':'Below report range','not-compared':'Needs review'};
