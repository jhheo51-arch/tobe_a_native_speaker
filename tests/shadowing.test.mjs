import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSubtitle, findCueAt, formatCueTime } from '../src/lib/shadowing.mjs';

test('parses SRT cues, comma timestamps and multiline captions in time order',()=>{
 const cues=parseSubtitle('1\n00:00:01,200 --> 00:00:03,400\nHello there.\nHow are you?\n\n2\n00:00:04,000 --> 00:00:05,000\nI am fine.');
 assert.deepEqual(cues,[{start:1.2,end:3.4,text:'Hello there. How are you?'},{start:4,end:5,text:'I am fine.'}]);
});

test('parses WebVTT metadata and ignores malformed or empty cues',()=>{
 const cues=parseSubtitle('WEBVTT\n\nNOTE sample\nignored\n\n00:00:00.500 --> 00:00:02.000 position:20%\n<v Speaker>Welcome &amp; hello.</v>\n\nbad --> time\nnope\n\n00:00:03.000 --> 00:00:02.000\ninvalid');
 assert.deepEqual(cues,[{start:.5,end:2,text:'Welcome & hello.'}]);
});

test('finds active cue inclusively and formats time for display',()=>{
 const cues=[{start:1,end:2,text:'one'},{start:3,end:4,text:'two'}];
 assert.equal(findCueAt(cues,2).text,'one');
 assert.equal(findCueAt(cues,2.5),null);
 assert.equal(formatCueTime(65.25),'01:05.3');
});
