import {CATALOG,buildTutorInstructions} from '../../src/lib/curriculum.mjs';
import {ApiError,authorize,bodyOf,fail,json,problem} from '../_lib/http.mjs';

const GEMINI_BASE='https://generativelanguage.googleapis.com/v1beta';
const model='gemini-live-1';

export function createTokenHandler({fetch:fetcher=globalThis.fetch}={}){
 return async({request,env})=>{
  let stage='로그인 확인';
  try{
   const auth=await authorize(request,env,fetcher);
   stage='요청 확인';
   const body=await bodyOf(request);
   if(!body||Object.keys(body).some(k=>!['topicId','mode'].includes(k))||typeof body.topicId!=='string'||!['conversation','toeic'].includes(body.mode||'conversation'))fail(400,'주제를 확인하세요.');
   const topic=CATALOG.find(t=>t.id===body.topicId);const toeic=body.mode==='toeic'&&body.topicId==='toeic-speaking';if(!topic&&!toeic)fail(400,'지원하지 않는 주제입니다.');
   if(!env.GEMINI_API_KEY)fail(503,'Google Gemini 음성 서비스가 설정되지 않았습니다.');
   const systemInstruction=toeic
    ?'You are a silent English transcription assistant for a timed speaking practice. Never answer, coach, correct, or speak to the learner. Transcribe only the learner’s spoken English accurately. The browser presents the exam prompts and controls all timing.'
    :`${buildTutorInstructions(topic)} Start this practice by speaking first: briefly greet the learner and ask one short, natural question about the selected topic. Then listen and continue the conversation. Keep each spoken reply concise.`;
   const headers={'x-goog-api-key':env.GEMINI_API_KEY,'Content-Type':'application/json'};
   stage='Google Gemini 세션 생성';
   const interactionResponse=await fetcher(`${GEMINI_BASE}/interactions`,{method:'POST',headers,body:JSON.stringify({model,store:false,system_instruction:systemInstruction,generation_config:{thinking_level:'minimal',speech_config:[{voice:'Fola',language:'en-US'}]}}),redirect:'error'});
   if(!interactionResponse.ok)fail(interactionResponse.status===429?429:502,'Google Gemini 음성 세션을 만들지 못했습니다. API 키와 Gemini Live 사용 가능 여부를 확인해 주세요.');
   const interaction=await interactionResponse.json();
   if(typeof interaction.id!=='string'||!interaction.id)fail(502,'Google Gemini 세션 응답을 확인할 수 없습니다.');
   stage='Google Gemini 임시 토큰 발급';
   const tokenResponse=await fetcher(`${GEMINI_BASE}/interactions/${encodeURIComponent(interaction.id)}/auth_tokens`,{method:'POST',headers,body:JSON.stringify({expire_time:new Date(Date.now()+35*60*1000).toISOString()}),redirect:'error'});
   if(!tokenResponse.ok)fail(tokenResponse.status===429?429:502,'Google Gemini 임시 음성 토큰을 만들지 못했습니다.');
   const token=await tokenResponse.json();
   if(typeof token.auth_token!=='string'||!token.auth_token)fail(502,'Google Gemini 임시 인증 응답을 확인할 수 없습니다.');
   return json({interactionId:interaction.id,authToken:token.auth_token,expiresAt:token.expires_at||null,model});
  }catch(error){
   if(!(error instanceof ApiError)){
    const reason=error?.cause?.code||error?.message||error?.name||'unknown error';
    console.error(`[realtime-token] ${stage} failed: ${String(reason).slice(0,180)}`);
   }
   if(error instanceof ApiError)return problem(error);
   return json({error:`${stage} 중 연결 오류가 발생했습니다. 서버 로그를 확인해 주세요.`},502);
  }
 };
}
export const onRequestPost=createTokenHandler();
