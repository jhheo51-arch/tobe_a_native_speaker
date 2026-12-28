import test from 'node:test';
import assert from 'node:assert/strict';
import {createDevServer,parseDevVars} from '../scripts/dev-server.mjs';

test('local server reads .dev.vars values without changing embedded equals signs',()=>{
 assert.deepEqual(parseDevVars('# comment\nSUPABASE_URL=https://example.supabase.co\nGEMINI_API_KEY=abc=def\nEMPTY=\n'),{
  SUPABASE_URL:'https://example.supabase.co',GEMINI_API_KEY:'abc=def',EMPTY:''
 });
});

test('local Node server dispatches API requests to the Pages function handler',async()=>{
 const server=createDevServer({env:{},distDir:new URL('../dist/',import.meta.url).pathname});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  const {port}=server.address();
  const response=await fetch(`http://127.0.0.1:${port}/api/realtime-token`,{
   method:'POST',headers:{Origin:`http://127.0.0.1:${port}`,'Content-Type':'application/json'},body:JSON.stringify({topicId:'b1_meeting'})
  });
  assert.equal(response.status,401);
  assert.match((await response.json()).error,/로그인이 필요합니다/);
 }finally{await new Promise((resolve,reject)=>server.close(error=>error?reject(error):resolve()));}
});
