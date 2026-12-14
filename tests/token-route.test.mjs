import test from 'node:test';
import assert from 'node:assert/strict';
import {createTokenHandler} from '../functions/api/realtime-token.js';

const env={SUPABASE_URL:'https://example.supabase.co',SUPABASE_ANON_KEY:'public-key',OPENAI_API_KEY:'private-test-key'};
const req=(body,token='test.jwt')=>new Request('https://speak.example.com/api/realtime-token',{method:'POST',headers:{Origin:'https://speak.example.com',Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify(body)});

test('token route authenticates before touching provider and uses server-owned topic',async()=>{
 const calls=[];
 const fetch=async(url,init)=>{calls.push({url,init});if(url.endsWith('/auth/v1/user'))return Response.json({id:'user-1'});if(url.includes('/realtime/client_secrets'))return Response.json({value:'ek_test',expires_at:4102444800,session:{type:'realtime',model:'gpt-realtime-2.1'}});throw Error('unexpected');};
 const handler=createTokenHandler({fetch});
 const response=await handler({request:req({topicId:'b1_meeting'}),env});
 assert.equal(response.status,200);assert.equal((await response.json()).value,'ek_test');
 assert.equal(calls.length,2);assert.match(calls[1].init.headers.Authorization,/private-test-key/);
 const config=JSON.parse(calls[1].init.body).session;assert.match(config.instructions,/team has too many meetings/i);
 assert.equal((await handler({request:req({topicId:'bad'}),env})).status,400);
 assert.equal(calls.length,3);
});

test('token route rejects missing authentication without provider call',async()=>{
 let calls=0;const handler=createTokenHandler({fetch:async()=>{calls++;throw Error('no');}});
 const response=await handler({request:new Request('https://speak.example.com/api/realtime-token',{method:'POST',headers:{Origin:'https://speak.example.com','Content-Type':'application/json'},body:'{}'}),env});
 assert.equal(response.status,401);assert.equal(calls,0);
});
