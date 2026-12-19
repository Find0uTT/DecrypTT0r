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
 let step=0, phase='intro', scores=[], picks=[], result=null;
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
  step=0;phase='quiz';scores=profiles.map(()=>0);result=null;piece.hidden=true;share.hidden=true;panel.hidden=true;ask();
 }
 function show(){
  const [type,strength,shadow,code]=profiles[result];
  sh.print('PROFILE MATCH / '+type.toUpperCase()+' TYPE','info');
  sh.print('Strength: '+strength+'\nShadow: '+shadow+'\nCode: '+code);
  sh.print('Type 0unlock for your shirt concept.');
 }
 function done(id){phase='result';result=id;buttons.hidden=true;share.hidden=false;show();}
 function shareCopy(){
  const type=profiles[result][0];
  return 'I unlocked '+type+' in The Personality Project. What’s your type? #Find0uTT';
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
  try{await navigator.share({title:'The Personality Project',text:shareCopy(),url:scanURL});}
  catch(e){if(e?.name!=='AbortError')sh.print('Sharing is unavailable here. Copy the draft instead.','error');}
 });
 document.getElementById('share-copy-button').addEventListener('click',async()=>{
  if(result===null)return;
  const field=document.getElementById('share-copy');
  try{await navigator.clipboard.writeText(field.value);sh.print('Share draft copied.');}
  catch{field.focus();field.select();sh.print('Copy the selected text to share it.');}
 });
 function answer(letter){
  if(phase!=='quiz'&&phase!=='tie'){sh.print('There is no pending question. Use 0start or 0restart.','error');return;}
  const i='ABCDEF'.indexOf(letter.toUpperCase());
  if(!/^[a-f]$/i.test(letter)||i<0||!picks[i]){sh.print('That letter isn’t an option for this question.','error');return;}
  const id=picks[i][1];
  if(phase==='tie'){done(id);return;}
  scores[id]++;step++;
  if(step<q.length){ask();return;}
  const max=Math.max(...scores), tied=profiles.flatMap((_,k)=>scores[k]===max?[k]:[]);
  if(tied.length===1){done(tied[0]);return;}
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
  if(cmd==='0helpme'){sh.print('0helpme  show commands\n0start  begin\n0answer <letter>  respond\n0result  see your match\n0unlock  reveal the shirt concept\n0share  open a share draft\n0vault  Vault status\n0buy  purchase status\n0restart  start over\n0exit  return to terminal');return;}
  if(cmd==='0exit'){sh.navigate('../');return;}
  if(cmd==='0restart'){start();return;}
  if(cmd==='0start'){if(phase==='intro')start();else sh.print('A scan already started. Use 0restart to start over.');return;}
  if(cmd==='0answer'){answer(arg);return;}
  if(/^[a-f]$/.test(cmd)&&!arg){answer(cmd);return;}
  if(cmd==='0result'){if(result===null)sh.print('Finish the scan first.');else show();return;}
  if(cmd==='0unlock'){reveal();return;}
  if(cmd==='0share'){openShare();return;}
  if(cmd==='0vault'||cmd==='0save'){if(result!==null){try{sessionStorage.setItem('find0utt.pending-claim.v1',JSON.stringify({type:profiles[result][0].toLowerCase(),at:Date.now()}));}catch{sh.print('This browser could not hold the result while you sign in.','error');return;}}sh.navigate('account.html');return;}
  if(cmd==='0buy'){sh.print('Buying a shirt requires a #Find0uTT account. Checkout isn’t open yet.','error');return;}
  sh.print('Unknown command. Type 0helpme.','error');
 });
 buttons.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>sh.run('0answer '+b.dataset.letter)));
})();