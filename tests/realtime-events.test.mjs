import test from 'node:test';
import assert from 'node:assert/strict';
import {createEventAssembler,realtimeTokenError} from '../src/lib/realtime.mjs';

test('HTML preview response explains that the voice API server is not running',async()=>{
 const response=new Response('<!doctype html><html></html>',{status:200,headers:{'content-type':'text/html'}});
 assert.match(await realtimeTokenError(response),/npm run dev:full/);
});

test('missing token endpoint explains that the voice API server is not running',async()=>{
 const response=new Response(null,{status:404});
 assert.match(await realtimeTokenError(response),/npm run dev:full/);
});

test('JSON token errors preserve the server explanation',async()=>{
 const response=Response.json({error:'음성 서비스가 설정되지 않았습니다.'},{status:503});
 assert.equal(await realtimeTokenError(response),'음성 서비스가 설정되지 않았습니다.');
});

test('Gemini transcript events route learner and tutor turns by source',()=>{
 const turns=[],replies=[];const assembler=createEventAssembler({onTurn:turns.push.bind(turns),onReply:replies.push.bind(replies)});
 assembler({event_type:'output.transcript.start',transcript_id:'learner-1',source:'user'});
 assembler({event_type:'output.transcript.delta',transcript_id:'learner-1',source:'user',transcription_type:'final',text:'I enjoy cooking.'});
 assembler({event_type:'output.transcript.stop',transcript_id:'learner-1',source:'user'});
 assembler({event_type:'output.transcript.start',transcript_id:'tutor-1',source:'model'});
 assembler({event_type:'output.transcript.delta',transcript_id:'tutor-1',source:'model',transcription_type:'final',text:'What do you like to cook?'});
 assembler({event_type:'output.transcript.stop',transcript_id:'tutor-1',source:'model'});
 assert.equal(turns.length,1);assert.equal(turns[0].eventId,'learner-1');assert.equal(turns[0].transcript,'I enjoy cooking.');
 assert.deepEqual(replies,['What do you like to cook?']);
});
