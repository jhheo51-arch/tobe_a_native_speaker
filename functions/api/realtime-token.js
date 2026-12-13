import {CATALOG,buildTutorInstructions} from '../../src/lib/curriculum.mjs';
import {authorize,bodyOf,fail,json,problem,safetyId} from '../_lib/http.mjs';

export function createTokenHandler({fetch:fetcher=globalThis.fetch}={}){
 return async({request,env})=>{
  try{
   const auth=await authorize(request,env,fetcher);
   const body=await bodyOf(request);
   if(!body||Object.keys(body).length!==1||typeof body.topicId!=='string')fail(400,'주제를 확인하세요.');
   const topic=CATALOG.find(t=>t.id===body.topicId);if(!topic)fail(400,'지원하지 않는 주제입니다.');
   if(!env.OPENAI_API_KEY)fail(503,'음성 서비스가 설정되지 않았습니다.');
   const model=env.OPENAI_REALTIME_MODEL||'gpt-realtime-2.1';
   const session={type:'realtime',model,instructions:buildTutorInstructions(topic),audio:{input:{transcription:{model:'gpt-transcribe',language:'en'},turn_detection:{type:'semantic_vad',eagerness:'medium',interrupt_response:true}},output:{voice:'marin'}}};
   const upstream=await fetcher('https://api.openai.com/v1/realtime/client_secrets',{method:'POST',headers:{Authorization:`Bearer ${env.OPENAI_API_KEY}`,'Content-Type':'application/json','OpenAI-Safety-Identifier':await safetyId(auth.userId)},body:JSON.stringify({session}),redirect:'error'});
   if(!upstream.ok)fail(upstream.status===429?429:502,'음성 세션을 시작하지 못했습니다.');
   const data=await upstream.json();
   if(typeof data.value!=='string'||!data.value||!Number.isFinite(data.expires_at)||data.session?.model!==model)fail(502,'음성 인증 응답을 확인할 수 없습니다.');
   return json({value:data.value,expires_at:data.expires_at,model});
  }catch(error){return problem(error);}
 };
}
export const onRequestPost=createTokenHandler();
