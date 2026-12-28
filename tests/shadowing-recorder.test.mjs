import test from 'node:test';
import assert from 'node:assert/strict';
import {startLocalTake} from '../src/lib/shadowing-recorder.mjs';

class FakeRecorder{
 constructor(stream){this.stream=stream;this.state='inactive';this.listeners={};this.mimeType='audio/webm';FakeRecorder.last=this;}
 addEventListener(type,listener){this.listeners[type]=listener;}
 start(){this.state='recording';}
 stop(){this.state='inactive';this.listeners.dataavailable?.({data:new Blob(['my take'],{type:'audio/webm'})});this.listeners.stop?.();}
}

test('local shadow take records data and releases the microphone when stopped',async()=>{
 let trackStops=0;const stream={getTracks:()=>[{stop:()=>trackStops++}]};
 const recorder=await startLocalTake({getUserMedia:async()=>stream,MediaRecorderClass:FakeRecorder});
 assert.equal(FakeRecorder.last.state,'recording');
 const take=await recorder.stop();
 assert.equal(await take.text(),'my take');assert.equal(take.type,'audio/webm');assert.equal(trackStops,1);
});

test('local shadow take explains unsupported recording and releases the microphone on setup failure',async()=>{
 let trackStops=0;const stream={getTracks:()=>[{stop:()=>trackStops++}]};
 await assert.rejects(startLocalTake({getUserMedia:async()=>stream,MediaRecorderClass:null}),/녹음 기능을 지원하지 않습니다/);
 assert.equal(trackStops,1);
 await assert.rejects(startLocalTake({getUserMedia:async()=>{throw new Error('denied');},MediaRecorderClass:FakeRecorder}),/마이크 권한/);
});
