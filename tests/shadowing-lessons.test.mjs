import test from 'node:test';
import assert from 'node:assert/strict';
import {SHADOWING_LESSONS,SHADOWING_STAGES,shadowingLessonsForLevel} from '../src/lib/shadowing-lessons.mjs';

 test('provides six original lessons in three ordered stages at each CEFR practice level',()=>{
  for(const level of ['A1','A2','B1','B2']){
   const lessons=shadowingLessonsForLevel(level);
   assert.equal(lessons.length,6,level);
   assert.deepEqual([...new Set(lessons.map(lesson=>lesson.stage))],[1,2,3],level);
   for(const stage of [1,2,3])assert.equal(lessons.filter(lesson=>lesson.stage===stage).length,2,`${level} stage ${stage}`);
  }
  assert.equal(SHADOWING_LESSONS.length,24);
  assert.equal(new Set(SHADOWING_LESSONS.map(lesson=>lesson.id)).size,24);
 });

test('each stage asks for a distinct listening, shadowing or recall activity',()=>{
 assert.equal(SHADOWING_STAGES.length,3);
 assert.match(SHADOWING_STAGES[0].practice,/느리게/);
 assert.match(SHADOWING_STAGES[1].practice,/녹음/);
 assert.match(SHADOWING_STAGES[2].practice,/정답/);
 assert.match(SHADOWING_STAGES[2].detail,/영어를 떠올린/);
});

test('each lesson has four paired English and Korean sentence cues',()=>{
 for(const lesson of SHADOWING_LESSONS){
  assert.equal(lesson.sentences.length,4,lesson.id);
  for(const line of lesson.sentences){assert.ok(line.en.trim());assert.ok(line.ko.trim());}
 }
});
