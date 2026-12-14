export function createEventAssembler({onTurn=()=>{},onReply=()=>{},onState=()=>{},onError=()=>{}}={}){
 const starts=new Map(),durations=new Map(),seen=new Set();
 return event=>{
  if(!event||typeof event.type!=='string')return;
  switch(event.type){
   case 'input_audio_buffer.speech_started':
    if(event.item_id&&Number.isFinite(event.audio_start_ms))starts.set(event.item_id,event.audio_start_ms);
    onState('listening');break;
   case 'input_audio_buffer.speech_stopped':{
    const start=starts.get(event.item_id);
    if(Number.isFinite(start)&&Number.isFinite(event.audio_end_ms)&&event.audio_end_ms>=start)durations.set(event.item_id,Math.min(120000,event.audio_end_ms-start));
    onState('thinking');break;
   }
   case 'conversation.item.input_audio_transcription.completed':
    if(typeof event.item_id==='string'&&!seen.has(event.item_id)&&typeof event.transcript==='string'&&event.transcript.trim()){
     seen.add(event.item_id);onTurn({eventId:event.item_id,transcript:event.transcript.trim().slice(0,4000),durationMs:durations.get(event.item_id)||0});
    }break;
   case 'response.output_audio_transcript.done':
    if(typeof event.transcript==='string'&&event.transcript.trim())onReply(event.transcript.trim().slice(0,4000));break;
   case 'response.created':onState('speaking');break;
   case 'error':onError('음성 대화에 오류가 발생했습니다. 다시 시작해 주세요.');break;
  }
 };
}

export async function startRealtime({topicId,accessToken,audioElement,onTurn,onReply,onState,onError,onLimit,fetcher=globalThis.fetch}){
 if(!navigator.mediaDevices?.getUserMedia||typeof RTCPeerConnection==='undefined')throw Error('이 브라우저는 실시간 음성 대화를 지원하지 않습니다.');
 const tokenResponse=await fetcher('/api/realtime-token',{method:'POST',headers:{Authorization:`Bearer ${accessToken}`,'Content-Type':'application/json'},body:JSON.stringify({topicId})});
 if(!tokenResponse.ok)throw Error((await tokenResponse.json().catch(()=>({}))).error||'음성 세션을 시작할 수 없습니다.');
 const token=await tokenResponse.json();if(!token.value||!Number.isFinite(token.expires_at)||token.expires_at*1000<=Date.now())throw Error('음성 접속 정보가 유효하지 않습니다.');
 const peer=new RTCPeerConnection();let stream,closed=false;
 const channel=peer.createDataChannel('oai-events');
 const handle=createEventAssembler({onTurn,onReply,onState,onError});
 let timer;
 const stop=()=>{if(closed)return;closed=true;clearTimeout(timer);channel.close();peer.close();stream?.getTracks().forEach(track=>track.stop());if(audioElement){audioElement.pause();audioElement.srcObject=null;}onState?.('idle');};
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false});
  if(closed)throw Error('대화가 종료되었습니다.');
  stream.getAudioTracks().forEach(track=>peer.addTrack(track,stream));
  peer.ontrack=event=>{audioElement.srcObject=event.streams[0];audioElement.autoplay=true;audioElement.play().catch(()=>onError?.('스피커 재생 권한을 확인해 주세요.'));};
  peer.onconnectionstatechange=()=>{if(['failed','closed','disconnected'].includes(peer.connectionState)&&!closed){onError?.('음성 연결이 끊겼습니다.');stop();}};
  channel.onmessage=event=>{try{handle(JSON.parse(event.data));}catch{onError?.('음성 이벤트를 읽지 못했습니다.');}};
  channel.onopen=()=>{onState?.('ready');channel.send(JSON.stringify({type:'response.create'}));};
  const offer=await peer.createOffer();await peer.setLocalDescription(offer);
  const answer=await fetcher('https://api.openai.com/v1/realtime/calls',{method:'POST',headers:{Authorization:`Bearer ${token.value}`,'Content-Type':'application/sdp'},body:offer.sdp});
  if(!answer.ok)throw Error('실시간 음성 연결을 만들지 못했습니다.');
  await peer.setRemoteDescription({type:'answer',sdp:await answer.text()});
  timer=setTimeout(()=>{if(onLimit)onLimit();else stop();},30*60*1000);
  return {stop,get active(){return !closed;}};
 }catch(error){stop();throw error;}
}
