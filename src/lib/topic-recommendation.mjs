import {CATALOG,selectNextTopic} from './curriculum.mjs';

const intentHints=[
 {ids:['b1_meeting','b1_work','a2_change'],terms:['work','job','career','office','회사','직장','업무','커리어','직무']},
 {ids:['b1_meeting'],terms:['meeting','team meeting','discussion','colleague','speak up','회의','미팅','팀원','동료','의견','발언','회의에서']},
 {ids:['b1_work','b2_decision'],terms:['career goal','career goals','work goal','work goals','promotion','professional skill','커리어 목표','업무 목표','승진','역량','자격증']},
 {ids:['b2_balance','a2_change'],terms:['work life balance','overtime','busy at work','퇴근','야근','워라밸','바쁜 업무','일과 삶']},
 {ids:['a1_food','a2_food'],terms:['food','meal','dinner','lunch','cook','cooking','restaurant','음식','식사','저녁','점심','요리','맛집']},
 {ids:['a1_food'],terms:['drink','coffee','tea','beverage','음료','커피','차','카페']},
 {ids:['a2_travel','a2_place','b1_travel','b2_travel','a1_city'],terms:['travel','trip','vacation','holiday','airport','여행','휴가','출장','공항','여행지']},
 {ids:['a2_travel','a2_place'],terms:['plan a trip','book a hotel','order food','길을 묻','예약','숙소','교통','주문']},
 {ids:['a1_hobbies','a2_movie','b1_media'],terms:['hobby','free time','movie','show','book','video','취미','여가','영화','드라마','책','유튜브','영상']},
 {ids:['a1_daily','a2_weekend','a1_home','b1_city'],terms:['daily routine','weekday','weekend','neighborhood','routine','일상','평일','주말','동네','산책']},
 {ids:['a2_habit','b1_habit'],terms:['habit','build a habit','routine','exercise','운동','습관','꾸준히','생활 습관']},
 {ids:['a1_learning','b1_learning','b2_learning'],terms:['learn','study','learning','skill','practice','공부','학습','배우','연습','공부법']},
 {ids:['a2_problem','b1_story','b2_decision'],terms:['problem','challenge','decision','mistake','turning point','문제','고민','선택','결정','실수','전환점']},
 {ids:['a1_intro','b1_story','b2_culture'],terms:['friend','people','culture','communication','relationship','친구','사람','문화','소통','대화']},
 {ids:['b2_debate','b2_media','b2_culture','b2_city'],terms:['future','opinion','debate','technology','media','society','ai','미래','의견','토론','기술','미디어','사회','인공지능']},
 {ids:['a1_weather','b2_city'],terms:['weather','city','environment','날씨','도시','환경','대중교통']},
];

const goalHints={
 daily:['daily life','everyday','routine','home','food','일상','생활','집','식사','습관'],
 work:['work','job','career','office','회사','직장','업무','커리어'],
 travel:['travel','trip','vacation','여행','휴가','여행지'],
 social:['friend','people','culture','media','친구','사람','문화','취미'],
 academic:['learn','study','idea','debate','learning','공부','학습','생각','토론','배우']
};

function normalize(value){return String(value||'').toLocaleLowerCase().normalize('NFKC').replace(/[’']/g,"'").replace(/[^\p{L}\p{N}\s'-]/gu,' ').replace(/\s+/g,' ').trim();}

function historyCount(history,id){return history.filter(item=>item.mode!=='toeic'&&item.topic_id===id&&(item.status==null||item.status==='completed')).length;}

export function recommendTopicFromText({text,level='B1',goal='daily',history=[],dueTargets=[]}={}){
 const query=normalize(text);const pool=CATALOG.filter(topic=>topic.level===level);
 if(!query||!pool.length)return {topic:selectNextTopic({level,goal,history,dueTargets}),matched:false};
 const scores=new Map(pool.map(topic=>[topic.id,0]));
 for(const hint of intentHints){
  const matchedTerms=hint.terms.filter(term=>query.includes(normalize(term)));
  if(!matchedTerms.length)continue;
  const specific=matchedTerms.some(term=>term.length>=5);
  const score=specific?7+Math.min(1,Math.max(...matchedTerms.map(term=>term.length))/24):2;
  for(const id of hint.ids)if(scores.has(id))scores.set(id,scores.get(id)+score);
 }
 const preferredTerms=goalHints[goal]||[];
 const goalMatches=preferredTerms.some(term=>query.includes(normalize(term)));
 const ranked=pool.map(topic=>{
  let score=scores.get(topic.id)||0;
  if(goalMatches&&topic.goal===goal)score+=1;
  const englishWords=query.match(/[a-z0-9]+/g)||[];
  const catalogWords=normalize(`${topic.title} ${topic.scenario} ${topic.opener}`).match(/[a-z0-9]+/g)||[];
  for(const word of englishWords)if(word.length>3&&catalogWords.includes(word))score+=1.5;
  return {topic,score};
 }).filter(item=>item.score>0);
 if(!ranked.length)return {topic:selectNextTopic({level,goal,history,dueTargets}),matched:false};
 ranked.sort((a,b)=>b.score-a.score||historyCount(history,a.topic.id)-historyCount(history,b.topic.id)||Number(b.topic.goal===goal)-Number(a.topic.goal===goal)||a.topic.id.localeCompare(b.topic.id));
 return {topic:ranked[0].topic,matched:true};
}
