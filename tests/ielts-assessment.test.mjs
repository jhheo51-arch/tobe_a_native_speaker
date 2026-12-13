import test from 'node:test';
import assert from 'node:assert/strict';
import {IELTS_SPEAKING_CRITERIA,assessMockSpeaking} from '../src/lib/ielts-assessment.mjs';

const criteria=Object.fromEntries(['fluency_coherence','lexical_resource','grammatical_range_accuracy','pronunciation'].map(key=>[key,{band:6,evidence:'audio segment 01:20–01:45',basis:key==='pronunciation'||key==='fluency_coherence'?'audio':'audio_and_transcript'}]));
const sample={mode:'mock_ielts',durationSeconds:720,partsCompleted:[1,2,3],criteria};

test('mock IELTS assessment uses four equally weighted official speaking criteria',()=>{
 assert.deepEqual(IELTS_SPEAKING_CRITERIA,['fluency_coherence','lexical_resource','grammatical_range_accuracy','pronunciation']);
 assert.deepEqual(assessMockSpeaking(sample),{status:'practice_estimate',criteria,mean:6,band:6,official:false});
});

test('mock band rounds quarter averages down to half bands, not overall-test rounding',()=>{
 const values=[6,6,6,7];const scored={...sample,criteria:Object.fromEntries(IELTS_SPEAKING_CRITERIA.map((key,i)=>[key,{...criteria[key],band:values[i]}]))};
 assert.equal(assessMockSpeaking(scored).mean,6.25);
 assert.equal(assessMockSpeaking(scored).band,6);
});

test('transcript-only evidence, missing criterion, or incomplete exam never yields a band',()=>{
 assert.equal(assessMockSpeaking({...sample,criteria:{...criteria,pronunciation:{band:6,evidence:'text',basis:'transcript'}}}).band,null);
 assert.equal(assessMockSpeaking({...sample,criteria:{...criteria,pronunciation:null}}).band,null);
 assert.equal(assessMockSpeaking({...sample,partsCompleted:[1,3]}).band,null);
 assert.equal(assessMockSpeaking({...sample,durationSeconds:600}).band,null);
});

test('band 0 requires a documented non-attempt; invalid scores do not pass',()=>{
 assert.equal(assessMockSpeaking({...sample,criteria:{...criteria,pronunciation:{...criteria.pronunciation,band:0}}}).band,null);
 assert.equal(assessMockSpeaking({...sample,criteria:{...criteria,pronunciation:{...criteria.pronunciation,band:9.5}}}).band,null);
});
