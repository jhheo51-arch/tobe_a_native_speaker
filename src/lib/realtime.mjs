export function createEventAssembler({onTurn=()=>{},onReply=()=>{},onState=()=>{},onError=()=>{}}={}){
 const transcripts=new Map(),seen=new Set();
 return event=>{
  if(!event||typeof event.event_type!=='string')return;
  if(event.event_type==='output.transcript.start'){
   transcripts.set(event.transcript_id,{source:event.source||'model',parts:[]});
   if(event.source==='model')onState('speaking');else onState('thinking');
  }else if(event.event_type==='output.transcript.delta'&&typeof event.transcript_id==='string'&&event.transcription_type!=='interim'&&typeof event.text==='string'){
   const entry=transcripts.get(event.transcript_id)||{source:event.source||'model',parts:[]};
   entry.parts.push(event.text);transcripts.set(event.transcript_id,entry);
  }else if(event.event_type==='output.transcript.stop'&&typeof event.transcript_id==='string'&&!seen.has(event.transcript_id)){
   seen.add(event.transcript_id);const entry=transcripts.get(event.transcript_id);transcripts.delete(event.transcript_id);
   const value=entry?.parts.join('').trim().slice(0,4000);if(value){if(entry.source==='user')onTurn({eventId:event.transcript_id,transcript:value,durationMs:0});else onReply(value);}
   onState('listening');
  }else if(event.event_type==='interaction.status_update'){
   if(event.status==='failed'||event.status==='cancelled')onError('Gemini 음성 연결이 종료되었습니다. 다시 시작해 주세요.');
   else if(event.status==='in_progress')onState('listening');else if(event.status==='idle')onState('ready');
  }else if(event.event_type==='error')onError('Google Gemini 음성 연결에 오류가 발생했습니다. API 키와 연결 상태를 확인해 주세요.');
  else if(event.event_type==='interaction.requires_reconnection')onError('Google Gemini 음성 연결이 재시작되어야 합니다. 세션을 다시 시작해 주세요.');
  else if(event.event_type==='output.interrupted')onState('listening');
 };
}

export async function realtimeTokenError(response){
 const contentType=response.headers?.get?.('content-type')||'';
 const body=await response.text().catch(()=> '');
 if(response.status===404||contentType.includes('text/html')||/^\s*<!doctype html|^\s*<html/i.test(body))return '현재 사이트 미리보기 서버에는 음성 API가 연결되어 있지 않습니다. PowerShell에서 npm run dev:full로 실행해야 합니다.';
 try{
  const payload=JSON.parse(body);
  if(typeof payload.error==='string'&&payload.error)return payload.error;
 }catch{}
 return '음성 세션을 시작할 수 없습니다. 서버 설정과 연결 상태를 확인해 주세요.';
}

export async function startRealtime({topicId,mode='conversation',accessToken,audioElement,onTurn,onReply,onState,onError,onLimit,fetcher=globalThis.fetch}){
 if(!navigator.mediaDevices?.getUserMedia||typeof RTCPeerConnection==='undefined')throw Error('이 브라우저는 실시간 음성 대화를 지원하지 않습니다.');
 const tokenResponse=await fetcher('/api/realtime-token',{method:'POST',headers:{Authorization:`Bearer ${accessToken}`,'Content-Type':'application/json'},body:JSON.stringify({topicId,mode})});
 if(!tokenResponse.ok||!tokenResponse.headers?.get?.('content-type')?.includes('application/json'))throw Error(await realtimeTokenError(tokenResponse));
 const token=await tokenResponse.json();if(typeof token.interactionId!=='string'||!token.interactionId||typeof token.authToken!=='string'||!token.authToken)throw Error('Google Gemini 음성 접속 정보가 유효하지 않습니다.');
 const peer=new RTCPeerConnection();let stream,closed=false;
 const channel=peer.createDataChannel('events');
 let kickoffPrompt='';
 const handle=createEventAssembler({onTurn:turn=>{if(kickoffPrompt&&turn.transcript===kickoffPrompt){kickoffPrompt='';return;}onTurn?.(turn);},onReply,onState,onError});
 let timer;
 const stop=()=>{if(closed)return;closed=true;clearTimeout(timer);if(channel.readyState==='open')channel.send(JSON.stringify({event_type:'interaction.complete'}));channel.close();peer.close();stream?.getTracks().forEach(track=>track.stop());if(audioElement){audioElement.pause();audioElement.srcObject=null;}onState?.('idle');};
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false});
  if(closed)throw Error('대화가 종료되었습니다.');
  stream.getAudioTracks().forEach(track=>peer.addTrack(track,stream));
  peer.ontrack=event=>{audioElement.srcObject=event.streams[0];audioElement.autoplay=true;audioElement.play().catch(()=>onError?.('스피커 재생 권한을 확인해 주세요.'));};
  peer.onconnectionstatechange=()=>{if(['failed','closed','disconnected'].includes(peer.connectionState)&&!closed){onError?.('음성 연결이 끊겼습니다.');stop();}};
  channel.onmessage=event=>{try{handle(JSON.parse(event.data));}catch{onError?.('음성 이벤트를 읽지 못했습니다.');}};
  channel.onopen=()=>{
   onState?.('ready');
   if(mode!=='toeic'){
    kickoffPrompt='Please begin the practice now. Greet me briefly and ask one short question about the topic.';
    channel.send(JSON.stringify({event_type:'input',content:[{type:'text',text:kickoffPrompt}]}));
   }
  };
  const offer=await peer.createOffer();await peer.setLocalDescription(offer);
  const answer=await fetcher(`https://generativelanguage.googleapis.com/v1beta/interactions/${encodeURIComponent(token.interactionId)}:webrtc?auth_token=${encodeURIComponent(token.authToken)}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({offer_sdp:offer.sdp})});
  if(!answer.ok){const detail=await answer.json().catch(()=>({}));throw Error(detail.error?.message||'Google Gemini 실시간 음성 연결을 만들지 못했습니다.');}
  const payload=await answer.json();if(typeof payload.answer_sdp!=='string'||!payload.answer_sdp)throw Error('Google Gemini WebRTC 응답에 연결 정보가 없습니다.');
  await peer.setRemoteDescription({type:'answer',sdp:payload.answer_sdp});
  timer=setTimeout(()=>{if(onLimit)onLimit();else stop();},30*60*1000);
  return {stop,get active(){return !closed;}};
 }catch(error){stop();throw error;}
}
