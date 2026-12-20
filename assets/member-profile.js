(() => {
 const g=id=>document.getElementById(id),bind=(id,event,fn)=>g(id).addEventListener(event,fn);
 const txt=(id,text)=>{g(id).textContent=text;},hide=(id,h)=>{g(id).hidden=h;};
 const name=/^[A-Za-z0-9][A-Za-z0-9_]{2,19}$/, id=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 const palette={matrix:'#92e48a',portal:'#78c9ff',gold:'#f8d46d'};
 let player=null,api=null,turn=0,busy=false,picks=[],eligible=[];
 function target(){try{const h=decodeURIComponent(location.hash.slice(1));if(!h)return {username:'',key:''};if(h.startsWith('id=')&&id.test(h.slice(3)))return {username:'',key:h.slice(3)};if(name.test(h))return {username:h,key:''};}catch{}return null;}
 function clean(raw){
   const t=String(raw||'').trim(); if(!t)return '';
   if(t.length>420)return null;
   const wrap=/^(?:body|\.profile)\s*\{\s*([^{}]+)\s*\}$/i.exec(t), rule=wrap?wrap[1].trim():t;
   const declaration=/^background(?:-color|-image)?\s*:\s*(.+?)\s*;?$/is.exec(rule);
   const v=(declaration?declaration[1]:rule).trim();
   if(v.length>320||!/^[a-z0-9#(),.%+\-\s]+$/i.test(v))return null;
   if([...v.matchAll(/([a-z-]+)\s*\(/gi)].some(m=>!['linear-gradient','radial-gradient','rgb','rgba','hsl','hsla'].includes(m[1].toLowerCase())))return null;
   if(!/^(inherit|initial|unset|revert|revert-layer|currentcolor)$/i.test(v)&&CSS.supports('color',v))return v;
   return /^(linear-gradient|radial-gradient)\(/i.test(v)&&CSS.supports('background-image',v)?v:null;
 }
 function style(background,theme){const b=clean(background)||'';g('profile-screen').style.background=b;g('profile-screen').classList.toggle('custom-bg',!!b);g('profile-card').style.setProperty('--accent',Object.hasOwn(palette,theme)?palette[theme]:palette.matrix);}
 function edit(show){hide('profile-form',!show);g('edit-profile').setAttribute('aria-expanded',String(show));if(show)g('profile-bio').focus();}
 function tab(which){
   for(const [pane,button,choice] of [['player-about','show-about','about'],['player-friends','show-friends','friends'],['player-top-eight','show-top-eight','top']]){
     hide(pane,which!==choice);g(button).setAttribute('aria-pressed',String(which===choice));
   }
 }
 function relationship(){
   let mutual=player.following&&player.follows_you;
   txt('profile-relationship',player.founder_profile?'FOUNDER':player.mine?'YOUR PROFILE':mutual?'FRIENDS':player.following?'FOLLOWING':player.follows_you?'FOLLOWS YOU':'MEMBER');
   txt('follow-player',mutual?'Friends · Unfollow':player.following?'Following · Unfollow':'Follow player');g('follow-player').disabled=busy;
 }
 function updateTrail(p){
   const ancestor=g('profile-trail-index'),item=g('profile-trail-player'),handle=g('profile-trail-handle');
   if(!ancestor||!item||!handle)return;
   item.hidden=!p;
   if(p){ancestor.removeAttribute('aria-current');renderHandle(handle,p,false);}
   else{ancestor.setAttribute('aria-current','page');handle.textContent='';}
 }
 function joinLabel(value){
   if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return '';
   const d=new Date(value+'T00:00:00Z');
   return Number.isFinite(d.getTime())?new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'long',day:'numeric',year:'numeric'}).format(d):'';
 }
 function displayTag(p){
   const when=p.founder_profile===true?'3.14159265358':joinLabel(p.joined_date);
   const tag=p.player_tag==='finding'||(p.founder_profile===true&&p.player_tag==='womb')?'Finding0uTT':'Started seeking';
   if(p.founder_profile===true){
     const tail=document.createElement('span');
     tail.className='founder-since-pi';
     tail.textContent='since '+when;
     g('player-since-tag').replaceChildren(tag+' ',tail);
     return;
   }
   txt('player-since-tag',tag+(when?' since '+when:''));
 }
 function tagEditor(p){
   const select=g('profile-tag'),when=p.founder_profile===true?'3.14159265358':joinLabel(p.joined_date),finding=select.querySelector('[value="finding"]'),member=select.querySelector('[value="member"]');
   const canChoose=p.finding_unlocked===true;
   const count=Math.min(8,Math.max(0,Number(p.finding_code_count)||0));
   member.textContent=when?'Started seeking since '+when:'Started seeking since';
   finding.textContent=(when?'Finding0uTT since '+when:'Finding0uTT since')+(canChoose?'':' (locked)');
   finding.disabled=!canChoose;
   select.value=canChoose&&(p.player_tag==='finding'||(p.founder_profile===true&&p.player_tag==='womb'))?'finding':'member';
   txt('profile-tag-help',canChoose?'Choose which tag other signed-in players see.':count+' / 8 codes found. Enter eight different reveal codes while signed in to unlock this tag.');
 }
 const locationChoices=new Set("AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(' '));
 let displayRegions;
 try{displayRegions=new Intl.DisplayNames(['en'],{type:'region'});}catch{}
 function locationLabel(code){
   if(code==='torii')return 'On the other side of the Torii';
   if(!locationChoices.has(code))return '';
   return displayRegions?.of(code)||code;
 }
 function setLocationChoice(code){
   const menu=g('profile-location');
   if(!menu.dataset.hasRegions){
     const regions=[...locationChoices].sort((a,b)=>locationLabel(a).localeCompare(locationLabel(b),'en'));
     for(const key of regions){
       const option=document.createElement('option');option.value=key;option.textContent=locationLabel(key);menu.append(option);
     }
     menu.dataset.hasRegions='true';
   }
   menu.value=code==='hidden'||locationChoices.has(code)?code:'torii';
 }
 function setCityField(code,value=''){
   const enabled=locationChoices.has(code),field=g('profile-city');
   field.disabled=!enabled;field.value=enabled?value:'';
   hide('profile-city-field',!enabled);
 }
 function validCity(value){
   return !value||/^[\p{L}\p{M} .’'-]+$/u.test(value)&&/\p{L}/u.test(value);
 }
 const birthMonths=["January","February","March","April","May","June","July","August","September","October","November","December"], monthDays=[31,29,31,30,31,30,31,31,30,31,30,31];
 const zodiacStarts=[[20,'Aquarius ♒'],[19,'Pisces ♓'],[21,'Aries ♈'],[20,'Taurus ♉'],[21,'Gemini ♊'],[21,'Cancer ♋'],[23,'Leo ♌'],[23,'Virgo ♍'],[23,'Libra ♎'],[23,'Scorpio ♏'],[22,'Sagittarius ♐'],[22,'Capricorn ♑']];
 const birthParts={morning:'morning',noon:'noon',day:'day',night:'night'};
 function birthdayText(m,d,part){
   if(!Number.isInteger(m)||m<1||m>12||!Number.isInteger(d)||d<1||d>monthDays[m-1])return '';
   const sign=zodiacStarts[d>=zodiacStarts[m-1][0]?m-1:(m+10)%12][1];
   const word=Object.hasOwn(birthParts,part)?birthParts[part]:'day';
   return 'Born under the stars of '+sign+' on the '+word+' of '+birthMonths[m-1]+' '+d;
 }
 function showBirthday(m,d,part){
   const line=birthdayText(m,d,part);
   txt('player-birthday-line',line);hide('player-birthday-line',!line);
 }
 function birthdayEditor(m,d,part){
   const month=g('profile-birth-month'),day=g('profile-birth-day'),partField=g('profile-birth-part');
   partField.disabled=!m;partField.value=m&&Object.hasOwn(birthParts,part)?part:'';
   month.value=m?String(m):'';
   day.replaceChildren(new Option('Select a day',''));
   for(let i=1;i<=(monthDays[m-1]||0);i++)day.append(new Option(String(i),String(i)));
   day.disabled=!m;
   day.value=birthdayText(m,d)?String(d):'';
 }
 function showLocation(code,city){
   const label=locationLabel(code);
   txt('player-location-line',label?(code==='torii'?label+' ⛩️':'On the other side of the Torii ⛩️ in '+(city?city+', ':'')+label):'');
   hide('player-location-line',!label);
 }
 const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
 let motionRequested=false,motionURL='',motionEpoch=0;
 function stopFounderMotion(){
   motionEpoch++;if(motionURL)URL.revokeObjectURL(motionURL);motionURL='';motionRequested=false;
   const node=g('founder-background-video');node.pause();node.removeAttribute('src');node.load();
   node.parentElement.hidden=true;hide('founder-motion-toggle',true);
 }
 function canPlayFounderMotion(){
   return player?.founder_profile===true&&!document.hidden&&motionRequested;
 }
 async function playFounderMotion(){
   if(!canPlayFounderMotion())return;
   const epoch=motionEpoch,node=g('founder-background-video'),control=g('founder-motion-toggle');
   try{
     if(!motionURL){
       const {data,error}=await api.rpc('find0utt_founder_profile_clip',{p_key:player.key});
       if(error||typeof data!=='string'||data.length!==662836)throw Error('Video unavailable');
       if(epoch!==motionEpoch||!canPlayFounderMotion())return;
       const bytes=Uint8Array.from(atob(data),ch=>ch.charCodeAt(0));
       motionURL=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}));node.src=motionURL;
     }
     node.muted=true;
     await node.play();
     if(epoch!==motionEpoch||!canPlayFounderMotion())return;
     node.parentElement.hidden=false;control.textContent='Pause background';
   }catch{if(epoch===motionEpoch){motionRequested=false;control.textContent='Play background';}}
 }
 function updateFounderMotion(p){
   stopFounderMotion();if(p?.founder_profile!==true)return;
   hide('founder-motion-toggle',false);
   motionRequested=!motionPreference.matches;txt('founder-motion-toggle','Play background');
   if(motionRequested)void playFounderMotion();
 }
 bind('founder-motion-toggle','click',()=>{
   if(!player?.founder_profile)return;
   if(motionRequested){motionEpoch++;motionRequested=false;g('founder-background-video').pause();txt('founder-motion-toggle','Play background');}
   else{motionRequested=true;void playFounderMotion();}
 });
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden)g('founder-background-video').pause();
   else if(motionRequested)void playFounderMotion();
 });
 motionPreference.addEventListener?.('change',e=>{
   if(e.matches&&player?.founder_profile){motionEpoch++;motionRequested=false;g('founder-background-video').pause();txt('founder-motion-toggle','Play background');}
 });
 function drawBio(p){
   const node=g('profile-bio-view'),bio=p.bio||'No bio yet.';
   node.textContent=bio;
   if(p.founder_profile!==true||!(/\bL0ADING\b/.test(bio)))return;
   const fragment=document.createDocumentFragment();
   let start=0;
   for(const hit of bio.matchAll(/\bL0ADING\b/g)){
     const zero=hit.index+1;
     const mark=document.createElement('span');
     mark.className='founder-bio-portal fu-zero-glow';
     mark.textContent='0';
     fragment.append(bio.slice(start,zero),mark);
     start=zero+1;
   }
   fragment.append(bio.slice(start));
   node.replaceChildren(fragment);
 }
 function draw(p){

   player=p;updateTrail(p);displayTag(p);showLocation(p.profile_location,p.profile_city);showBirthday(p.birth_month,p.birth_day,p.birth_part);
   g('profile-card').classList.toggle('is-founder',p.founder_profile===true);
   txt('profile-file-title',p.founder_profile?'FOUNDER FILE':'PLAYER FILE');
   txt('profile-status','');renderHandle(g('profile-handle'),p,p.founder_profile===true);txt('profile-avatar',p.username.slice(0,2).toUpperCase());drawBio(p);
   for(const k of ['edit-profile','show-friends','show-top-eight','manage-profile','my-achievements'])hide(k,!p.mine);
   hide('follow-player',p.mine);style(p.background,p.theme);relationship();tab('about');paintVisible();hide('profile-card',false);updateFounderMotion(p);
 }
 function guest(){txt('profile-status','Sign in to view player profiles.');hide('signin-profile',false);}
 async function render(){
   const rev=++turn; player=null;stopFounderMotion();updateTrail(null);showLocation(null);showBirthday(null,null);txt('player-since-tag','');hide('profile-card',true);hide('signin-profile',true);hide('create-handle',true);edit(false);style('','matrix');
   for(const k of ['profile-handle','profile-bio-view','connections'])txt(k,'');
   hide('visible-top-eight',true);g('visible-top-eight').replaceChildren();
   if(!window.FindPlayer?.stored()){guest();return;}
   txt('profile-status','Checking sign-in…');
   try{
     api=await window.FindPlayer.get();const s=await api.auth.getSession(); if(rev!==turn)return;
     if(s.error||!s.data?.session){guest();return;}
     const t=target();if(!t){txt('profile-status','Enter a full player handle in the terminal.');return;}
     const {data,error}=await api.rpc('find0utt_player_card_with_birth_part',{p_username:t.username||null,p_key:t.key||null});
     if(rev!==turn)return;
     if(error?.code==='42501'||error?.code==='PGRST301'){guest();return;}
     if(error){txt('profile-status',error.code==='P0001'?'Too many profile lookups. Try again in a minute.':'Couldn’t open this profile. Try reloading.');return;}
     if(!data||!name.test(data.username||'')||!id.test(data.key||'')){const other=!!(t.username||t.key);txt('profile-status',other?'No player found.':'Choose a username to bring your profile online.');hide('create-handle',other);return;}
     if(!t.key)history.replaceState(null,'','#id='+data.key);
     draw(data);
   }catch{if(rev===turn)txt('profile-status','Profiles aren’t available right now. Try reloading.');}
 }
 bind('signin-profile','click',()=>{try{const d=target()||{username:'',key:''};sessionStorage.setItem('find0utt.profile-return.v1',JSON.stringify({...d,at:Date.now()}));}catch{}});
 bind('edit-profile','click',()=>{if(!player?.mine||busy)return;if(!g('profile-form').hidden){style(player.background,player.theme);edit(false);return;}
   g('profile-bio').value=player.bio||'';g('profile-theme').value=Object.hasOwn(palette,player.theme)?player.theme:'matrix';g('profile-bg').value=player.background||'';tagEditor(player);setLocationChoice(player.profile_location);setCityField(player.profile_location,player.profile_city||'');birthdayEditor(player.birth_month,player.birth_day,player.birth_part);txt('edit-status','');edit(true);
 });
 const showPreview=()=>{const bg=clean(g('profile-bg').value);if(bg===null){txt('edit-status','Use a color or linear/radial gradient.');return;}style(bg,g('profile-theme').value);txt('edit-status','Preview shown. Save to keep it.');};
 bind('preview-bg','click',showPreview);bind('profile-theme','change',showPreview);
 bind('cancel-profile','click',()=>{if(player&&!busy){style(player.background,player.theme);edit(false);g('edit-profile').focus();}});
 bind('profile-form','submit',async ev=>{
   ev.preventDefault();if(!player?.mine||busy)return;const rev=turn,bio=g('profile-bio').value.trim(),theme=g('profile-theme').value,bg=clean(g('profile-bg').value),tag=g('profile-tag').value,selectedLocation=g('profile-location').value;const city=locationChoices.has(selectedLocation)?g('profile-city').value.trim():'';if(!validCity(city)){txt('edit-status','Enter a city name only, without a street address.');g('profile-city').focus();return;}
   if(bg===null){txt('edit-status','Use a color or linear/radial gradient.');g('profile-bg').focus();return;}
   const birthMonth=Number(g('profile-birth-month').value)||null,birthDay=birthMonth?Number(g('profile-birth-day').value)||null:null;if(birthMonth&&!birthdayText(birthMonth,birthDay)){txt('edit-status','Pick a birth day, or keep your birthday private.');g('profile-birth-day').focus();return;}
   const birthPart=birthMonth?(g('profile-birth-part').value||null):null;
   busy=true;g('save-profile').disabled=true;txt('edit-status','Saving…');
   try{const r=await api.rpc('find0utt_save_player_profile_with_birth_part',{p_bio:bio,p_theme:theme,p_background:bg,p_tag:tag,p_location:selectedLocation,p_city:city||null,p_birth_month:birthMonth,p_birth_day:birthDay,p_birth_part:birthPart});if(rev!==turn)return;
     if(r.error||r.data!==true){txt('edit-status',r.error?.message==='PLAYER_TAG_LOCKED'?'That tag hasn’t unlocked yet. Choose an available tag.':'Couldn’t save. Try again.');return;}
     edit(false);draw({...player,bio,theme,background:bg,player_tag:tag,profile_location:selectedLocation,profile_city:city,birth_month:birthMonth,birth_day:birthDay,birth_part:birthPart});txt('profile-status','Profile saved.');g('edit-profile').focus();
   }catch{if(rev===turn)txt('edit-status','Couldn’t save. Try again.');}
   finally{busy=false;g('save-profile').disabled=false;if(player)relationship();}
 });
 bind('follow-player','click',async()=>{
   if(!player||player.mine||busy)return;const rev=turn;busy=true;relationship();
   try{const r=await api.rpc('find0utt_set_player_follow',{p_key:player.key,p_follow:!player.following});if(rev!==turn)return;
     if(r.error||typeof r.data?.following!=='boolean'){txt('profile-status',r.error?.code==='22023'?'Choose a username before following another player.':'Couldn’t update the follow.');return;}
     player={...player,following:r.data.following,follows_you:r.data.follows_you===true};
     txt('profile-status',player.following&&player.follows_you?'You’re now friends.':player.following?'You’re following this player.':'Unfollowed.');
   }catch{if(rev===turn)txt('profile-status','Couldn’t update the follow.');}
   finally{busy=false;if(player)relationship();}
 });
 bind('show-about','click',()=>tab('about'));
 bind('show-friends','click',async()=>{
   if(!player?.mine)return;const rev=turn;const out=g('connections');tab('friends');out.textContent='Loading connections…';
   try{const r=await api.rpc('find0utt_my_connections');if(rev!==turn)return;if(r.error||!Array.isArray(r.data)){out.textContent='Couldn’t load connections.';return;}out.replaceChildren();
     if(rowOK(player.founder)){const pinned=document.createElement('p');pinned.className='founder-line';pinned.append('01 · Founder — ',memberLink(player.founder));out.append(pinned);}
     for(const [kind,label] of [['friend','Friends'],['following','Following'],['follows-you','Follows you']]){
       const section=document.createElement('section'),h=document.createElement('h4'),list=document.createElement('ul');h.textContent=label;list.className='connection-list';section.append(h,list);
       for(const row of r.data.filter(x=>x.kind===kind&&rowOK(x)&&x.key!==player.founder?.key)){
         const item=document.createElement('li'),link=document.createElement('a');link.href='#id='+row.key;link.textContent='#'+row.username;item.append(link);list.append(item);
       }
       if(!list.childElementCount){const li=document.createElement('li');li.className='player-hint';li.textContent=kind==='friend'?'Mutual follows will appear here.':'None yet.';list.append(li);}
       out.append(section);
     }
   }catch{if(rev===turn)out.textContent='Couldn’t load connections.';}
 });

 function rowOK(row){return !!(row&&name.test(row.username||'')&&id.test(row.key||''));}
 function renderHandle(node,row,founder){
   const value='#'+row.username;
   if(window.FindHandleLook)window.FindHandleLook.render(node,value,founder?'founder-crown':'');
   else node.textContent=value;
 }
 function memberLink(row){const a=document.createElement('a');a.href='#id='+row.key;renderHandle(a,row,row.key===player?.founder?.key);return a;}
 function textEl(tag,text){const n=document.createElement(tag);n.textContent=text;return n;}
 function shelf(founder,seven){
   const list=document.createElement('ol');list.className='top8-grid';
   for(let at=0;at<8;at++){
     const li=document.createElement('li'),row=at===0?founder:seven[at-1];if(at===0)li.className='founder-slot';
     const num=textEl('span',String(at+1).padStart(2,'0'));num.className='top8-rank';li.append(num);
     if(rowOK(row)){li.append(memberLink(row));if(at===0)li.append(textEl('small','Founder'));}
     else li.append(textEl('span','Open spot'));
     list.append(li);
   }
   return list;
 }
 function paintVisible(){
   const out=g('visible-top-eight');out.replaceChildren();hide('visible-top-eight',!player?.top_visible);
   if(player?.top_visible)out.append(textEl('h3','Top 8'),shelf(player.founder,(player.top_picks||[]).filter(rowOK).slice(0,7)));
 }
 function topButton(label,task,disabled=false){const btn=textEl('button',label);btn.type='button';btn.disabled=disabled;btn.addEventListener('click',task);return btn;}
 function paintEditor(){
   g('top-eight-slots').replaceChildren(shelf(player.founder,picks));
   const out=g('top-eight-options');out.replaceChildren();
   const lines=[...picks,...eligible.filter(x=>!picks.some(p=>p.key===x.key))];
   if(!lines.length){out.append(textEl('p','When you and another player follow each other, you can add them here.'));return;}
   for(const row of lines){
     const i=picks.findIndex(x=>x.key===row.key), item=document.createElement('div'), controls=document.createElement('div');item.className='top8-choice';controls.className='top8-actions';item.append(memberLink(row),controls);
     if(i>=0)for(const [delta,label] of [[-1,'Move up'],[1,'Move down']]){const at=i+delta;controls.append(topButton(label,()=>{[picks[i],picks[at]]=[picks[at],picks[i]];paintEditor();},at<0||at>=picks.length));}
     controls.append(topButton(i<0?'Add to Top 8':'Remove',()=>{picks=i<0?[...picks,row].slice(0,7):picks.filter(x=>x.key!==row.key);paintEditor();},i<0&&picks.length>=7));
     out.append(item);
   }
 }
 bind('show-top-eight','click',async()=>{
   if(!player?.mine)return;const rev=turn;tab('top');picks=(player.top_picks||[]).filter(rowOK).slice(0,7);eligible=[];
   g('top-eight-visible').checked=!!player.top_visible;txt('top-eight-status','Loading mutual friends…');g('save-top-eight').disabled=true;
   try{
     const r=await api.rpc('find0utt_my_connections');if(rev!==turn)return;
     if(r.error||!Array.isArray(r.data)){txt('top-eight-status','Couldn’t load mutual friends. Open Top 8 again to retry.');return;}
     eligible=r.data.filter(x=>x.kind==='friend'&&rowOK(x)&&x.key!==player.founder?.key);
     paintEditor();txt('top-eight-status','');g('save-top-eight').disabled=false;
   }catch{if(rev===turn)txt('top-eight-status','Couldn’t load mutual friends.');}
 });
 bind('save-top-eight','click',async()=>{
   if(!player?.mine||busy)return;const rev=turn,selected=picks.slice(0,7),show=g('top-eight-visible').checked;
   busy=true;g('save-top-eight').disabled=true;txt('top-eight-status','Saving…');
   try{
     const r=await api.rpc('find0utt_save_top_eight',{p_show:show,p_keys:selected.map(x=>x.key)});
     if(rev!==turn)return;
     if(r.error||r.data!==true){txt('top-eight-status','Couldn’t save. Reopen Top 8 to refresh your mutual friends.');return;}
     player={...player,top_visible:show,top_picks:selected};paintVisible();txt('top-eight-status',show?'Saved. Signed-in players can see your Top 8.':'Saved. Your Top 8 is hidden.');
   }catch{if(rev===turn)txt('top-eight-status','Couldn’t save. Try again.');}
   finally{busy=false;if(rev===turn)g('save-top-eight').disabled=false;}
 });
 bind('profile-birth-month','change',()=>birthdayEditor(Number(g('profile-birth-month').value)||null,Number(g('profile-birth-day').value)||null,g('profile-birth-part').value));
 bind('profile-location','change',()=>setCityField(g('profile-location').value));
 bind('copy-profile','click',async()=>{if(!player)return;try{await navigator.clipboard.writeText(new URL('profile.html#id='+player.key,location.href).href);txt('profile-status','Member profile link copied.');}catch{txt('profile-status','Copy the address from your browser. Players need to sign in to open it.');}});
 window.addEventListener('hashchange',render);window.addEventListener('pageshow',e=>{if(e.persisted)void render();});
 window.addEventListener('storage',e=>{if(e.key==='find0utt-player-v1'||e.key===null)void render();});
 void render();
})();