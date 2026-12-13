import test from 'node:test';
import assert from 'node:assert/strict';
import {createTokenHandler} from '../functions/api/realtime-token.js';
import {createFeedbackHandler} from '../functions/api/feedback.js';

const env={SUPABASE_URL:'https://example.supabase.co',SUPABASE_ANON_KEY:'public-key',SUPABASE_SERVICE_ROLE_KEY:'service-test-key',OPENAI_API_KEY:'private-test-key'};
const req=(path,body,token='test.jwt')=>new Request(`https://speak.example.com/api/${path}`,{method:'POST',headers:{Origin:'https://speak.example.com',Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify(body)});

test('token route authenticates before touching OpenAI and selects server-owned curriculum',async()=>{
 const calls=[];
 const fetch=async(url,init)=>{calls.push({url,init});if(url.endsWith('/auth/v1/user'))return Response.json({id:'user-1'});if(url.includes('/realtime/client_secrets'))return Response.json({value:'ek_test',expires_at:4102444800,session:{type:'realtime',model:'gpt-realtime-2.1'}});throw Error('unexpected');};
 const handler=createTokenHandler({fetch});
 const response=await handler({request:req('realtime-token',{topicId:'b1_meeting'}),env});
 assert.equal(response.status,200);assert.equal((await response.json()).value,'ek_test');
 assert.equal(calls.length,2);assert.match(calls[1].init.headers.Authorization,/private-test-key/);
 const config=JSON.parse(calls[1].init.body).session;assert.match(config.instructions,/team has too many meetings/i);
 assert.equal((await handler({request:req('realtime-token',{topicId:'bad'}),env})).status,400);
 assert.equal(calls.length,3);
});

test('token route rejects missing authentication without provider call',async()=>{
 let calls=0;const handler=createTokenHandler({fetch:async()=>{calls++;throw Error('no');}});
 const response=await handler({request:new Request('https://speak.example.com/api/realtime-token',{method:'POST',headers:{Origin:'https://speak.example.com','Content-Type':'application/json'},body:'{}'}),env});
 assert.equal(response.status,401);assert.equal(calls,0);
});

test('feedback route refuses invented evidence',async()=>{
 const feedback={grammar:{rating:3,evidence:'made up',note:'x'},vocabulary:{rating:3,evidence:'idea',note:'x'},coherence:{rating:3,evidence:'idea',note:'x'},better_sentence:'A better idea.',next_prompt:'Why?',confidence:'medium'};
 let calls=0;
 const fetch=async(url)=>{calls++;if(url.endsWith('/auth/v1/user'))return Response.json({id:'user-1'});if(url.includes('/rest/v1/practice_sessions'))return Response.json([{id:'11111111-1111-4111-8111-111111111111',user_id:'user-1',topic_id:'b1_meeting'}]);if(url.includes('/rest/v1/practice_turns'))return Response.json([]);if(url.includes('/v1/responses'))return Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(feedback)}]}]});throw Error('unexpected');};
 const handler=createFeedbackHandler({fetch});
 const response=await handler({request:req('feedback',{sessionId:'11111111-1111-4111-8111-111111111111',eventId:'evt-1',transcript:'That is a good idea.',assistantTranscript:'Why do you think so?',durationMs:5000}),env});
 assert.equal(response.status,502);assert.equal(calls,4);
});

test('feedback route stores grounded feedback and returns the saved turn',async()=>{
 const feedback={grammar:{rating:4,evidence:'good idea',note:'Clear phrase.'},vocabulary:{rating:3,evidence:'idea',note:'Try a more precise noun.'},coherence:{rating:4,evidence:'That is a good idea.',note:'Direct answer.'},better_sentence:'That sounds like a practical idea.',next_prompt:'Explain one reason.',confidence:'high'};
 const saved={id:'turn-1',feedback,user_transcript:'That is a good idea.',timing:{duration_ms:5000}};
 const calls=[];
 const fetch=async(url,init)=>{calls.push({url,init});if(url.endsWith('/auth/v1/user'))return Response.json({id:'user-1'});if(url.includes('/rest/v1/practice_sessions'))return Response.json([{id:'11111111-1111-4111-8111-111111111111',topic_id:'b1_meeting'}]);if(url.includes('/rest/v1/practice_turns'))return Response.json(init?.method==='POST'?[saved]:[]);if(url.includes('/v1/responses'))return Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(feedback)}]}]});throw Error('unexpected');};
 const handler=createFeedbackHandler({fetch});
 const response=await handler({request:req('feedback',{sessionId:'11111111-1111-4111-8111-111111111111',eventId:'evt-1',transcript:'That is a good idea.',assistantTranscript:'Why?',durationMs:5000}),env});
 assert.equal(response.status,200);assert.deepEqual((await response.json()).turn,saved);
 assert.equal(calls.length,5);
 const provider=JSON.parse(calls[3].init.body);assert.equal(provider.store,false);assert.equal(provider.text.format.strict,true);
 const posted=JSON.parse(calls[4].init.body);assert.equal(posted.user_transcript,'That is a good idea.');assert.equal(posted.feedback.grammar.evidence,'good idea');assert.equal(calls[4].init.headers.apikey,'service-test-key');
});

test('feedback route returns prior turn without a second provider call',async()=>{
 const prior={id:'existing-turn',feedback:{confidence:'high'}};let providerCalls=0;
 const fetch=async(url)=>{if(url.endsWith('/auth/v1/user'))return Response.json({id:'user-1'});if(url.includes('/rest/v1/practice_sessions'))return Response.json([{id:'11111111-1111-4111-8111-111111111111',topic_id:'b1_meeting'}]);if(url.includes('/rest/v1/practice_turns'))return Response.json([prior]);if(url.includes('/v1/responses')){providerCalls++;throw Error('duplicate charge');}throw Error('unexpected');};
 const response=await createFeedbackHandler({fetch})({request:req('feedback',{sessionId:'11111111-1111-4111-8111-111111111111',eventId:'evt-1',transcript:'That is a good idea.',assistantTranscript:'',durationMs:5000}),env});
 assert.equal(response.status,200);assert.deepEqual((await response.json()).turn,prior);assert.equal(providerCalls,0);
});
