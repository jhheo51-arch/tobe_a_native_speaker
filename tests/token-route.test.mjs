import test from 'node:test';
import assert from 'node:assert/strict';
import {createTokenHandler} from '../functions/api/realtime-token.js';

const env={SUPABASE_URL:'https://example.supabase.co',SUPABASE_ANON_KEY:'public-key',GEMINI_API_KEY:'private-test-key'};
const req=(body,token='test.jwt')=>new Request('https://speak.example.com/api/realtime-token',{method:'POST',headers:{Origin:'https://speak.example.com',Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify(body)});

test('token route authenticates then creates a server-owned Gemini live interaction and ephemeral token',async()=>{
 const calls=[];
 const fetch=async(url,init)=>{calls.push({url,init});if(url.endsWith('/auth/v1/user'))return Response.json({id:'user-1'});if(url.endsWith('/v1beta/interactions'))return Response.json({id:'interaction-1'});if(url.endsWith('/v1beta/interactions/interaction-1/auth_tokens'))return Response.json({auth_token:'auth_tokens/test',expires_at:'2030-01-01T00:00:00Z'});throw Error('unexpected');};
 const handler=createTokenHandler({fetch});
 const response=await handler({request:req({topicId:'b1_meeting'}),env});
 assert.equal(response.status,200);assert.deepEqual(await response.json(),{interactionId:'interaction-1',authToken:'auth_tokens/test',expiresAt:'2030-01-01T00:00:00Z',model:'gemini-live-1'});
 assert.equal(calls.length,3);assert.match(calls[1].init.headers['x-goog-api-key'],/private-test-key/);assert.match(calls[2].init.headers['x-goog-api-key'],/private-test-key/);
 const config=JSON.parse(calls[1].init.body);assert.equal(config.model,'gemini-live-1');assert.equal(config.store,false);assert.match(config.system_instruction,/what makes a team meeting worth your time/i);assert.equal(config.generation_config.speech_config[0].language,'en-US');
 assert.equal((await handler({request:req({topicId:'bad'}),env})).status,400);
 assert.equal(calls.length,4);
});

test('token route rejects missing authentication without provider call',async()=>{
 let calls=0;const handler=createTokenHandler({fetch:async()=>{calls++;throw Error('no');}});
 const response=await handler({request:new Request('https://speak.example.com/api/realtime-token',{method:'POST',headers:{Origin:'https://speak.example.com','Content-Type':'application/json'},body:'{}'}),env});
 assert.equal(response.status,401);assert.equal(calls,0);
});

test('token route reports missing Gemini configuration without contacting Google',async()=>{
 let googleCalls=0;const handler=createTokenHandler({fetch:async url=>{if(url.endsWith('/auth/v1/user'))return Response.json({id:'user-1'});googleCalls++;throw Error('unexpected Google call');}});
 const response=await handler({request:req({topicId:'b1_meeting'}),env:{SUPABASE_URL:env.SUPABASE_URL,SUPABASE_ANON_KEY:env.SUPABASE_ANON_KEY}});
 assert.equal(response.status,503);assert.match((await response.json()).error,/Gemini/);assert.equal(googleCalls,0);
});

test('token route reports the failed upstream phase when a network request throws',async()=>{
 const handler=createTokenHandler({fetch:async url=>{if(url.endsWith('/auth/v1/user'))return Response.json({id:'user-1'});throw new TypeError('fetch failed');}});
 const response=await handler({request:req({topicId:'b1_meeting'}),env});
 assert.equal(response.status,502);assert.match((await response.json()).error,/Google Gemini 세션 생성 중 연결 오류/);
});
