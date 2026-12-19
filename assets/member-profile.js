(() => {
 const g=id=>document.getElementById(id),bind=(id,event,fn)=>g(id).addEventListener(event,fn);
 const txt=(id,text)=>{g(id).textContent=text;},hide=(id,h)=>{g(id).hidden=h;};
 const name=/^[A-Za-z0-9][A-Za-z0-9_]{2,19}$/, id=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 const palette={matrix:'#92e48a',portal:'#78c9ff',gold:'#f8d46d'};
 let player=null,api=null,turn=0,busy=false;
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
 function tab(friends){hide('player-about',friends);hide('player-friends',!friends);g('show-about').setAttribute('aria-pressed',String(!friends));g('show-friends').setAttribute('aria-pressed',String(friends));}
 function relationship(){
   let mutual=player.following&&player.follows_you;
   txt('profile-relationship',player.mine?'YOUR PROFILE':mutual?'FRIENDS':player.following?'FOLLOWING':player.follows_you?'FOLLOWS YOU':'MEMBER');
   txt('follow-player',mutual?'Friends · Unfollow':player.following?'Following · Unfollow':'Follow player');g('follow-player').disabled=busy;
 }
 function draw(p){
   player=p;txt('profile-status','');txt('profile-handle','#'+p.username);txt('profile-avatar',p.username.slice(0,2).toUpperCase());txt('profile-bio-view',p.bio||'No bio yet.');
   for(const k of ['edit-profile','show-friends','manage-profile','my-achievements'])hide(k,!p.mine);
   hide('follow-player',p.mine);style(p.background,p.theme);relationship();tab(false);hide('profile-card',false);
 }
 function guest(){txt('profile-status','Sign in to view player profiles.');hide('signin-profile',false);}
 async function render(){
   const rev=++turn; player=null;hide('profile-card',true);hide('signin-profile',true);hide('create-handle',true);edit(false);style('','matrix');
   for(const k of ['profile-handle','profile-bio-view','connections'])txt(k,'');
   if(!window.FindPlayer?.stored()){guest();return;}
   txt('profile-status','Checking sign-in…');
   try{
     api=await window.FindPlayer.get();const s=await api.auth.getSession(); if(rev!==turn)return;
     if(s.error||!s.data?.session){guest();return;}
     const t=target();if(!t){txt('profile-status','Enter a full player handle in the terminal.');return;}
     const {data,error}=await api.rpc('find0utt_player_card',{p_username:t.username||null,p_key:t.key||null});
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
   g('profile-bio').value=player.bio||'';g('profile-theme').value=Object.hasOwn(palette,player.theme)?player.theme:'matrix';g('profile-bg').value=player.background||'';txt('edit-status','');edit(true);
 });
 const showPreview=()=>{const bg=clean(g('profile-bg').value);if(bg===null){txt('edit-status','Use a color or linear/radial gradient.');return;}style(bg,g('profile-theme').value);txt('edit-status','Preview shown. Save to keep it.');};
 bind('preview-bg','click',showPreview);bind('profile-theme','change',showPreview);
 bind('cancel-profile','click',()=>{if(player&&!busy){style(player.background,player.theme);edit(false);g('edit-profile').focus();}});
 bind('profile-form','submit',async ev=>{
   ev.preventDefault();if(!player?.mine||busy)return;const rev=turn,bio=g('profile-bio').value.trim(),theme=g('profile-theme').value,bg=clean(g('profile-bg').value);
   if(bg===null){txt('edit-status','Use a color or linear/radial gradient.');g('profile-bg').focus();return;}
   busy=true;g('save-profile').disabled=true;txt('edit-status','Saving…');
   try{const r=await api.rpc('find0utt_save_player_appearance',{p_bio:bio,p_theme:theme,p_background:bg});if(rev!==turn)return;
     if(r.error||r.data!==true){txt('edit-status','Couldn’t save. Try again.');return;}
     edit(false);draw({...player,bio,theme,background:bg});txt('profile-status','Profile saved.');g('edit-profile').focus();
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
 bind('show-about','click',()=>tab(false));
 bind('show-friends','click',async()=>{
   if(!player?.mine)return;const rev=turn;const out=g('connections');tab(true);out.textContent='Loading connections…';
   try{const r=await api.rpc('find0utt_my_connections');if(rev!==turn)return;if(r.error||!Array.isArray(r.data)){out.textContent='Couldn’t load connections.';return;}out.replaceChildren();
     for(const [kind,label] of [['friend','Friends'],['following','Following'],['follows-you','Follows you']]){
       const section=document.createElement('section'),h=document.createElement('h4'),list=document.createElement('ul');h.textContent=label;list.className='connection-list';section.append(h,list);
       for(const row of r.data.filter(x=>x.kind===kind&&name.test(x.username||'')&&id.test(x.key||''))){
         const item=document.createElement('li'),link=document.createElement('a');link.href='#id='+row.key;link.textContent='#'+row.username;item.append(link);list.append(item);
       }
       if(!list.childElementCount){const li=document.createElement('li');li.className='player-hint';li.textContent=kind==='friend'?'Mutual follows will appear here.':'None yet.';list.append(li);}
       out.append(section);
     }
   }catch{if(rev===turn)out.textContent='Couldn’t load connections.';}
 });
 bind('copy-profile','click',async()=>{if(!player)return;try{await navigator.clipboard.writeText(new URL('profile.html#id='+player.key,location.href).href);txt('profile-status','Member profile link copied.');}catch{txt('profile-status','Copy the address from your browser. Players need to sign in to open it.');}});
 window.addEventListener('hashchange',render);window.addEventListener('pageshow',e=>{if(e.persisted)void render();});
 window.addEventListener('storage',e=>{if(e.key==='find0utt-player-v1'||e.key===null)void render();});
 void render();
})();