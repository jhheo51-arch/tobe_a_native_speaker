import test from 'node:test';
import assert from 'node:assert/strict';
import {timedStages,TOEIC_TASKS} from '../src/lib/toeic.mjs';

test('TOEIC practice follows the published 11-question preparation and answer timings',()=>{
 const stages=timedStages();
 assert.equal(TOEIC_TASKS.length,11);
 assert.equal(stages.filter(s=>s.type==='answer').length,11);
 for(const [question,prep,answer] of [[1,45,45],[2,45,45],[3,45,30],[4,45,30],[5,3,15],[6,3,15],[7,3,30],[8,3,15],[9,3,15],[10,3,30],[11,45,60]]){
  assert.equal(stages.find(s=>s.task===question&&s.type==='prep')?.seconds,prep);
  assert.equal(stages.find(s=>s.task===question&&s.type==='answer')?.seconds,answer);
 }
 assert.equal(stages.find(s=>s.task===8&&s.type==='reading')?.seconds,45);
 assert.equal(TOEIC_TASKS[9].repeat,2);
});
