(() => {
 const sh=window.FindShell, q=[["When pressure hits, what do you naturally do first?",["Take control and make a decision.","Check on everybody and keep the group calm.","Step back, think alone, then move.","Analyze what caused the problem.","Focus on the next practical step.","Do something unexpected that changes the whole situation."]],["In a group project, what role do you usually fall into?",["The one giving direction.","The one keeping everyone together.","The one working independently.","The one questioning weak ideas.","The one doing the actual work.","The one bringing a completely different angle."]],["What bothers you the most?",["Weak leadership.","People being selfish or disloyal.","Being forced to follow a crowd.","People not thinking deeply enough.","Laziness and lack of discipline.","Being boxed into labels."]],["How do you prefer to move?",["In front, setting the pace.","With people I trust.","Alone, without too much noise.","Observing first, acting second.","Step by step, day by day.","My own way, even if nobody understands it."]],["What kind of respect matters most to you?",["Being seen as capable and strong.","Being seen as loyal and dependable.","Being left alone and trusted.","Being recognized for insight.","Being respected for consistency.","Being accepted without changing who I am."]],["When people misunderstand you, what is usually the reason?",["They think I am too intense.","They think I am too nice or too forgiving.","They think I am distant.","They think I overthink everything.","They overlook me because I am quiet.","They think I am strange or hard to read."]],["What motivates you the most?",["Winning and proving I can lead.","Protecting the people I care about.","Freedom and independence.","Understanding the truth.","Building something stable.","Breaking limits and expectations."]],["What is your biggest strength?",["Confidence under pressure.","Loyalty and empathy.","Self-reliance.","Awareness and intelligence.","Work ethic.","Originality."]],["What is your shadow side?",["I can become controlling.","I can put others before myself too much.","I can isolate myself.","I can become critical or bitter.","I can get stuck in routine.","I can detach from people completely."]],["What kind of shirt would feel most like you?",["Bold, powerful, impossible to ignore.","Meaningful, loyal, heart-centered.","Quiet, clean, mysterious.","Clever, coded, layered with meaning.","Simple, strong, everyday wearable.","Strange, rare, different from everything else."]],["What kind of challenge would you actually complete?",["A leadership or competition challenge.","A challenge involving helping or supporting someone.","A solo mission or hidden code hunt.","A puzzle, riddle, or decoding challenge.","A consistency challenge over several days.","A creative challenge with no normal rules."]],["Choose the line that hits closest.",["“I was built for pressure.”","“I hold people down.”","“I move better alone.”","“I see what they miss.”","“I build while they talk.”","“I was never meant to fit.”"]]];
 const profiles=[
 ['Alpha','Direction','Control','Pressure reveals position.'],
 ['Beta','Loyalty','Self-sacrifice','The foundation rarely asks for credit.'],
 ['Sigma','Independence','Isolation','The signal still travels, even alone.'],
 ['Gamma','Insight','Overthinking','The decoder sees beneath the design.'],
 ['Delta','Discipline','Routine','Quiet work still makes noise.'],
 ['Omega','Originality','Detachment','The misfit becomes the marker.']];
 const tiebreak=['My position','My people','My freedom','My mind','My stability','My identity'];
 const buttons=document.getElementById('picks'), piece=document.getElementById('piece');
 const share=document.getElementById('result-share'), panel=document.getElementById('result-share-panel');
 const scanURL='https://find0utt.com/pages/personality.html';
 let step=0, phase='intro', scores=[], picks=[], result=null, answers=[];
 let api=null, account=null, season=null, pendingFinish=null, busy=false, version=0;
 const day=d=>new Intl.DateTimeFormat('en-US',{dateStyle:'long',timeZone:'UTC'}).format(new Date(d+'T00:00:00Z'));
 const dateOK=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d));
 const valid=s=>s&&dateOK(s.season_start)&&dateOK(s.next_start)&&typeof s.complete==='boolean'&&
   (s.match_index===null?(!s.complete&&s.result_season===null):(Number.isInteger(s.match_index)&&s.match_index>=0&&s.match_index<profiles.length&&dateOK(s.result_season)&&(!s.complete||s.season_start===s.result_season)));
 function clearAttempt(){
   phase='intro';result=null;pendingFinish=null;answers=[];picks=[];scores=[];step=0;
   buttons.hidden=true;share.hidden=true;panel.hidden=true;piece.hidden=true;
 }
 function signInPrompt(){sh.print('Sign in with a verified email to take one test per season.');sh.link('Sign in or create an account','account.html');}
 function alreadyDone(){sh.print('This season is complete. Next test opens '+day(season.next_start)+' at midnight Eastern. Type 0result to see your match.','info');}
 function install(s){season=s;result=s.match_index;share.hidden=result===null;phase=s.complete?'result':'intro';}
 async function readSeason(announce){
   if(busy)return null;busy=true;
   const v=version;
   try{
     if(!window.FindPlayer?.stored()){if(announce)signInPrompt();return null;}
     if(!api){
       api=await window.FindPlayer.get();
       api.auth.onAuthStateChange((event,session)=>{
         if(event==='SIGNED_OUT'||(account&&session?.user?.id&&session.user.id!==account)){
           version++;account=null;season=null;clearAttempt();busy=false;
           document.getElementById('shell-log').replaceChildren();
           document.getElementById('share-copy').value='';
         }
       });
     }
     const {data,error}=await api.auth.getSession();
     if(v!==version)return null;
     const nextAccount=data?.session?.user?.id;
     if(error)throw error;
     if(!nextAccount){account=null;season=null;clearAttempt();if(announce)signInPrompt();return null;}
     if(account&&account!==nextAccount){clearAttempt();season=null;}
     const response=await api.rpc('find0utt_personality_season');
     if(v!==version)return null;
     if(response.error?.code==='42501'){account=null;season=null;clearAttempt();if(announce)signInPrompt();return null;}
     if(response.error||!valid(response.data))throw response.error||Error('Season unavailable');
     account=nextAccount;
     return response.data;
   }catch{if(v===version&&announce)sh.print('Couldn’t check the current season. Try 0start again.','error');return null;}
   finally{if(v===version)busy=false;}
 }
 async function begin(restart=false){
   if(busy)return;
   if(pendingFinish){sh.print('Your answers are ready. Type 0retry to save your result.');return;}
   if(!restart&&(phase==='quiz'||phase==='tie')){sh.print('A test is in progress. Use 0restart to start over before completing it.');return;}
   const state=await readSeason(true);if(!state)return;
   install(state);if(state.complete){alreadyDone();return;}
   start();
 }
 async function submitResult(tie){
   if(busy)return;
   if(!pendingFinish)pendingFinish={p_player:account,p_season:season.season_start,p_picks:answers.slice(),p_tie:tie};
   busy=true;buttons.hidden=true;phase='saving';
   const v=version;
   try{
     const {data,error}=await api.rpc('find0utt_finish_personality',pendingFinish);
     if(v!==version)return;
     if(error?.code==='42501'){clearAttempt();account=null;season=null;signInPrompt();return;}
     if(error||!valid(data)||(!data.complete&&!data.season_changed))throw error||Error('Result unavailable');
     clearAttempt();install(data);
     if(data.season_changed){sh.print('The season changed while you were taking the test. Type 0start to take the new season’s test.');return;}
     show();alreadyDone();
   }catch{if(v===version){phase='save-failed';sh.print('Couldn’t save your result. Type 0retry to try again without retaking the test.','error');}}
   finally{if(v===version)busy=false;}
 }
 function question(prompt, choices){
  picks=choices;sh.print(prompt,'info');
  choices.forEach(([label],i)=>sh.print(String.fromCharCode(65+i)+'  '+label));
  buttons.querySelectorAll('button').forEach((b,i)=>b.hidden=i>=choices.length);
  buttons.hidden=false;sh.print('Type 0answer and a letter, or tap a letter.');
 }
 function ask(){
  const [prompt,labels]=q[step];const shift=(step*5+2)%6;
  question(String(step+1).padStart(2,'0')+'/12  '+prompt,labels.map((_,i)=>{const k=(i+shift)%6;return[labels[k],k];}));
 }
 function start(){
  step=0;phase='quiz';scores=profiles.map(()=>0);answers=[];result=null;piece.hidden=true;share.hidden=true;panel.hidden=true;ask();
 }
 function show(){
  const [type,strength,shadow,code]=profiles[result];
  sh.print('PROFILE MATCH / '+type.toUpperCase()+' TYPE','info');
  sh.print('Strength: '+strength+'\nShadow: '+shadow+'\nCode: '+code);
  sh.print('Type 0unlock for your shirt concept.');
 }
 function shareCopy(){
  const type=profiles[result][0];
  return 'I unlocked '+type+' in The Pers0nality ProjecTT. What’s your type? #Find0uTT';
 }
 function openShare(){
  if(result===null){sh.print('Finish the scan to share a result.','error');return;}
  const text=shareCopy();
  document.getElementById('share-copy').value=text+' '+scanURL;
  const draft=new URL('https://twitter.com/intent/tweet');
  draft.searchParams.set('text',text); draft.searchParams.set('url',scanURL);
  document.getElementById('share-x').href=draft.href;
  document.getElementById('share-phone').hidden=typeof navigator.share!=='function';
  panel.hidden=false;panel.focus();
 }
 share.addEventListener('click',()=>sh.run('0share'));
 document.getElementById('share-phone').addEventListener('click',async()=>{
  if(result===null||typeof navigator.share!=='function')return;
  try{await navigator.share({title:'The Pers0nality ProjecTT',text:shareCopy(),url:scanURL});}
  catch(e){if(e?.name!=='AbortError')sh.print('Sharing is unavailable here. Copy the draft instead.','error');}
 });
 document.getElementById('share-copy-button').addEventListener('click',async()=>{
  if(result===null)return;
  const field=document.getElementById('share-copy');
  try{await navigator.clipboard.writeText(field.value);sh.print('Share draft copied.');}
  catch{field.focus();field.select();sh.print('Copy the selected text to share it.');}
 });
 function answer(letter){
  if(phase!=='quiz'&&phase!=='tie'){sh.print('There is no pending question. Use 0start.','error');return;}
  const i='ABCDEF'.indexOf(letter.toUpperCase());
  if(!/^[a-f]$/i.test(letter)||i<0||!picks[i]){sh.invalid('That letter isn’t an option for this question.');return;}
  const id=picks[i][1];
  if(phase==='tie'){void submitResult(id);return;}
  answers.push(id);scores[id]++;step++;
  if(step<q.length){ask();return;}
  const max=Math.max(...scores), tied=profiles.flatMap((_,k)=>scores[k]===max?[k]:[]);
  if(tied.length===1){void submitResult(null);return;}
  phase='tie';question('TIEBREAK / When it really comes down to it, what do you protect most?',tied.map(k=>[tiebreak[k],k]));
 }
 function reveal(){
  if(result===null){sh.print('Finish the scan to see your matching shirt concept.','error');return;}
  const type=profiles[result][0];
  sh.print('UNLOCKED / '+type+' Project Tee','info');
  sh.print('Concept only. Type 0vault to save it to your account. Checkout isn’t open yet.');
  document.getElementById('tee-ink').textContent=type.toUpperCase();
  document.getElementById('tee-label').textContent=type+' Project Tee / concept preview';
  piece.hidden=false;
 }
 sh.init((cmd,arg)=>{
  if(cmd==='0helpme'){sh.print('0helpme  show commands\n0start  begin\n0answer <letter>  respond\n0result  see your match\n0unlock  reveal the shirt concept\n0share  open a share draft\n0vault  Vault status\n0buy  purchase status\n0restart  restart an unfinished test\n0retry  retry saving a completed test\n0exit  return to terminal');return;}
  if(cmd==='0exit'){sh.navigate('../');return;}
  if(cmd==='0restart'){void begin(true);return;}
  if(cmd==='0retry'){if(pendingFinish)void submitResult(null);else sh.print('There is no result waiting to save.');return;}
  if(cmd==='0start'){void begin();return;}
  if(cmd==='0answer'){answer(arg);return;}
  if(/^[a-f]$/.test(cmd)&&!arg){answer(cmd);return;}
  if(cmd==='0result'){if(busy)sh.print('Checking your season.');else if(result===null)sh.print('No saved match yet. Type 0start to take the test.');else show();return;}
  if(cmd==='0unlock'){reveal();return;}
  if(cmd==='0share'){openShare();return;}
  if(cmd==='0vault'||cmd==='0save'){if(result!==null){try{sessionStorage.setItem('find0utt.pending-claim.v1',JSON.stringify({type:profiles[result][0].toLowerCase(),at:Date.now()}));}catch{sh.print('This browser could not hold the result while you sign in.','error');return;}}sh.navigate('account.html');return;}
  if(cmd==='0buy'){sh.print('Buying a shirt requires a #Find0uTT account. Checkout isn’t open yet.','error');return;}
  sh.invalid('Unknown command. Type 0helpme.');
 });
 buttons.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>sh.run('0answer '+b.dataset.letter)));
 void readSeason(false).then(s=>{if(!s)return;install(s);if(s.complete)alreadyDone();else if(s.match_index!==null)sh.print('A new season is open. Type 0start to begin or 0result to revisit your previous match.');});
})();