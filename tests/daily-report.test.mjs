import test from 'node:test';
import assert from 'node:assert/strict';
import {validateDailyReport,reportEligibility,PRACTICE_SECONDS} from '../src/lib/daily-report.mjs';

const turns=Array.from({length:10},(_,i)=>({user_transcript:`I visited the local market yesterday and talked with a friend about our next trip number ${i}.`,timing:{duration_ms:45000}}));
const sample={level:'IM',confidence:'limited',rationale:'Can sustain familiar conversation in connected sentences, but past narration is inconsistent.',today_sentence:'I had a great time exploring the market with my friend.',words:[{word:'explore',meaning:'탐험하다',example:'I like to explore local markets.'},{word:'lively',meaning:'활기찬',example:'It was a lively place.'},{word:'stall',meaning:'가판대',example:'We stopped at a food stall.'},{word:'recommend',meaning:'추천하다',example:'Can you recommend a dish?'},{word:'memorable',meaning:'기억에 남는',example:'It was a memorable day.'}],corrections:[0,1,2].map(i=>({original:turns[i].user_transcript,improved:`I visited the market and planned a trip with my friend (${i}).`,reason:'More natural phrasing.'}))};

test('daily report requires enough actual speech evidence and keeps a 30-minute target',()=>{
 assert.equal(PRACTICE_SECONDS,1800);
 assert.equal(reportEligibility(turns,1800).eligible,true);
 assert.equal(reportEligibility(turns.slice(0,2),1800).eligible,false);
 assert.equal(reportEligibility(turns,100).eligible,false);
});
test('daily report has one sentence, exactly five words and three grounded corrections',()=>{
 assert.equal(validateDailyReport(sample,turns).words.length,5);
 assert.equal(validateDailyReport(sample,turns).corrections.length,3);
 assert.throws(()=>validateDailyReport({...sample,words:sample.words.slice(0,4)},turns));
 assert.throws(()=>validateDailyReport({...sample,corrections:[{...sample.corrections[0],original:'invented'},...sample.corrections.slice(1)]},turns));
});
test('grade is withheld if model provides an unsupported label',()=>{
 assert.throws(()=>validateDailyReport({...sample,level:'C2'},turns));
});
