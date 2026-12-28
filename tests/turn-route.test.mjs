import test from 'node:test';
import assert from 'node:assert/strict';
import {createTurnHandler} from '../functions/api/turn.js';

test('a free-talk turn is saved without a per-turn model call',async()=>{
 const calls=[];const sessionId='11111111-1111-4111-8111-111111111111';
 const fetch=async(url,init)=>{calls.push({url,init});if(url.endsWith('/auth/v1/user'))return Response.json({id:'user-1'});if(url.includes('practice_sessions'))return Response.json([{id:sessionId,status:'started'}]);if(url.includes('practice_turns'))return Response.json(init?.method==='POST'?[{id:'turn-1'}]:[]);throw Error('unexpected');};
 const request=new Request('https://speak.example.com/api/turn',{method:'POST',headers:{Origin:'https://speak.example.com',Authorization:'Bearer test.jwt','Content-Type':'application/json'},body:JSON.stringify({sessionId,eventId:'event-1',transcript:'I enjoyed our conversation.',durationMs:4500})});
 const response=await createTurnHandler({fetch})({request,env:{SUPABASE_URL:'https://example.supabase.co',SUPABASE_ANON_KEY:'anon',SUPABASE_SERVICE_ROLE_KEY:'service'}});
 assert.equal(response.status,200);assert.equal(calls.length,4);assert.equal(calls.some(c=>c.url.includes('openai.com')),false);
});
