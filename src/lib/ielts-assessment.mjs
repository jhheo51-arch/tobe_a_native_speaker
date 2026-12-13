export const IELTS_SPEAKING_CRITERIA=Object.freeze(['fluency_coherence','lexical_resource','grammatical_range_accuracy','pronunciation']);

export function assessMockSpeaking(value){
 const unavailable={status:'insufficient_evidence',criteria:null,mean:null,band:null,official:false};
 if(value?.mode!=='mock_ielts'||!Number.isFinite(value.durationSeconds)||value.durationSeconds<660||value.durationSeconds>840||!Array.isArray(value.partsCompleted)||![1,2,3].every(part=>value.partsCompleted.includes(part)))return unavailable;
 const criteria=value.criteria;
 if(!criteria||typeof criteria!=='object')return unavailable;
 for(const key of IELTS_SPEAKING_CRITERIA){
  const item=criteria[key];
  if(!item||!Number.isInteger(item.band)||item.band<1||item.band>9||typeof item.evidence!=='string'||!item.evidence.trim()||!['audio','audio_and_transcript'].includes(item.basis))return unavailable;
 }
 const mean=IELTS_SPEAKING_CRITERIA.reduce((sum,key)=>sum+criteria[key].band,0)/4;
 // IELTS research on Speaking category aggregation reports quarter-band means rounded down.
 const band=Math.floor(mean*2)/2;
 return {status:'practice_estimate',criteria,mean,band,official:false};
}
