export async function startLocalTake({getUserMedia=globalThis.navigator?.mediaDevices?.getUserMedia?.bind(globalThis.navigator.mediaDevices),MediaRecorderClass=globalThis.MediaRecorder}={}){
 if(typeof getUserMedia!=='function')throw Error('이 브라우저에서 마이크 녹음을 지원하지 않습니다.');
 let stream;
 try{stream=await getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false});}
 catch{throw Error('마이크 권한을 확인하고 다시 시도해 주세요.');}
 const stopTracks=()=>stream.getTracks().forEach(track=>track.stop());
 if(typeof MediaRecorderClass!=='function'){stopTracks();throw Error('이 브라우저에서 로컬 녹음 기능을 지원하지 않습니다.');}
 let recorder;
 try{recorder=new MediaRecorderClass(stream);}
 catch{stopTracks();throw Error('마이크 녹음을 시작하지 못했습니다.');}
 const chunks=[];
 let resolveTake,rejectTake,settled=false;
 const completed=new Promise((resolve,reject)=>{resolveTake=resolve;rejectTake=reject;});
 const finish=(error)=>{
  if(settled)return;settled=true;stopTracks();
  if(error)rejectTake(error);else resolveTake(new Blob(chunks,{type:recorder.mimeType||chunks[0]?.type||'audio/webm'}));
 };
 recorder.addEventListener('dataavailable',event=>{if(event.data?.size)chunks.push(event.data);});
 recorder.addEventListener('stop',()=>finish());
 recorder.addEventListener('error',()=>finish(Error('녹음을 마치지 못했습니다.')));
 try{recorder.start();}catch{finish(Error('마이크 녹음을 시작하지 못했습니다.'));}
 if(settled)await completed;
 return {stop(){if(recorder.state==='recording')recorder.stop();return completed;}};
}
