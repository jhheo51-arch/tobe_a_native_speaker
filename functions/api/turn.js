import {makeTimingEvidence} from '../../src/lib/evidence.mjs';
import {authorize,bodyOf,fail,json,problem} from '../_lib/http.mjs';

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function createTurnHandler({fetch:fetcher=globalThis.fetch}={}){
 return async({request,env})=>{
  try{
   const auth=await authorize(request,env,fetcher);const body=await bodyOf(request);
   const {sessionId,eventId,transcript,durationMs,taskNumber}=body||{};
   if(!UUID.test(sessionId||'')||typeof eventId!=='string'||!/^[A-Za-z0-9_-]{1,100}$/.test(eventId)||typeof transcript!=='string'||!transcript.trim()||transcript.length>4000||!Number.isInteger(durationMs)||durationMs<0||durationMs>120000||(taskNumber!==undefined&&(!Number.isInteger(taskNumber)||taskNumber<1||taskNumber>11)))fail(400,'발화 기록을 확인하세요.');
   const dbHeaders={Authorization:auth.authorization,apikey:auth.apikey};
   const owner=await fetcher(`${auth.base}/rest/v1/practice_sessions?id=eq.${sessionId}&user_id=eq.${encodeURIComponent(auth.userId)}&select=id,status`,{headers:dbHeaders,redirect:'error'});
   if(!owner.ok)fail(502,'대화 세션을 확인하지 못했습니다.');
   if((await owner.json())[0]?.status!=='started')fail(409,'진행 중인 대화가 아닙니다.');
   const existing=await fetcher(`${auth.base}/rest/v1/practice_turns?session_id=eq.${sessionId}&client_event_id=eq.${encodeURIComponent(eventId)}&select=id`,{headers:dbHeaders,redirect:'error'});
   if(!existing.ok)fail(502,'발화 중복 여부를 확인하지 못했습니다.');
   const prior=(await existing.json())[0];if(prior)return json({turn:prior,cached:true});
   if(!env.SUPABASE_SERVICE_ROLE_KEY)fail(503,'대화 저장 서비스가 설정되지 않았습니다.');
   const timing=makeTimingEvidence(transcript,durationMs);if(taskNumber!==undefined)timing.task_number=taskNumber;
   const row={user_id:auth.userId,session_id:sessionId,client_event_id:eventId,user_transcript:transcript.trim(),assistant_transcript:'',timing,feedback:null};
   const saved=await fetcher(`${auth.base}/rest/v1/practice_turns?on_conflict=user_id,client_event_id`,{method:'POST',headers:{Authorization:`Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,apikey:env.SUPABASE_SERVICE_ROLE_KEY,'Content-Type':'application/json',Prefer:'resolution=ignore-duplicates,return=representation'},body:JSON.stringify(row),redirect:'error'});
   if(!saved.ok)fail(502,'발화를 저장하지 못했습니다.');
   return json({turn:(await saved.json())[0]||row,cached:false});
  }catch(error){return problem(error);}
 };
}
export const onRequestPost=createTurnHandler();
