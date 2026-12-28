import test from 'node:test';
import assert from 'node:assert/strict';
import {createToeicReportHandler} from '../functions/api/toeic-report.js';

const sessionId='22222222-2222-4222-8222-222222222222';
const env={SUPABASE_URL:'https://example.supabase.co',SUPABASE_ANON_KEY:'anon',SUPABASE_SERVICE_ROLE_KEY:'service',OPENAI_API_KEY:'private'};
const request=()=>new Request('https://speak.example.com/api/toeic-report',{method:'POST',headers:{Origin:'https://speak.example.com',Authorization:'Bearer test.jwt','Content-Type':'application/json'},body:JSON.stringify({sessionId})});
const transcript='The resume workshop starts at nine thirty in Room 204.';
const report={summary:'연습 요약',strengths:['시간을 명확히 전달함'],priorities:['장소를 더 또렷하게 말하기'],items:[{question:8,rating:2,max_rating:3,feedback:'시간과 장소가 맞습니다.',evidence:'Room 204'}],corrections:[]};

test('TOEIC feedback receives each task prompt and the source information for factual checks',async()=>{
 const calls=[];
 const fetch=async(url,init)=>{
  calls.push({url,init});
  if(url.endsWith('/auth/v1/user'))return Response.json({id:'user-1'});
  if(url.includes('practice_sessions')&&init?.method==='PATCH')return Response.json([{daily_report:report}]);
  if(url.includes('practice_sessions'))return Response.json([{id:sessionId,mode:'toeic',status:'completed',daily_report:null}]);
  if(url.includes('practice_turns'))return Response.json([{user_transcript:transcript,timing:{task_number:8}}]);
  if(url.includes('/v1/responses'))return Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(report)}]}]});
  throw Error(`Unexpected fetch: ${url}`);
 };
 const response=await createToeicReportHandler({fetch})({request:request(),env});
 assert.equal(response.status,200);
 const modelCall=calls.find(c=>c.url.includes('/v1/responses'));
 const payload=JSON.parse(JSON.parse(modelCall.init.body).input);
 assert.equal(payload.responses[0].question,8);
 assert.match(payload.responses[0].prompt,/resume workshop begin/i);
 assert.match(JSON.stringify(payload.responses[0].sourceInformation),/9:30–10:30 a.m./);
});
