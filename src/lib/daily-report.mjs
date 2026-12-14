export const PRACTICE_SECONDS=30*60;
export const LEVELS=Object.freeze(['NL','NM','NH','IL','IM','IH','AL']);

export function reportEligibility(turns,elapsedSeconds){
 const learner=Array.isArray(turns)?turns.filter(t=>typeof t.user_transcript==='string'&&t.user_transcript.trim()):[];
 const words=learner.reduce((sum,t)=>sum+t.user_transcript.trim().split(/\s+/).length,0);
 const speechSeconds=learner.reduce((sum,t)=>sum+(Number.isFinite(t.timing?.duration_ms)?t.timing.duration_ms:0)/1000,0);
 return {eligible:Number.isFinite(elapsedSeconds)&&elapsedSeconds>=900&&learner.length>=8&&words>=120&&speechSeconds>=300,turns:learner.length,words,speechSeconds};
}

const text=(value,max)=>typeof value==='string'&&value.trim().length>0&&value.length<=max;
export function validateDailyReport(value,turns){
 if(!value||!LEVELS.includes(value.level)||!['limited','moderate'].includes(value.confidence)||!text(value.rationale,1000)||!text(value.today_sentence,300))throw Error('Invalid level or sentence');
 if(!Array.isArray(value.words)||value.words.length!==5||!value.words.every(w=>text(w.word,80)&&text(w.meaning,120)&&text(w.example,250))||new Set(value.words.map(w=>w.word.toLowerCase())).size!==5)throw Error('Invalid word list');
 const sources=new Set(turns.map(t=>t.user_transcript?.trim()).filter(Boolean));
 if(!Array.isArray(value.corrections)||value.corrections.length!==3||!value.corrections.every(c=>text(c.original,4000)&&sources.has(c.original.trim())&&text(c.improved,400)&&text(c.reason,300))||new Set(value.corrections.map(c=>c.original.trim())).size!==3)throw Error('Unattributed corrections');
 return {level:value.level,confidence:value.confidence,rationale:value.rationale.trim(),today_sentence:value.today_sentence.trim(),words:value.words.map(w=>({word:w.word.trim(),meaning:w.meaning.trim(),example:w.example.trim()})),corrections:value.corrections.map(c=>({original:c.original.trim(),improved:c.improved.trim(),reason:c.reason.trim()})),official:false,basis:'transcript_and_turn_timing'};
}
