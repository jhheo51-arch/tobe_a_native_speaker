import test from 'node:test';
import assert from 'node:assert/strict';
import {makeTimingEvidence} from '../src/lib/evidence.mjs';

test('timing evidence is unavailable for very short or invalid turns',()=>{
 assert.equal(makeTimingEvidence('Yes',1500).wpm,null);
 assert.equal(makeTimingEvidence('Yes',1500).duration_ms,1500);
 assert.equal(makeTimingEvidence('I think we could discuss the timeline in our meeting.',0).wpm,null);
 assert.ok(makeTimingEvidence('I think we could discuss the timeline in our meeting.',6000).wpm>0);
});
