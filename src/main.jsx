import React,{useEffect,useMemo,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {createClient} from '@supabase/supabase-js';
import {CATALOG,selectNextTopic} from './lib/curriculum.mjs';
import {sessionSummary} from './lib/evidence.mjs';
import {startRealtime} from './lib/realtime.mjs';
import './style.css';

const url=import.meta.env.VITE_SUPABASE_URL,key=import.meta.env.VITE_SUPABASE_ANON_KEY;
const db=url&&key?createClient(url,key):null;
const goals={daily:'Everyday life',work:'Work & career',travel:'Travel',social:'People & culture',academic:'Ideas & debate'};
const labels={idle:'Ready to speak',connecting:'Connecting audio',ready:'Live conversation',listening:'Listening',thinking:'Preparing a reply',speaking:'Speaking'};
const defaultProfile={level:'B1',goal:'daily',display_name:''};
const time=t=>new Date(t).toLocaleDateString('ko-KR',{month:'short',day:'numeric'});

function App(){
 const [session,setSession]=useState(null),[profile,setProfile]=useState(defaultProfile),[history,setHistory]=useState([]),[targets,setTargets]=useState([]),[allTurns,setAllTurns]=useState([]);
 const [tab,setTab]=useState('practice'),[topicId,setTopicId]=useState(''),[liveState,setLiveState]=useState('idle'),[currentId,setCurrentId]=useState(null),[messages,setMessages]=useState([]),[feedbacks,setFeedbacks]=useState([]);
 const [email,setEmail]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[loading,setLoading]=useState(Boolean(db));
 const audio=useRef(null),realtime=useRef(null),sessionId=useRef(null),currentUser=useRef(null),generation=useRef(0);
 const preview=Boolean(session?.preview);
 const level=profile.level||'B1';
 const dueTargets=targets.filter(t=>!t.completed_at&&new Date(t.due_at).getTime()<=Date.now());
 const recommended=useMemo(()=>selectNextTopic({level,goal:profile.goal,history,dueTargets}),[level,profile.goal,history,targets]);
 const topic=CATALOG.find(t=>t.id===topicId&&t.level===level)||recommended;
 const levelTopics=CATALOG.filter(t=>t.level===level);
 const summary=sessionSummary(feedbacks);

 async function loadUser(user){
  if(!db||!user)return;
  const [p,h,t,turns]=await Promise.all([
   db.from('learner_profiles').select('level,goal,display_name').eq('user_id',user.id).maybeSingle(),
   db.from('practice_sessions').select('id,topic_id,status,started_at,ended_at').eq('user_id',user.id).order('started_at',{ascending:false}).limit(30),
   db.from('review_targets').select('id,topic_id,practice_text,due_at,completed_at').eq('user_id',user.id).order('due_at',{ascending:true}).limit(50),
   db.from('practice_turns').select('id,session_id,user_transcript,feedback,created_at').eq('user_id',user.id).order('created_at',{ascending:false}).limit(100)
  ]);
  const problem=[p,h,t,turns].find(x=>x.error);if(problem){setNotice(`학습 기록을 불러오지 못했습니다: ${problem.error.message}`);return;}
  setProfile(p.data||defaultProfile);setHistory(h.data||[]);setTargets(t.data||[]);setAllTurns(turns.data||[]);
 }
 useEffect(()=>{
  if(!db){setLoading(false);return;}
  let mounted=true;
  db.auth.getSession().then(async({data,error})=>{if(!mounted)return;if(error)setNotice(error.message);setSession(data.session);currentUser.current=data.session?.user||null;if(data.session)await loadUser(data.session.user);setLoading(false);});
  const {data:{subscription}}=db.auth.onAuthStateChange((_event,next)=>{if(!mounted)return;setSession(next);currentUser.current=next?.user||null;if(!next){realtime.current?.stop();realtime.current=null;setLiveState('idle');setHistory([]);setTargets([]);setAllTurns([]);setProfile(defaultProfile);}else setTimeout(()=>loadUser(next.user),0);});
  return ()=>{mounted=false;subscription.unsubscribe();realtime.current?.stop();};
 },[]);
 useEffect(()=>{const hidden=()=>{if(document.hidden&&realtime.current)endPractice('interrupted');};document.addEventListener('visibilitychange',hidden);return ()=>document.removeEventListener('visibilitychange',hidden);},[]);

 async function signIn(event){event.preventDefault();if(!db)return;setBusy(true);setNotice('');try{const {error}=await db.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin}});if(error)throw error;setNotice('로그인 링크를 이메일로 보냈습니다. 같은 브라우저에서 열어 주세요.');}catch(error){setNotice(error.message);}finally{setBusy(false);}}
 async function saveProfile(next){if(!db||!session||preview)return;setBusy(true);const {error}=await db.from('learner_profiles').upsert({user_id:session.user.id,...next,updated_at:new Date().toISOString()});setBusy(false);if(error)setNotice(error.message);else{setProfile(next);setTopicId('');setNotice('학습 목표를 저장했습니다.');}}
 async function endPractice(status='completed'){
  const id=sessionId.current;generation.current++;realtime.current?.stop();realtime.current=null;sessionId.current=null;setLiveState('idle');setCurrentId(null);
  if(id&&db){const {error}=await db.from('practice_sessions').update({status,ended_at:new Date().toISOString()}).eq('id',id);if(error)setNotice(error.message);if(currentUser.current)await loadUser(currentUser.current);}
 }
 async function handleTurn(turn,id,epoch){
  if(epoch!==generation.current||!sessionId.current)return;
  setMessages(items=>[...items,{role:'user',text:turn.transcript,id:turn.eventId}]);
  try{
   const {data:{session:current}}=await db.auth.getSession();if(!current?.access_token)throw Error('로그인이 만료되었습니다.');
   const response=await fetch('/api/feedback',{method:'POST',headers:{Authorization:`Bearer ${current.access_token}`,'Content-Type':'application/json'},body:JSON.stringify({sessionId:id,eventId:turn.eventId,transcript:turn.transcript,assistantTranscript:'',durationMs:turn.durationMs})});
   const result=await response.json();if(!response.ok)throw Error(result.error||'피드백을 받지 못했습니다.');
   if(epoch!==generation.current)return;
   setFeedbacks(items=>[...items,{id:result.turn.id,transcript:turn.transcript,...result.turn.feedback,timing:result.turn.timing}]);
  }catch(error){if(epoch===generation.current)setNotice(`대화는 계속됩니다. 피드백 저장 실패: ${error.message}`);}
 }
 async function beginPractice(){
  if(!db||!session||preview||busy||realtime.current)return;
  setBusy(true);setNotice('');setMessages([]);setFeedbacks([]);const epoch=++generation.current;
  try{
   const {data,error}=await db.from('practice_sessions').insert({user_id:session.user.id,topic_id:topic.id,mode:'conversation'}).select('id').single();
   if(error)throw error;sessionId.current=data.id;setCurrentId(data.id);
   const {data:{session:current}}=await db.auth.getSession();if(!current?.access_token)throw Error('로그인이 만료되었습니다.');
   const connection=await startRealtime({topicId:topic.id,accessToken:current.access_token,audioElement:audio.current,onTurn:turn=>handleTurn(turn,data.id,epoch),onReply:text=>{if(epoch===generation.current)setMessages(items=>[...items,{role:'assistant',text,id:crypto.randomUUID()}]);},onState:state=>{if(epoch===generation.current){setLiveState(state);if(state==='idle'&&realtime.current)endPractice('interrupted');}},onError:message=>{if(epoch===generation.current)setNotice(message);}});
   if(epoch!==generation.current){connection.stop();return;}realtime.current=connection;
  }catch(error){setNotice(error.message||'실시간 대화를 시작하지 못했습니다.');if(sessionId.current)await endPractice('failed');}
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
  <aside className="sidebar"><a className="brand" href="#top"><span className="brand-mark">N<span>·</span></span><span>TO BE A<br/><strong>NATIVE SPEAKER</strong><small>ENGLISH SPEAKING STUDIO</small></span></a><nav aria-label="주요 메뉴"><button aria-current={tab==='practice'?'page':undefined} onClick={()=>setTab('practice')}><span>01</span> Speaking studio</button><button aria-current={tab==='progress'?'page':undefined} onClick={()=>setTab('progress')}><span>02</span> My progress</button><button aria-current={tab==='curriculum'?'page':undefined} onClick={()=>setTab('curriculum')}><span>03</span> Curriculum</button></nav><div className="sidebar-bottom"><span className="online-dot"/> PRACTICE WITH PURPOSE<p>한 문장씩, 더 자연스럽게.</p></div></aside>
  <div className="main-wrap" id="top"><header className="topbar"><span>PERSONAL SPEAKING LAB <b>/</b> {tab.toUpperCase()}</span><div>{session?<><span className="signed-in">{session.user.email}</span><button onClick={()=>preview?setSession(null):db.auth.signOut()}>{preview?'미리보기 종료':'로그아웃'}</button></>:<span className="signed-in">PRIVATE LEARNING SPACE</span>}</div></header>
   <main>
    {tab==='practice'&&<><section className="hero"><div><p className="eyebrow">SPEAK NATURALLY · LEARN DELIBERATELY</p><h1>Your voice is<br/><em>the way forward.</em></h1><p>영어를 더 많이 말하고, 매 대화에서 하나씩 배우세요. 주제는 수준과 복습 목표에 맞춰 추천합니다.</p><div className="hero-actions"><a href="#studio" className="hero-cta">오늘의 대화 시작 <span>↗</span></a><span>15분 이내 집중 연습</span></div></div><div className="hero-art" aria-hidden="true"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="sound-wave"><i/><i/><i/><i/><i/><i/><i/></div><span>VOICE<br/>→ GROWTH</span></div></section>
      <div className="content-grid"><div className="primary-column"><section className="panel session-panel" id="studio"><div className="section-top"><span className="eyebrow">THE SPEAKING STUDIO</span><span className={`status-pill ${liveState==='idle'?'':'live'}`}><i/>{labels[liveState]||liveState}</span></div><h2>Today's conversation</h2><p className="section-description">첫 질문을 듣고 영어로 답해 보세요. 대화가 이어지는 동안 문장 피드백은 조용히 기록됩니다.</p><div className="topic-card"><div><span>RECOMMENDED FOR {level}</span><h3>{topic.title}</h3><p>{topic.scenario}</p></div><span className="topic-number">{String(levelTopics.indexOf(topic)+1).padStart(2,'0')} / 03</span></div><label className="topic-picker">다른 주제 선택 <select value={topic.id} disabled={liveState!=='idle'||busy} onChange={e=>setTopicId(e.target.value)}>{levelTopics.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</select></label><div className="session-actions"><button className="primary-button" disabled={!session||preview||busy||loading} onClick={()=>liveState==='idle'?beginPractice():endPractice()}>{busy?'연결 중…':liveState==='idle'?'마이크 켜고 대화 시작':'대화 종료'} <span>↗</span></button><span>{preview?'미리보기에서는 마이크와 DB를 사용하지 않습니다':'음성은 기본적으로 저장하지 않습니다'}</span></div><audio ref={audio} playsInline/>{currentId&&<small className="session-id">SESSION {currentId.slice(0,8)}</small>}</section>
      {(messages.length>0||feedbacks.length>0)&&<section className="panel transcript-panel"><div className="section-top"><span className="eyebrow">LIVE TRANSCRIPT</span><span>{messages.filter(m=>m.role==='user').length} learner turns</span></div><h2>Conversation notes</h2><div className="transcript" role="log" aria-label="대화 기록">{messages.map(m=><div key={m.id} className={`transcript-line ${m.role}`}><b>{m.role==='user'?'YOU':'COACH'}</b><p>{m.text}</p></div>)}</div>{feedbacks.map((f,i)=><div className="feedback-card" key={f.id||i}><span>FEEDBACK {String(i+1).padStart(2,'0')} · {f.confidence.toUpperCase()} CONFIDENCE</span><p className="rewrite">“{f.better_sentence||f.transcript}”</p><div className="feedback-grid">{['grammar','vocabulary','coherence'].map(k=><p key={k}><b>{k.toUpperCase()} · {f[k].rating}/5</b><br/>{f[k].note}</p>)}</div><p><b>Next practice:</b> {f.next_prompt}</p><button onClick={()=>addReview(f)}>복습 목록에 추가 ↗</button></div>)}</section>}
      {summary.status==='practice_estimate'&&liveState==='idle'&&<section className="panel summary-panel"><span className="eyebrow">SESSION REVIEW</span><h2>이번 대화의 연습 기록</h2><p>문장에 근거한 연습용 추정치입니다. 공인 시험 등급이 아닙니다.</p><div className="score-row">{Object.entries(summary.dimensions).map(([k,v])=><div key={k}><b>{v}<small>/5</small></b><span>{k}</span></div>)}</div></section>}
     </div><div className="secondary-column"><section className="panel goal-panel"><div className="section-top"><span className="eyebrow">YOUR LEARNING PATH</span><span>01 / 03</span></div><h2>Make it yours.</h2><p>목표를 고르면 관련 상황을 먼저 추천합니다.</p><div className="level-row"><span>현재 수준</span><strong>{level}</strong></div><div className="level-row"><span>집중 목표</span><strong>{goals[profile.goal]||'Everyday life'}</strong></div><button onClick={()=>setTab('curriculum')}>수준과 목표 조정 ↗</button></section><section className="panel review-panel"><span className="eyebrow">NEXT UP</span><h2>복습할 문장</h2>{dueTargets.length?dueTargets.slice(0,3).map(t=><div key={t.id} className="review-item"><p>{t.practice_text}</p><button onClick={()=>completeReview(t.id)}>완료 표시</button></div>):<p className="empty-note">복습 예정 항목이 없습니다. 대화 후 다시 써 보고 싶은 질문을 저장하세요.</p>}</section><section className="method-note"><span>OUR APPROACH</span><p>말하기를 방해하지 않는 피드백.<br/>확인 가능한 근거.<br/>다음 대화로 이어지는 연습.</p></section></div></div></>}
    {tab==='progress'&&<section className="page-panel"><p className="eyebrow">MY PROGRESS</p><h1>Practice leaves<br/><em>a trail.</em></h1><p>실제로 저장된 대화만 표시합니다. 아직 충분한 근거가 없으면 점수를 만들지 않습니다.</p><div className="metrics"><div><b>{history.filter(h=>h.status==='completed').length}</b><span>완료한 대화</span></div><div><b>{allTurns.length}</b><span>평가된 발화</span></div><div><b>{dueTargets.length}</b><span>복습할 질문</span></div></div><div className="history-grid"><section className="panel"><h2>Recent sessions</h2>{history.length?history.slice(0,10).map(h=><div key={h.id} className="history-row"><span>{CATALOG.find(t=>t.id===h.topic_id)?.title||h.topic_id}</span><small>{time(h.started_at)} · {h.status}</small></div>):<p className="empty-note">첫 대화를 시작하면 기록이 쌓입니다.</p>}</section><section className="panel"><h2>What you said</h2>{recentTurns.length?recentTurns.map(t=><div key={t.id} className="history-row"><span>“{t.user_transcript}”</span><small>{time(t.created_at)} · {t.feedback?.confidence||'unrated'}</small></div>):<p className="empty-note">평가된 발화가 아직 없습니다.</p>}</section></div></section>}
    {tab==='curriculum'&&<section className="page-panel"><p className="eyebrow">THE CURRICULUM</p><h1>Learn with<br/><em>direction.</em></h1><p>CEFR의 말하기·상호작용 기술을 참고한 연습 과제입니다. 여기서 선택한 수준은 자기 선택값이며 공식 판정이 아닙니다.</p><div className="panel preferences"><h2>나의 연습 설정</h2><div className="preference-grid"><label>수준<select value={level} onChange={e=>setProfile(p=>({...p,level:e.target.value}))}>{['A1','A2','B1','B2'].map(x=><option key={x}>{x}</option>)}</select></label><label>목표<select value={profile.goal} onChange={e=>setProfile(p=>({...p,goal:e.target.value}))}>{Object.entries(goals).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label></div><button className="primary-button" disabled={!session||preview||busy} onClick={()=>saveProfile(profile)}>설정 저장</button></div><div className="curriculum-grid">{CATALOG.filter(t=>t.level===level).map(t=><article key={t.id} className="panel"><span className="eyebrow">{t.level} · {goals[t.goal]}</span><h2>{t.title}</h2><p>{t.canDo}</p><button onClick={()=>{setTopicId(t.id);setTab('practice');}}>이 주제로 연습 ↗</button></article>)}</div></section>}
   </main><footer><span>TO BE A NATIVE SPEAKER</span><span>Practice is personal. Progress needs evidence.</span></footer></div>
   {!session&&!loading&&<div className="auth-backdrop"><section className="auth-card" role="dialog" aria-label="학습 공간 로그인"><span className="eyebrow">YOUR PRIVATE LEARNING SPACE</span><h2>Start speaking<br/><em>with intention.</em></h2>{db?<><p>이메일 링크로 로그인하면 연습 기록과 복습 목표를 본인 계정에 저장합니다.</p><form onSubmit={signIn}><label htmlFor="email">EMAIL ADDRESS</label><input id="email" type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/><button disabled={busy}>로그인 링크 받기 ↗</button></form></>:<p>새 학습 DB 연결 설정이 아직 없습니다. 사이트 미리보기만 가능합니다. 배포 환경에 별도 Supabase 프로젝트를 연결하면 로그인을 시작할 수 있습니다.</p>}{notice&&<p role="status">{notice}</p>}<button className="preview-link" onClick={()=>setSession({preview:true,user:{id:'preview',email:'미리보기'}})}>화면 미리보기</button></section></div>}
   {notice&&session&&<div className="toast" role="status"><span>{notice}</span><button aria-label="알림 닫기" onClick={()=>setNotice('')}>×</button></div>}
 </div>;
}
createRoot(document.getElementById('root')).render(<App/>);
