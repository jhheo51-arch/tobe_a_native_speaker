import test from 'node:test';
import assert from 'node:assert/strict';
import {makeTimingEvidence,validateFeedback,sessionSummary} from '../src/lib/evidence.mjs';

test('timing evidence is unavailable for very short or invalid turns',()=>{
 assert.equal(makeTimingEvidence('Yes',1500).wpm,null);
 assert.equal(makeTimingEvidence('I think we could discuss the timeline in our meeting.',0).wpm,null);
 assert.ok(makeTimingEvidence('I think we could discuss the timeline in our meeting.',6000).wpm>0);
});

test('feedback must quote actual transcript and can mark uncertainty',()=>{
 const transcript='I went to hiking with my friend';
 const good={grammar:{rating:3,evidence:'went to hiking',note:'Use go hiking.'},vocabulary:{rating:3,evidence:'hiking',note:'Appropriate topic word.'},coherence:{rating:3,evidence:'with my friend',note:'Add a reason.'},better_sentence:'I went hiking with my friend.',next_prompt:'Tell me why you enjoyed it.',confidence:'medium'};
 assert.deepEqual(validateFeedback(good,transcript),good);
 assert.throws(()=>validateFeedback({...good,grammar:{...good.grammar,evidence:'invented phrase'}},transcript));
});

test('summary reports insufficient evidence without fabricated score',()=>{
 const result=sessionSummary([]);
 assert.equal(result.status,'insufficient_evidence');
 assert.equal(result.overall,null);
});
