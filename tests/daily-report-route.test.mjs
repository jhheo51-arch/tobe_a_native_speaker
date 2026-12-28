import test from 'node:test';
import assert from 'node:assert/strict';
import {createDailyReportHandler} from '../functions/api/daily-report.js';

const sessionId='11111111-1111-4111-8111-111111111111';
const env={SUPABASE_URL:'https://example.supabase.co',SUPABASE_ANON_KEY:'anon',SUPABASE_SERVICE_ROLE_KEY:'service',OPENAI_API_KEY:'private'};
const request=()=>new Request('https://speak.example.com/api/daily-report',{method:'POST',headers:{Origin:'https://speak.example.com',Authorization:'Bearer test.jwt','Content-Type':'application/json'},body:JSON.stringify({sessionId})});
const turns=Array.from({length:10},(_,i)=>({user_transcript:`I visited the local market yesterday and talked with a friend about our next trip number ${i}.`,timing:{duration_ms:45000}}));
const report={level:'IM',confidence:'limited',rationale:'Connected familiar sentences, but limited evidence across topics.',today_sentence:'I enjoyed exploring the local market with a friend.',words:[0,1,2,3,4].map(i=>({word:`word${i}`,meaning:`뜻${i}`,example:`I used word${i} today.`})),corrections:[0,1,2].map(i=>({original:turns[i].user_transcript,improved:`I talked about my trip (${i}).`,reason:'Natural phrasing.'}))};

test('report route writes a grounded three-part report after an eligible session',async()=>{
 const calls=[];
 const fetch=async(url,init)=>{calls.push({url,init});if(url.endsWith('/auth/v1/user'))return Response.json({id:'user-1'});if(url.includes('practice_sessions')&&init?.method==='PATCH')return Response.json([{daily_report:report}]);if(url.includes('practice_sessions'))return Response.json([{id:sessionId,user_id:'user-1',topic_id:'b1_story',status:'completed',started_at:'2026-12-12T00:00:00Z',ended_at:'2026-12-12T00:30:00Z',daily_report:null}]);if(url.includes('practice_turns'))return Response.json(turns);if(url.includes('/v1/responses'))return Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(report)}]}]});throw Error('unexpected');};
 const response=await createDailyReportHandler({fetch})({request:request(),env});
 assert.equal(response.status,200);assert.equal((await response.json()).report.words.length,5);
 assert.equal(calls.filter(c=>c.url.includes('/v1/responses')).length,1);
 assert.equal(calls.filter(c=>c.init?.method==='PATCH').length,1);
});
test('short session cannot get a grade or incur a model call',async()=>{
 let modelCalls=0;const fetch=async(url)=>{if(url.endsWith('/auth/v1/user'))return Response.json({id:'user-1'});if(url.includes('practice_sessions'))return Response.json([{id:sessionId,status:'completed',started_at:'2026-12-12T00:00:00Z',ended_at:'2026-12-12T00:03:00Z',daily_report:null}]);if(url.includes('practice_turns'))return Response.json(turns.slice(0,2));if(url.includes('/v1/responses')){modelCalls++;throw Error('unexpected');}throw Error('unexpected');};
 const response=await createDailyReportHandler({fetch})({request:request(),env});assert.equal(response.status,422);assert.equal(modelCalls,0);
});
test('another user session is not scored or saved',async()=>{
 let calls=0;const fetch=async(url)=>{calls++;if(url.endsWith('/auth/v1/user'))return Response.json({id:'user-1'});if(url.includes('practice_sessions'))return Response.json([]);throw Error('unexpected');};
 const response=await createDailyReportHandler({fetch})({request:request(),env});
 assert.equal(response.status,403);assert.equal(calls,2);
});
test('saved report is returned without another model call',async()=>{
 let calls=0;const fetch=async(url)=>{calls++;if(url.endsWith('/auth/v1/user'))return Response.json({id:'user-1'});if(url.includes('practice_sessions'))return Response.json([{id:sessionId,daily_report:report}]);throw Error('unexpected');};
 const response=await createDailyReportHandler({fetch})({request:request(),env});
 assert.equal(response.status,200);assert.equal((await response.json()).cached,true);assert.equal(calls,2);
});
