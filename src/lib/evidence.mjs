export function makeTimingEvidence(transcript,durationMs){
 const words=typeof transcript==='string'?transcript.trim().split(/\s+/).filter(Boolean).length:0;
 const durationValid=Number.isFinite(durationMs)&&durationMs>=300&&durationMs<=120000;
 const rateValid=durationValid&&durationMs>=3000&&words>=6;
 return {words,duration_ms:durationValid?Math.round(durationMs):null,wpm:rateValid?Math.round(words*60000/durationMs):null};
}
