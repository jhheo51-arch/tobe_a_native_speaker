export const TOEIC_TASKS=Object.freeze([
 {n:1,title:'Read a text aloud',kind:'READ ALOUD',prep:45,answer:45,prompt:'Good morning. This is a reminder that the Green Street Library will close at six o’clock this Friday for a staff meeting. Please return borrowed books to the outdoor drop box. The library will reopen at its usual time on Saturday.',cue:'Read the passage clearly and naturally. Focus on phrasing and word stress.'},
 {n:2,title:'Read a text aloud',kind:'READ ALOUD',prep:45,answer:45,prompt:'Thank you for calling Westlake Dental Care. Our office hours are Monday through Friday, from eight thirty in the morning until five in the afternoon. To schedule an appointment, please visit our website or leave a message after the tone.',cue:'Read the passage clearly and naturally. Focus on phrasing and word stress.'},
 {n:3,title:'Describe a picture',kind:'PICTURE DESCRIPTION',prep:45,answer:30,prompt:'Describe what you see in the picture.',cue:'Describe the scene with as much specific detail as you can.',pictureAlt:'A neighborhood café. A barista serves a customer at the counter; two customers sit beside a window, and a bicycle is parked outside.'},
 {n:4,title:'Describe a picture',kind:'PICTURE DESCRIPTION',prep:45,answer:30,prompt:'Describe what you see in the picture.',cue:'Describe the scene with as much specific detail as you can.',pictureAlt:'Three colleagues prepare a presentation in a meeting room. One writes on a whiteboard, one arranges charts, and one connects a laptop to a screen.'},
 {n:5,title:'Respond to questions',kind:'QUESTIONS',prep:3,answer:15,prompt:'How often do you use public transportation?',cue:'Answer the question directly.'},
 {n:6,title:'Respond to questions',kind:'QUESTIONS',prep:3,answer:15,prompt:'What do you usually do during your commute?',cue:'Add one relevant detail.'},
 {n:7,title:'Respond to questions',kind:'QUESTIONS',prep:3,answer:30,prompt:'What changes would make public transportation more convenient in your area?',cue:'Give a complete answer with a reason or example.'},
 {n:8,title:'Respond using information provided',kind:'INFORMATION',prep:3,answer:15,prompt:'What time does the resume workshop begin, and where will it be held?',cue:'Use the schedule to answer.'},
 {n:9,title:'Respond using information provided',kind:'INFORMATION',prep:3,answer:15,prompt:'How long is the panel discussion?',cue:'Use the schedule to answer.'},
 {n:10,title:'Respond using information provided',kind:'INFORMATION',prep:3,answer:30,prompt:'I heard that the keynote speaker is presenting at 1 p.m. Is that right? Please explain the schedule.',cue:'Correct the misunderstanding and provide the relevant details.',repeat:2},
 {n:11,title:'Express an opinion',kind:'OPINION',prep:45,answer:60,prompt:'Some people prefer working from home, while others prefer working in an office. Which do you prefer, and why?',cue:'State your opinion and support it with reasons and examples.'}
]);
export const EVENT_SCHEDULE=Object.freeze([
 ['Community Career Day','Saturday, May 18'],['Registration','8:30–9:00 a.m.'],['Opening remarks','9:00–9:20 a.m.'],['Resume workshop','9:30–10:30 a.m. · Room 204'],['Networking break','10:30–11:00 a.m. · Main lobby'],['Panel discussion','11:00 a.m.–12:00 p.m. · Auditorium'],['Lunch','12:00–1:00 p.m.'],['Interview workshop','1:15–2:15 p.m. · Room 204'],['Closing remarks','2:30 p.m. · Auditorium']
]);
export const TOEIC_RUBRIC=Object.freeze([
 {name:'Task completion',detail:'모든 요구에 답했는지, 질문·자료와 관련된 내용을 정확히 전달했는지'},
 {name:'Organization & fluency',detail:'생각의 흐름과 전개를 전사로 확인합니다. 실제 말의 속도·멈춤은 오디오 분석 없이는 평가하지 않아요.'},
 {name:'Grammar & vocabulary',detail:'문법 범위와 정확성, 상황에 맞는 어휘를 사용했는지'},
 {name:'Pronunciation',detail:'발음·강세·억양·이해 가능성 (현재 전사 기반 연습에서는 채점하지 않음)'}
]);
export function timedStages(){
 const stages=[];
 for(const task of TOEIC_TASKS){
  if(task.n===8)stages.push({task:8,type:'reading',seconds:45});
  if(task.n>=5&&task.n<=11){const words=task.prompt.split(/\s+/).length;stages.push({task:task.n,type:'prompt',seconds:Math.ceil(words*(task.repeat||1)/2.2)+2});}
  stages.push({task:task.n,type:'prep',seconds:task.prep});
  if(task.answer)stages.push({task:task.n,type:'answer',seconds:task.answer});
 }
 return stages;
}
