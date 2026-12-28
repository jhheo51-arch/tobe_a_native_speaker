import test from 'node:test';
import assert from 'node:assert/strict';
import {CATALOG,selectNextTopic,buildTutorInstructions} from '../src/lib/curriculum.mjs';
import {recommendTopicFromText} from '../src/lib/topic-recommendation.mjs';

test('curriculum provides distinct speaking tasks at each level',()=>{
 for(const level of ['A1','A2','B1','B2'])assert.ok(CATALOG.filter(x=>x.level===level).length>=8);
 assert.equal(new Set(CATALOG.map(x=>x.id)).size,CATALOG.length);
});

test('topic selection prefers a due target and avoids the most recent topic',()=>{
 const history=[{topic_id:'b1_work',ended_at:'2026-12-11T00:00:00Z'}];
 const next=selectNextTopic({level:'B1',goal:'work',history,dueTargets:[{topic_id:'b1_meeting',due_at:'2026-12-10T00:00:00Z'}]});
 assert.equal(next.id,'b1_meeting');
 assert.notEqual(selectNextTopic({level:'B1',goal:'work',history}).id,'b1_work');
});

test('topic selection explores an unseen topic before repeating a preferred goal',()=>{
 const history=[{topic_id:'b1_work'},{topic_id:'b1_meeting'}];
 const next=selectNextTopic({level:'B1',goal:'work',history});
 assert.equal(next.id,'b1_story');
});

test('TOEIC practice does not count as a completed free conversation',()=>{
 const next=selectNextTopic({level:'B1',goal:'work',history:[{topic_id:'b1_work',mode:'toeic'}]});
 assert.equal(next.id,'b1_work');
});

test('tutor instructions keep corrections outside spoken conversation',()=>{
 const text=buildTutorInstructions(CATALOG.find(x=>x.id==='b1_meeting'));
 assert.match(text,/one open follow-up question/i);
 assert.match(text,/do not interrupt the flow to correct grammar or announce a score/i);
 assert.match(text,/follow what the learner actually says/i);
 assert.match(text,/answer it directly/i);
 assert.match(text,/do not force a question into every turn/i);
 assert.match(text,/thirty-minute/i);
});

test('natural Korean topic requests recommend the matching current-level conversation',()=>{
 const result=recommendTopicFromText({text:'회사 회의에서 내 의견을 자연스럽게 말하고 싶어',level:'B1',goal:'daily'});
 assert.equal(result.topic.id,'b1_meeting');assert.equal(result.matched,true);
});

test('natural English requests work and broad unsupported requests remain level-aware',()=>{
 const work=recommendTopicFromText({text:'I want to discuss my career goals and the skills I need',level:'B1',goal:'daily'});
 assert.equal(work.topic.id,'b1_work');assert.equal(work.matched,true);
 const broad=recommendTopicFromText({text:'I feel uncertain today',level:'A2',goal:'travel'});
 assert.equal(broad.topic.level,'A2');assert.equal(broad.matched,false);
});
