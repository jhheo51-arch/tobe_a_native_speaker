const dimensions=['grammar','vocabulary','coherence'];
export function makeTimingEvidence(transcript,durationMs){
 const words=typeof transcript==='string'?transcript.trim().split(/\s+/).filter(Boolean).length:0;
 const valid=Number.isFinite(durationMs)&&durationMs>=3000&&durationMs<=120000&&words>=6;
 return {words,duration_ms:valid?Math.round(durationMs):null,wpm:valid?Math.round(words*60000/durationMs):null};
}
export function validateFeedback(value,transcript){
 if(!value||typeof value!=='object'||typeof transcript!=='string'||!transcript.trim())throw Error('Missing feedback evidence');
 for(const key of dimensions){
  const item=value[key];
  if(!item||!Number.isInteger(item.rating)||item.rating<1||item.rating>5||typeof item.evidence!=='string'||typeof item.note!=='string'||item.note.length>500)throw Error(`Invalid ${key} feedback`);
  if(item.evidence&&!transcript.toLocaleLowerCase().includes(item.evidence.toLocaleLowerCase()))throw Error(`Unattributed ${key} evidence`);
 }
 if(!['low','medium','high'].includes(value.confidence)||!['better_sentence','next_prompt'].every(k=>typeof value[k]==='string'&&value[k].length<=500))throw Error('Invalid feedback summary');
 return Object.fromEntries([...dimensions.map(k=>[k,{rating:value[k].rating,evidence:value[k].evidence,note:value[k].note}]),['better_sentence',value.better_sentence],['next_prompt',value.next_prompt],['confidence',value.confidence]]);
}
export function sessionSummary(feedbacks){
 if(!Array.isArray(feedbacks)||feedbacks.length<3)return {status:'insufficient_evidence',overall:null,dimensions:null,turns:feedbacks?.length||0};
 const dimensionsResult={};
 for(const key of dimensions)dimensionsResult[key]=Math.round(feedbacks.reduce((sum,f)=>sum+f[key].rating,0)/feedbacks.length*10)/10;
 const overall=Math.round(Object.values(dimensionsResult).reduce((a,b)=>a+b,0)/3*10)/10;
 return {status:'practice_estimate',overall,dimensions:dimensionsResult,turns:feedbacks.length};
}
