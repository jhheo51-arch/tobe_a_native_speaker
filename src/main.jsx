import React,{useEffect,useMemo,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {createClient} from '@supabase/supabase-js';
import {CATALOG,selectNextTopic} from './lib/curriculum.mjs';
import {recommendTopicFromText} from './lib/topic-recommendation.mjs';
import {PRACTICE_SECONDS} from './lib/daily-report.mjs';
import {startRealtime} from './lib/realtime.mjs';
import {safeSessionEndTime} from './lib/session-time.mjs';
import ToeicSpeaking from './ToeicSpeaking.jsx';
import Shadowing from './Shadowing.jsx';
import './style.css';
import './ui-polish.css';

const url=import.meta.env.VITE_SUPABASE_URL,key=import.meta.env.VITE_SUPABASE_ANON_KEY;
const db=url&&key?createClient(url,key):null;
const goals={daily:'Everyday life',work:'Work & career',travel:'Travel',social:'People & culture',academic:'Ideas & debate'};
const labels={idle:'Ready to speak',connecting:'Connecting audio',ready:'Live conversation',listening:'Listening',thinking:'Preparing a reply',speaking:'Speaking'};
const defaultProfile={level:'B1',goal:'daily',display_name:''};
const time=t=>new Date(t).toLocaleDateString('ko-KR',{month:'short',day:'numeric'});

function App(){
 const [session,setSession]=useState(null),[profile,setProfile]=useState(defaultProfile),[history,setHistory]=useState([]),[targets,setTargets]=useState([]),[allTurns,setAllTurns]=useState([]);
 const [tab,setTab]=useState('practice'),[topicId,setTopicId]=useState(''),[liveState,setLiveState]=useState('idle'),[currentId,setCurrentId]=useState(null),[messages,setMessages]=useState([]),[dailyReport,setDailyReport]=useState(null),[reportBusy,setReportBusy]=useState(false),[startedAt,setStartedAt]=useState(null),[remaining,setRemaining]=useState(PRACTICE_SECONDS);
 const [email,setEmail]=useState(''),[notice,setNotice]=useState(''),[topicPrompt,setTopicPrompt]=useState(''),[topicNotice,setTopicNotice]=useState(''),[busy,setBusy]=useState(false),[loading,setLoading]=useState(Boolean(db));
 const [toeicReport,setToeicReport]=useState(null),[toeicReportBusy,setToeicReportBusy]=useState(false);
 const audio=useRef(null),realtime=useRef(null),sessionId=useRef(null),sessionStartedAt=useRef(null),currentUser=useRef(null),generation=useRef(0),pendingFeedback=useRef(new Set()),currentMode=useRef('conversation'),toeicQuestion=useRef(null);
 const preview=Boolean(session?.preview);
 const level=profile.level||'B1';
 const dueTargets=targets.filter(t=>!t.completed_at&&new Date(t.due_at).getTime()<=Date.now());
 const recommended=useMemo(()=>selectNextTopic({level,goal:profile.goal,history,dueTargets}),[level,profile.goal,history,targets]);
 const topic=CATALOG.find(t=>t.id===topicId&&t.level===level)||recommended;
 const levelTopics=CATALOG.filter(t=>t.level===level);

 async function loadUser(user){
  if(!db||!user)return;
  const [p,h,t,turns]=await Promise.all([
   db.from('learner_profiles').select('level,goal,display_name').eq('user_id',user.id).maybeSingle(),
   db.from('practice_sessions').select('id,topic_id,mode,status,started_at,ended_at,daily_report').eq('user_id',user.id).order('started_at',{ascending:false}).limit(30),
   db.from('review_targets').select('id,topic_id,practice_text,due_at,completed_at').eq('user_id',user.id).order('due_at',{ascending:true}).limit(50),
   db.from('practice_turns').select('id,session_id,user_transcript,feedback,created_at').eq('user_id',user.id).order('created_at',{ascending:false}).limit(100)
  ]);
  const problem=[p,h,t,turns].find(x=>x.error);if(problem){setNotice(`학습 기록을 불러오지 못했습니다: ${problem.error.message}`);return;}
  setProfile(p.data||defaultProfile);setHistory(h.data||[]);setTargets(t.data||[]);setAllTurns(turns.data||[]);if(!sessionId.current){setDailyReport(h.data?.find(s=>s.mode!=='toeic')?.daily_report||null);setToeicReport(h.data?.find(s=>s.mode==='toeic')?.daily_report||null);}
 }
 useEffect(()=>{
  if(!db){setLoading(false);return;}
  let mounted=true;
  db.auth.getSession().then(async({data,error})=>{if(!mounted)return;if(error)setNotice(error.message);setSession(data.session);currentUser.current=data.session?.user||null;if(data.session)await loadUser(data.session.user);setLoading(false);});
  const {data:{subscription}}=db.auth.onAuthStateChange((_event,next)=>{if(!mounted)return;setSession(next);currentUser.current=next?.user||null;if(!next){realtime.current?.stop();realtime.current=null;sessionId.current=null;setLiveState('idle');setStartedAt(null);setCurrentId(null);setMessages([]);setDailyReport(null);setToeicReport(null);setHistory([]);setTargets([]);setAllTurns([]);setProfile(defaultProfile);}else setTimeout(()=>loadUser(next.user),0);});
  return ()=>{mounted=false;subscription.unsubscribe();realtime.current?.stop();};
 },[]);
 useEffect(()=>{const hidden=()=>{if(document.hidden&&realtime.current)endPractice('interrupted');};document.addEventListener('visibilitychange',hidden);return ()=>document.removeEventListener('visibilitychange',hidden);},[]);
 useEffect(()=>{if(!startedAt)return;const tick=()=>setRemaining(Math.max(0,PRACTICE_SECONDS-Math.floor((Date.now()-startedAt)/1000)));tick();const timer=setInterval(tick,1000);return ()=>clearInterval(timer);},[startedAt]);

 async function signIn(event){event.preventDefault();if(!db)return;setBusy(true);setNotice('');try{const {error}=await db.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin}});if(error)throw error;setNotice('로그인 링크를 이메일로 보냈습니다. 같은 브라우저에서 열어 주세요.');}catch(error){setNotice(error.message);}finally{setBusy(false);}}
 function handleTopicPrompt(event){event.preventDefault();const result=recommendTopicFromText({text:topicPrompt,level,goal:profile.goal,history,dueTargets});setTopicId(result.topic.id);setTopicNotice(result.matched?`“${topicPrompt.trim()}”에 맞는 주제를 추천했어요.`:`입력과 딱 맞는 주제는 없어서 오늘의 학습 경로에서 골랐어요.`);}
 async function saveProfile(next){if(!db||!session||preview)return;setBusy(true);const {error}=await db.from('learner_profiles').upsert({user_id:session.user.id,...next,updated_at:new Date().toISOString()});setBusy(false);if(error)setNotice(error.message);else{setProfile(next);setTopicId('');setNotice('학습 목표를 저장했습니다.');}}
 async function generateReport(id,mode=currentMode.current){
  if(!db||!id)return;if(mode==='toeic')setToeicReportBusy(true);else setReportBusy(true);
  try{const {data:{session:current}}=await db.auth.getSession();if(!current?.access_token)throw Error('로그인이 만료되었습니다.');
   const response=await fetch(mode==='toeic'?'/api/toeic-report':'/api/daily-report',{method:'POST',headers:{Authorization:`Bearer ${current.access_token}`,'Content-Type':'application/json'},body:JSON.stringify({sessionId:id})});
   const result=await response.json();if(!response.ok)throw Error(result.error||'오늘의 리포트를 만들지 못했습니다.');if(mode==='toeic')setToeicReport(result.report);else setDailyReport(result.report);
   if(currentUser.current)await loadUser(currentUser.current);
  }catch(error){setNotice(error.message);}finally{if(mode==='toeic')setToeicReportBusy(false);else setReportBusy(false);}
 }
 async function endPractice(status='completed'){
  const id=sessionId.current;if(!id)return;const mode=currentMode.current,databaseStartedAt=sessionStartedAt.current;generation.current++;sessionId.current=null;sessionStartedAt.current=null;
  const connection=realtime.current;realtime.current=null;connection?.stop();setLiveState('idle');setStartedAt(null);
  await Promise.allSettled([...pendingFeedback.current]);
  if(id&&db){const {error}=await db.from('practice_sessions').update({status,ended_at:safeSessionEndTime(databaseStartedAt)}).eq('id',id);if(error)setNotice(error.message);else if(status==='completed')await generateReport(id,mode);if(currentUser.current)await loadUser(currentUser.current);}
 }
 async function handleTurn(turn,id,epoch){
  if(epoch!==generation.current||!sessionId.current)return;
  setMessages(items=>[...items,{role:'user',text:turn.transcript,id:turn.eventId,question:currentMode.current==='toeic'?toeicQuestion.current:null}]);
  try{
   const {data:{session:current}}=await db.auth.getSession();if(!current?.access_token)throw Error('로그인이 만료되었습니다.');
   const payload={sessionId:id,eventId:turn.eventId,transcript:turn.transcript,durationMs:turn.durationMs};if(currentMode.current==='toeic')payload.taskNumber=toeicQuestion.current;
   const response=await fetch('/api/turn',{method:'POST',headers:{Authorization:`Bearer ${current.access_token}`,'Content-Type':'application/json'},body:JSON.stringify(payload)});
   const result=await response.json();if(!response.ok)throw Error(result.error||'발화를 저장하지 못했습니다.');
  }catch(error){if(epoch===generation.current)setNotice(`대화는 계속됩니다. 발화 저장 실패: ${error.message}`);}
 }
 async function beginPractice(){
  if(!db||!session||preview||busy||realtime.current)return;
  setBusy(true);setNotice('');setMessages([]);setDailyReport(null);currentMode.current='conversation';const epoch=++generation.current;
  try{
   const {data,error}=await db.from('practice_sessions').insert({user_id:session.user.id,topic_id:topic.id,mode:'conversation'}).select('id,started_at').single();
   if(error)throw error;sessionId.current=data.id;sessionStartedAt.current=data.started_at;setCurrentId(data.id);
   const {data:{session:current}}=await db.auth.getSession();if(!current?.access_token)throw Error('로그인이 만료되었습니다.');
   const connection=await startRealtime({topicId:topic.id,accessToken:current.access_token,audioElement:audio.current,onTurn:turn=>{const pending=handleTurn(turn,data.id,epoch);pendingFeedback.current.add(pending);pending.finally(()=>pendingFeedback.current.delete(pending));},onReply:text=>{if(epoch===generation.current)setMessages(items=>[...items,{role:'assistant',text,id:crypto.randomUUID()}]);},onState:state=>{if(epoch===generation.current){setLiveState(state);if(state==='idle'&&realtime.current)endPractice('interrupted');}},onError:message=>{if(epoch===generation.current)setNotice(message);},onLimit:()=>endPractice('completed')});
   if(epoch!==generation.current){connection.stop();return;}realtime.current=connection;setStartedAt(Date.now());
  }catch(error){setNotice(error.message||'실시간 대화를 시작하지 못했습니다.');if(sessionId.current)await endPractice('failed');}
  finally{setBusy(false);}
 }
 async function beginToeic(){
  if(!db||!session||preview||busy||realtime.current)return false;
  setBusy(true);setNotice('');setMessages([]);setToeicReport(null);currentMode.current='toeic';toeicQuestion.current=1;const epoch=++generation.current;
  try{
   const {data,error}=await db.from('practice_sessions').insert({user_id:session.user.id,topic_id:'toeic-speaking',mode:'toeic'}).select('id,started_at').single();if(error)throw error;sessionId.current=data.id;sessionStartedAt.current=data.started_at;setCurrentId(data.id);
   const {data:{session:current}}=await db.auth.getSession();if(!current?.access_token)throw Error('로그인이 만료되었습니다.');
   const connection=await startRealtime({topicId:'toeic-speaking',mode:'toeic',accessToken:current.access_token,audioElement:audio.current,onTurn:turn=>{const pending=handleTurn(turn,data.id,epoch);pendingFeedback.current.add(pending);pending.finally(()=>pendingFeedback.current.delete(pending));},onState:state=>{if(epoch===generation.current){setLiveState(state);if(state==='idle'&&realtime.current)endPractice('interrupted');}},onError:message=>{if(epoch===generation.current)setNotice(message);}});
   if(epoch!==generation.current){connection.stop();return false;}realtime.current=connection;setStartedAt(Date.now());return true;
  }catch(error){setNotice(error.message||'TOEIC Speaking 음성 세션을 시작하지 못했습니다.');if(sessionId.current)await endPractice('failed');return false;}
  finally{setBusy(false);}
 }
 async function addReview(item){
  if(!session||preview||!item?.next_prompt)return;
  const due=new Date();due.setDate(due.getDate()+2);
  const {data,error}=await db.from('review_targets').insert({user_id:session.user.id,source_turn_id:item.id,topic_id:topic.id,practice_text:item.next_prompt,due_at:due.toISOString()}).select('id,topic_id,practice_text,due_at,completed_at').single();
  if(error)setNotice(error.message);else{setTargets(items=>[...items,data]);setNotice('이틀 뒤 복습할 질문으로 저장했습니다.');}
 }
 async function completeReview(id){const {error}=await db.from('review_targets').update({completed_at:new Date().toISOString()}).eq('id',id);if(error)setNotice(error.message);else setTargets(items=>items.map(t=>t.id===id?{...t,completed_at:new Date().toISOString()}:t));}
 const recentTurns=allTurns.slice(0,5);
 return <div className="app-shell">
   <aside className="sidebar"><a className="brand" href="#top" aria-label="To Be a Native Speaker 홈"><span className="brand-mark"><img src="/brand-icon.svg" alt=""/></span><span className="brand-copy"><span className="brand-kicker">TO BE A</span><span className="brand-name"><strong>NATIVE</strong><span>SPEAKER</span></span><span className="brand-tagline">Speak · Listen · Grow</span></span></a><nav aria-label="주요 메뉴"><button aria-current={tab==='practice'?'page':undefined} onClick={()=>setTab('practice')}><span>01</span> 프리토킹</button><button aria-current={tab==='toeic'?'page':undefined} onClick={()=>setTab('toeic')}><span>02</span> TOEIC Speaking</button><button aria-current={tab==='shadowing'?'page':undefined} onClick={()=>setTab('shadowing')}><span>03</span> 섀도잉</button><button aria-current={tab==='progress'?'page':undefined} onClick={()=>setTab('progress')}><span>04</span> 나의 기록</button><button aria-current={tab==='curriculum'?'page':undefined} onClick={()=>setTab('curriculum')}><span>05</span> 학습 설정</button></nav><div className="sidebar-bottom"><span className="online-dot"/> PRACTICE WITH PURPOSE<p>한 문장씩, 더 자연스럽게.</p></div></aside>
  <div className="main-wrap" id="top"><header className="topbar"><span>ENGLISH SPEAKING STUDIO <b>/</b> {tab.toUpperCase()}</span><div>{session?<><span className="signed-in">{session.user.email}</span><button onClick={()=>preview?setSession(null):db.auth.signOut()}>{preview?'미리보기 종료':'로그아웃'}</button></>:<span className="signed-in">PRIVATE LEARNING SPACE</span>}</div></header>
   <main>
    {tab==='practice'&&<><section className="hero"><div><p className="eyebrow">TODAY'S 30-MINUTE FREE TALK</p><h1>Just talk.<br/><em>Grow from it.</em></h1><p>에이전트가 오늘의 대화 주제를 골라드려요. 30분 동안 편하게 영어로 이야기하고, 마친 뒤 실제 대화를 바탕으로 오늘의 리포트를 받아보세요.</p><div className="hero-actions"><a href="#studio" className="hero-cta">오늘의 대화 보기 <span>↗</span></a><span>시험 형식 없이, 한 주제로 자유롭게</span></div></div><div className="hero-art" aria-hidden="true"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="sound-wave"><i/><i/><i/><i/><i/><i/><i/></div><span>YOUR DAILY<br/>SPEAKING SPACE</span></div></section>
      <div className="content-grid"><div className="primary-column"><section className="panel session-panel" id="studio"><div className="section-top"><span className="eyebrow">오늘의 프리토킹</span><span className={`status-pill ${liveState==='idle'?'':'live'}`}><i/>{labels[liveState]||liveState}</span></div><h2>오늘은 이 이야기로 시작해요</h2><p className="section-description">정해진 시험 파트나 대화 중 채점은 없어요. 에이전트가 질문을 건네면 편하게 이어서 이야기하세요.</p><div className="topic-card"><div><span>에이전트 추천 주제 · {level}</span><h3>{topic.title}</h3><p>{topic.scenario}</p></div><span className="topic-number">{String(levelTopics.indexOf(topic)+1).padStart(2,'0')} / {String(levelTopics.length).padStart(2,'0')}</span></div><label className="topic-picker">목록에서 고르기 <select aria-label="오늘의 대화 주제" value={topic.id} disabled={liveState!=='idle'||busy} onChange={e=>{setTopicId(e.target.value);setTopicNotice('');}}>{levelTopics.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</select></label><form className="topic-recommender" onSubmit={handleTopicPrompt}><label htmlFor="topic-prompt">원하는 주제나 상황을 편하게 적어 주세요</label><div><input id="topic-prompt" value={topicPrompt} onChange={e=>setTopicPrompt(e.target.value)} placeholder="예: 회사 회의에서 내 의견을 자연스럽게 말하고 싶어" disabled={liveState!=='idle'||busy} maxLength={240}/><button type="submit" disabled={!topicPrompt.trim()||liveState!=='idle'||busy}>주제 추천 <span>↗</span></button></div><small>한국어나 영어로 써도 돼요. 현재 {level} 수준의 연습 주제에서 골라드려요.</small>{topicNotice&&<p aria-live="polite">{topicNotice}</p>}</form><div className="conversation-clock"><span>프리토킹 남은 시간</span><strong aria-live="off">{String(Math.floor(remaining/60)).padStart(2,'0')}:{String(remaining%60).padStart(2,'0')}</strong><small>30분이 지나면 자동으로 마무리돼요</small></div><div className="session-actions"><button className="primary-button" disabled={!session||preview||busy||loading||reportBusy} onClick={()=>liveState==='idle'?beginPractice():endPractice()}>{busy?'연결 중…':liveState==='idle'?'마이크 켜고 대화 시작':'대화 마치기'} <span>↗</span></button><span>{preview?'미리보기에서는 마이크와 DB를 사용하지 않습니다':'음성 파일은 저장하지 않으며, 대화 전사는 리포트와 학습 기록에 저장됩니다.'}</span></div>{currentId&&<small className="session-id">SESSION {currentId.slice(0,8)}</small>}</section>
      {messages.length>0&&<section className="panel transcript-panel"><div className="section-top"><span className="eyebrow">CONVERSATION NOTES</span><span>{messages.filter(m=>m.role==='user').length} learner turns</span></div><h2>대화 기록</h2><div className="transcript" role="log" aria-label="대화 기록">{messages.map(m=><div key={m.id} className={`transcript-line ${m.role}`}><b>{m.role==='user'?'YOU':'COACH'}</b><p>{m.text}</p></div>)}</div></section>}
      <section className="panel daily-report" id="daily-report"><div className="section-top"><span className="eyebrow">대화가 끝난 뒤</span><span>오늘의 학습 리포트</span></div><h2>오늘의 대화가 실력으로 남도록</h2>{reportBusy?<p className="empty-note">실제 발화를 확인해 리포트를 만드는 중입니다…</p>:dailyReport?<><div className="level-callout"><span>OPIc 유사 잠정 등급</span><strong>{dailyReport.level}</strong><p>{dailyReport.rationale}</p><small>공식 OPIc 성적이 아닙니다. 전사·발화 시간 기준이며 발음과 음성 유창성은 평가하지 않았습니다.</small></div><div className="report-section"><span className="report-index">오늘 바로 써먹기</span><h3>오늘의 문장</h3><blockquote>{dailyReport.today_sentence}</blockquote></div><div className="report-section"><span className="report-index">표현 넓히기</span><h3>오늘의 영단어 5개</h3><div className="word-list">{dailyReport.words.map(w=><div key={w.word}><b>{w.word}</b><span>{w.meaning}</span><small>{w.example}</small></div>)}</div></div><div className="report-section"><span className="report-index">더 자연스럽게 말하기</span><h3>고쳐야 할 문장 3개</h3>{dailyReport.corrections.map((c,i)=><div className="correction" key={i}><span>{String(i+1).padStart(2,'0')}</span><p><del>{c.original}</del><strong>{c.improved}</strong><small>{c.reason}</small></p></div>)}</div></>:<><p className="empty-note">한 번의 프리토킹을 마치면 대화에서 확인된 내용만 골라 정리합니다. 근거가 부족하면 등급을 추정하지 않아요.</p><div className="report-preview" aria-label="대화 후 받을 학습 리포트"><div><b>OPIc 유사 등급</b><span>대화 근거 기반</span></div><div><b>오늘의 문장</b><span>1개</span></div><div><b>영단어</b><span>5개</span></div><div><b>고칠 문장</b><span>3개</span></div></div>{!preview&&liveState==='idle'&&history[0]?.status==='completed'&&!history[0]?.daily_report&&<button className="report-retry" disabled={reportBusy} onClick={()=>generateReport(history[0].id)}>리포트 다시 만들기 ↗</button>}</>}</section>
     </div><div className="secondary-column"><section className="panel goal-panel"><div className="section-top"><span className="eyebrow">YOUR LEARNING PATH</span><span>01 / 03</span></div><h2>Make it yours.</h2><p>목표를 고르면 관련 상황을 먼저 추천합니다.</p><div className="level-row"><span>현재 수준</span><strong>{level}</strong></div><div className="level-row"><span>집중 목표</span><strong>{goals[profile.goal]||'Everyday life'}</strong></div><button onClick={()=>setTab('curriculum')}>수준과 목표 조정 ↗</button></section><section className="panel review-panel"><span className="eyebrow">NEXT UP</span><h2>복습할 문장</h2>{dueTargets.length?dueTargets.slice(0,3).map(t=><div key={t.id} className="review-item"><p>{t.practice_text}</p><button onClick={()=>completeReview(t.id)}>완료 표시</button></div>):<p className="empty-note">복습 예정 항목이 없습니다. 오늘의 리포트에서 문장과 단어를 확인하세요.</p>}</section><section className="method-note"><span>OUR APPROACH</span><p>말하기를 방해하지 않는 피드백.<br/>확인 가능한 근거.<br/>다음 대화로 이어지는 연습.</p></section></div></div></>}
    {tab==='shadowing'&&<Shadowing/>}
    {tab==='toeic'&&<ToeicSpeaking session={session} preview={preview} busy={busy} liveState={liveState} messages={messages} report={toeicReport} reportBusy={toeicReportBusy} onStart={beginToeic} onEnd={()=>endPractice('completed')} onRetry={()=>currentId&&generateReport(currentId,'toeic')} onNewTest={()=>setToeicReport(null)} onQuestionChange={q=>{toeicQuestion.current=q;}}/>}
    {tab==='progress'&&<section className="page-panel"><p className="eyebrow">MY PROGRESS</p><h1>Practice leaves<br/><em>a trail.</em></h1><p>실제로 저장된 대화만 표시합니다. 아직 충분한 근거가 없으면 점수를 만들지 않습니다.</p><div className="metrics"><div><b>{history.filter(h=>h.status==='completed').length}</b><span>완료한 대화</span></div><div><b>{allTurns.length}</b><span>저장된 발화</span></div><div><b>{dueTargets.length}</b><span>복습할 질문</span></div></div><div className="history-grid"><section className="panel"><h2>Recent sessions</h2>{history.length?history.slice(0,10).map(h=><div key={h.id} className="history-row"><span>{CATALOG.find(t=>t.id===h.topic_id)?.title||h.topic_id}</span><small>{time(h.started_at)} · {h.status}</small></div>):<p className="empty-note">첫 대화를 시작하면 기록이 쌓입니다.</p>}</section><section className="panel"><h2>What you said</h2>{recentTurns.length?recentTurns.map(t=><div key={t.id} className="history-row"><span>“{t.user_transcript}”</span><small>{time(t.created_at)} · 전사 저장</small></div>):<p className="empty-note">저장된 발화가 아직 없습니다.</p>}</section></div></section>}
    {tab==='curriculum'&&<section className="page-panel"><p className="eyebrow">THE CURRICULUM</p><h1>Learn with<br/><em>direction.</em></h1><p>CEFR의 말하기·상호작용 기술을 참고한 연습 과제입니다. 여기서 선택한 수준은 자기 선택값이며 공식 판정이 아닙니다.</p><div className="panel preferences"><h2>나의 연습 설정</h2><div className="preference-grid"><label>수준<select value={level} onChange={e=>setProfile(p=>({...p,level:e.target.value}))}>{['A1','A2','B1','B2'].map(x=><option key={x}>{x}</option>)}</select></label><label>목표<select value={profile.goal} onChange={e=>setProfile(p=>({...p,goal:e.target.value}))}>{Object.entries(goals).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label></div><button className="primary-button" disabled={!session||preview||busy} onClick={()=>saveProfile(profile)}>설정 저장</button></div><div className="curriculum-grid">{CATALOG.filter(t=>t.level===level).map(t=><article key={t.id} className="panel"><span className="eyebrow">{t.level} · {goals[t.goal]}</span><h2>{t.title}</h2><p>{t.canDo}</p><button onClick={()=>{setTopicId(t.id);setTab('practice');}}>이 주제로 연습 ↗</button></article>)}</div></section>}
   </main><audio ref={audio} playsInline style={{display:"none"}}/><footer><span>TO BE A NATIVE SPEAKER</span><span>Practice is personal. Progress needs evidence.</span></footer></div>
   {!session&&!loading&&<div className="auth-backdrop"><section className="auth-card" role="dialog" aria-label="학습 공간 로그인"><span className="eyebrow">나만의 영어 스피킹 공간</span><h2>오늘, 영어로<br/><em>편하게 이야기해요.</em></h2>{db?<><p>이메일로 로그인하고 30분 프리토킹을 시작해 보세요. 대화가 끝나면 OPIc 유사 잠정 등급과 오늘의 문장·단어·교정 문장을 받을 수 있어요.</p><form onSubmit={signIn}><label htmlFor="email">이메일 주소</label><input id="email" type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email"/><button disabled={busy}>{busy?'보내는 중…':'로그인 링크 이메일로 받기'} <span>↗</span></button></form><small className="auth-privacy">오디오는 저장하지 않아요. 대화 전사는 리포트와 학습 기록을 위해 계정에 저장됩니다.</small></>:<p>학습 DB 연결 설정이 없어 화면 미리보기만 사용할 수 있습니다.</p>}{notice&&<p role="status">{notice}</p>}<button className="preview-link" onClick={()=>setSession({preview:true,user:{id:'preview',email:'미리보기'}})}>화면 미리보기</button></section></div>}
   {notice&&session&&<div className="toast" role="status"><span>{notice}</span><button aria-label="알림 닫기" onClick={()=>setNotice('')}>×</button></div>}
 </div>;
}
createRoot(document.getElementById('root')).render(<App/>);
