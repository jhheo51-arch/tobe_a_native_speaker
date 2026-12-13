import test from 'node:test';
import assert from 'node:assert/strict';
import {createEventAssembler} from '../src/lib/realtime.mjs';

test('realtime events produce one learner turn with measured duration',()=>{
 const turns=[],replies=[];const assembler=createEventAssembler({onTurn:turns.push.bind(turns),onReply:replies.push.bind(replies)});
 assembler({type:'input_audio_buffer.speech_started',item_id:'item_1',audio_start_ms:1000});
 assembler({type:'input_audio_buffer.speech_stopped',item_id:'item_1',audio_end_ms:6800});
 assembler({type:'conversation.item.input_audio_transcription.completed',item_id:'item_1',transcript:'I would like to improve my speaking.'});
 assembler({type:'conversation.item.input_audio_transcription.completed',item_id:'item_1',transcript:'I would like to improve my speaking.'});
 assembler({type:'response.output_audio_transcript.done',transcript:'What would you like to practice?'});
 assert.equal(turns.length,1);assert.equal(turns[0].durationMs,5800);
 assert.deepEqual(replies,['What would you like to practice?']);
});

test('missing timing remains unavailable rather than invented',()=>{
 const turns=[];const assembler=createEventAssembler({onTurn:turns.push.bind(turns)});
 assembler({type:'conversation.item.input_audio_transcription.completed',item_id:'item_2',transcript:'I agree with that idea.'});
 assert.equal(turns[0].durationMs,0);
});
