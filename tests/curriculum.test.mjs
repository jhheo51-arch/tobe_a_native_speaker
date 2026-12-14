import test from 'node:test';
import assert from 'node:assert/strict';
import {CATALOG,selectNextTopic,buildTutorInstructions} from '../src/lib/curriculum.mjs';

test('curriculum provides distinct speaking tasks at each level',()=>{
 for(const level of ['A1','A2','B1','B2'])assert.ok(CATALOG.filter(x=>x.level===level).length>=3);
 assert.equal(new Set(CATALOG.map(x=>x.id)).size,CATALOG.length);
});

test('topic selection prefers a due target and avoids the most recent topic',()=>{
 const history=[{topic_id:'b1_work',ended_at:'2026-12-11T00:00:00Z'}];
 const next=selectNextTopic({level:'B1',goal:'work',history,dueTargets:[{topic_id:'b1_meeting',due_at:'2026-12-10T00:00:00Z'}]});
 assert.equal(next.id,'b1_meeting');
 assert.notEqual(selectNextTopic({level:'B1',goal:'work',history}).id,'b1_work');
});

test('tutor instructions keep corrections outside spoken conversation',()=>{
 const text=buildTutorInstructions(CATALOG.find(x=>x.id==='b1_meeting'));
 assert.match(text,/one question/i);
 assert.match(text,/do not announce scores/i);
 assert.match(text,/stay with the chosen topic/i);
 assert.match(text,/thirty-minute/i);
});
