const TIMESTAMP=/^(?:(\d{1,2}):)?(\d{2}):(\d{2})[,.](\d{1,3})$/;
function seconds(value){const match=String(value).trim().match(TIMESTAMP);if(!match)return null;const [,hours='0',minutes,secs,millis]=match;return Number(hours)*3600+Number(minutes)*60+Number(secs)+Number(millis.padEnd(3,'0'))/1000;}
function cleanText(value){return value.replace(/<[^>]*>/g,' ').replace(/\{\\an\d+\}/gi,' ').replace(/&amp;/gi,'&').replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/\s+/g,' ').trim();}
export function parseSubtitle(source){
 const blocks=String(source||'').replace(/^\uFEFF/,'').replace(/\r/g,'').split(/\n\s*\n/);const cues=[];
 for(const block of blocks){if(/^\s*(?:WEBVTT|NOTE|STYLE|REGION)(?:\s|$)/i.test(block))continue;const lines=block.split('\n').map(line=>line.trim()).filter(Boolean);const timing=lines.findIndex(line=>line.includes('-->'));if(timing<0)continue;const [left,rightRaw]=lines[timing].split('-->');const right=rightRaw.trim().split(/\s+/)[0];const start=seconds(left),end=seconds(right),text=cleanText(lines.slice(timing+1).join(' '));if(start===null||end===null||end<=start||!text)continue;cues.push({start,end,text});}
 return cues.sort((a,b)=>a.start-b.start);
}
export function findCueAt(cues,time){return cues.find(cue=>time>=cue.start&&time<=cue.end)||null;}
export function formatCueTime(value){const total=Math.max(0,Number(value)||0);const minutes=Math.floor(total/60),secondsPart=total-minutes*60;return `${String(minutes).padStart(2,'0')}:${secondsPart.toFixed(1).padStart(4,'0')}`;}
