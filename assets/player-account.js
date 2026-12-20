(() => {
  const el=id=>document.getElementById(id), msg=(txt)=>{el('account-note').textContent=txt;};
  const verification=el('email-verification-status');
  function setVerification(text=''){verification.textContent=text;verification.hidden=!text;}
  const emailForm=el('email-form'), codeForm=el('code-form'), vault=el('player-vault'), codes=el('account-code'), claim=el('claim-button'), controls=el('account-controls');
  const itemKey='find0utt.pending-claim.v1', title=t=>t.charAt(0).toUpperCase()+t.slice(1)+' Project Tee';
  const allowed=/^(alpha|beta|sigma|gamma|delta|omega)$/;
  let api, target='',busy=false,lastSent=0;
  const profile=el('player-profile'), profileForm=el('profile-form'), profileName=el('profile-name');
  const profileSave=el('profile-save'), profileNote=el('profile-note'), profileRetry=el('profile-retry');
  const validUsername=/^[A-Za-z0-9][A-Za-z0-9_]{2,19}$/;
  const retryUsername=el('retry-username-code');
  let shortcutUsername='', challenge='';
  const loginKey='find0utt.username-login.v1';
  const challengePattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  function consumeUsername(){
    try{
      const raw=sessionStorage.getItem(loginKey);sessionStorage.removeItem(loginKey);
      const d=JSON.parse(raw||'null'); const age=Date.now()-d?.at;
      if(d&&Number.isFinite(age)&&age>=0&&age<30000&&validUsername.test(d.username||''))return d.username;
    }catch{}
    return '';
  }
  const initialUsername=consumeUsername();
  function updateRetryButton(){retryUsername.hidden=!shortcutUsername;retryUsername.disabled=busy;}
  async function requestUsernameCode(){
    if(busy||!api||!shortcutUsername)return;
    if(Date.now()-lastSent<90000){msg('Wait 90 seconds before requesting another code.');return;}
    target='';challenge='';codes.value='';
    emailForm.hidden=true;codeForm.hidden=false;controls.hidden=false;
    el('change-email').hidden=false;el('sign-out').hidden=true;
    el('change-email').textContent='Sign in with email instead';
    setVerification('Email verification pending.');
    lock(true);updateRetryButton();msg('Requesting a one-time code…');
    try{
      const {data,error}=await api.functions.invoke('player-username-login',{
        body:{action:'send',username:shortcutUsername}
      });
      if(error||!challengePattern.test(data?.challenge||'')){
        msg('Couldn’t request a code by username. Retry or sign in with email.');return;
      }
      challenge=data.challenge;lastSent=Date.now();
      msg('If that username matches an account, check your email for a one-time code.');
    }catch{msg('Couldn’t request a code by username. Retry or sign in with email.');}
    finally{lock(false);updateRetryButton();if(challenge)codes.focus();}
  }
  retryUsername.addEventListener('click',requestUsernameCode);
  const reservedUsernames=new Set(['admin','administrator','staff','support','system','root','find0utt','guest','player','moderator']);
  const profileFields='username,username_changed_at', cooldownMs=368*24*60*60*1000;
  const freeDate=new Intl.DateTimeFormat(undefined,{year:'numeric',month:'long',day:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit',timeZoneName:'short'});
  let profileOwner=null, profileCurrent=null, profileReady=false, profileBusy=false, profileTurn=0;
  let profileNextFree=0,profileTimer,profileWasLocked=false;
  function dateMs(value){const time=typeof value==='string'?Date.parse(value):NaN;return Number.isFinite(time)?time:0;}
  function nextFreeFrom(row){const changed=dateMs(row?.username_changed_at);return changed?changed+cooldownMs:0;}
  function profileLocked(){return profileNextFree>Date.now();}
  function cooldownMessage(){return 'Next free username change: '+freeDate.format(profileNextFree)+'. Early changes aren’t available yet.';}
  function setProfileControls(){
    const disabled=busy||profileBusy||!profileReady;
    const cooldown=profileReady&&profileLocked();
    profileName.disabled=disabled;
    profileName.readOnly=cooldown;
    profileSave.disabled=disabled||cooldown;
    profileRetry.disabled=busy||profileBusy||!profileOwner;
  }
  function profileMessage(text){profileNote.textContent=text;}
  function defaultProfileMessage(){
    if(profileLocked())return cooldownMessage();
    if(profileCurrent)return 'This is the name shown on your terminal. Your next username change is free.';
    return 'No username yet. Choosing your first one is free.';
  }
  function refreshProfileTimer(){
    clearTimeout(profileTimer);
    const locked=profileReady&&profileLocked();
    if(profileWasLocked&&!locked&&profileReady&&!profileBusy)profileMessage(defaultProfileMessage());
    profileWasLocked=locked;
    setProfileControls();
    if(locked)profileTimer=setTimeout(refreshProfileTimer,Math.min(24*60*60*1000,profileNextFree-Date.now()+50));
  }
  const readProfile=id=>api.from('player_profiles').select(profileFields).eq('player_id',id).maybeSingle();
  function setProfile(row,nextFree=0){
    profileCurrent=row?.username||null;
    profileNextFree=Math.max(nextFreeFrom(row),nextFree);
    profileName.value=profileCurrent?'#'+profileCurrent:'';
    profileReady=true;
    refreshProfileTimer();
  }
  function profileUnavailable(){
    profileReady=false;
    profileRetry.hidden=false;
    refreshProfileTimer();
    profileMessage('Couldn’t load your username. Your sign-in and Vault still work.');
  }
  async function loadProfile(id){
    const turn=++profileTurn;
    profileOwner=id;profileCurrent=null;profileNextFree=0;profileReady=false;profileBusy=true;
    profile.hidden=false;profileForm.hidden=true;profileRetry.hidden=true;profileName.value='';
    profileMessage('Loading your username…');refreshProfileTimer();
    try{
      const {data,error}=await readProfile(id);
      if(turn!==profileTurn)return;
      if(error||(data&&!validUsername.test(data.username||''))){profileUnavailable();return;}
      setProfile(data);
      profileForm.hidden=false;profileMessage(defaultProfileMessage());
    }catch{if(turn===profileTurn)profileUnavailable();}
    finally{if(turn===profileTurn){profileBusy=false;setProfileControls();}}
  }
  function hideProfile(){
    profileTurn++; profileOwner=null;profileCurrent=null;profileNextFree=0;profileReady=false;profileBusy=false;
    profile.hidden=true;profileName.value='';refreshProfileTimer();
  }
  function savedProfileMessage(){
    if(profileLocked())return 'Username saved. '+cooldownMessage();
    return 'Username saved. Your first change is free.';
  }
  async function syncBlockedRename(id,turn,error){
    const serverNextFree=dateMs(error.details);
    let data=null;
    try{
      const latest=await readProfile(id);
      if(!latest.error&&validUsername.test(latest.data?.username||''))data=latest.data;
    }catch{}
    if(turn!==profileTurn)return;
    if(data)setProfile(data,serverNextFree);
    else if(serverNextFree){
      profileNextFree=serverNextFree;
      profileName.value=profileCurrent?'#'+profileCurrent:'';
      refreshProfileTimer();
    }
    if(profileNextFree>0)profileMessage(cooldownMessage());
    else profileMessage('A free username change isn’t available yet. Reload your username to check the next free date.');
    if(!data||!profileLocked())profileRetry.hidden=false;
  }
  window.addEventListener('focus',refreshProfileTimer);
  profileRetry.addEventListener('click',()=>{if(profileOwner&&!busy&&!profileBusy)void loadProfile(profileOwner);});
  profileForm.addEventListener('submit',async e=>{
    e.preventDefault();if(!api||!profileOwner||!profileReady||profileBusy||busy)return;
    const username=profileName.value.trim().replace(/^#/,'');
    if(profileLocked()){profileMessage(cooldownMessage());return;}
    if(!validUsername.test(username)){profileMessage('Use 3 to 20 letters, numbers, or underscores, starting with a letter or number.');return;}
    if(reservedUsernames.has(username.toLowerCase())){profileMessage('That username is reserved. Try a different one.');return;}
    if(username===profileCurrent){profileName.value='#'+username;profileMessage('That’s already your username.');return;}
    const id=profileOwner, turn=++profileTurn;
    profileBusy=true;setProfileControls();profileMessage('Saving your username…');
    try {
      const table=api.from('player_profiles');
      const write=profileCurrent===null?table.insert({username}):table.update({username}).eq('player_id',id);
      const {data,error}=await write.select(profileFields).maybeSingle();
      if(turn!==profileTurn)return;
      if(error?.code==='P0001'&&error.message==='USERNAME_CHANGE_COOLDOWN'){
        await syncBlockedRename(id,turn,error);
        return;
      }
      if(error?.code==='23505'){
        if(profileCurrent===null){
          const latest=await readProfile(id);
          if(turn!==profileTurn)return;
          if(!latest.error&&validUsername.test(latest.data?.username||'')){
            setProfile(latest.data);
            if(profileCurrent===username){
              profileMessage(savedProfileMessage());return;
            }
            if(profileLocked()){
              profileMessage(cooldownMessage());return;
            }
            profileName.value='#'+username;
            profileMessage('This account now has a username. Review your choice and save again to change it.');return;
          }
        }
        profileMessage('That username is taken. Try a different one.');return;
      }
      if(error?.code==='23514'){profileMessage('That username is reserved or not allowed. Try a different one.');return;}
      if(error){profileMessage('Couldn’t save your username. Try again.');return;}
      if(!data){profileReady=false;profileRetry.hidden=false;profileMessage('No profile was updated. Reload your username and try again.');return;}
      if(data.username!==username){profileMessage('The save could not be verified. Reload the page before trying again.');return;}
      setProfile(data);profileMessage(savedProfileMessage());
    }catch{if(turn===profileTurn)profileMessage('Couldn’t save your username. Try again.');}
    finally{if(turn===profileTurn){profileBusy=false;setProfileControls();}}
  });
  const pending=()=>{try{const d=JSON.parse(sessionStorage.getItem(itemKey)||'null');return d&&allowed.test(d.type)&&Number.isFinite(d.at)&&Date.now()-d.at>=0&&Date.now()-d.at<1200000?d.type:null;}catch{return null;}};
  const clearPending=()=>{try{sessionStorage.removeItem(itemKey);}catch{}};
  const lock=value=>{busy=value;[...emailForm.elements,...codeForm.elements,claim,el('sign-out')].forEach(x=>x.disabled=value);setProfileControls();};
  function guest(text){setVerification('');hideProfile();emailForm.hidden=false;vault.hidden=true;codeForm.hidden=true;controls.hidden=true;msg(text||'Enter your email to get a one-time sign-in code.');}
  async function signed(id){
    setVerification('Email verified. Full player access enabled.');
    if(id)void loadProfile(id);
    emailForm.hidden=true;codeForm.hidden=true;controls.hidden=false;vault.hidden=false;target='';codes.value='';
    const {data,error}=await api.from('player_vault').select('shirt_type,saved_at').order('saved_at',{ascending:false});
    el('vault-items').replaceChildren();
    if(error)msg('Signed in. The Vault could not be read. Refresh to try again.');
    else{
      msg('Signed in. This Vault is private to your account.');
      for(const row of data||[]){if(!allowed.test(row.shirt_type))continue;const li=document.createElement('li');li.textContent=title(row.shirt_type);el('vault-items').append(li);}
      if(!el('vault-items').childElementCount){const li=document.createElement('li');li.textContent='Nothing saved yet. Take the Personality Project Scan to unlock a shirt.';el('vault-items').append(li);}
    }
    const shirt=pending();claim.hidden=!shirt;if(shirt)claim.textContent='Save '+title(shirt)+' to my Vault';
  }
  async function saveClaim(){
    const shirt=pending();if(!shirt)return false;
    const r=await api.from('player_vault').insert({shirt_type:shirt});
    if(r.error&&r.error.code!=='23505'){msg('Signed in, but I couldn’t save that unlock. Try again from the Vault.');return false;}
    clearPending();return true;
  }
  function profileDestination(){
    try{
      const key='find0utt.profile-return.v1', raw=sessionStorage.getItem(key);
      sessionStorage.removeItem(key);
      const d=JSON.parse(raw||'null'), age=Date.now()-d?.at;
      if(d&&Number.isFinite(age)&&age>=0&&age<600000&&typeof d.key==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(d.key))return 'profile.html#id='+d.key;
      if(d&&Number.isFinite(age)&&age>=0&&age<600000&&(d.username===''||validUsername.test(d.username||''))){
        return 'profile.html'+(d.username?'#'+encodeURIComponent(d.username):'');
      }
    }catch{}
    return null;
  }
  function returnHome(afterLogin=false){window.location.replace(new URL((afterLogin&&profileDestination())||'../',window.location.href).href);}
  emailForm.addEventListener('submit',async e=>{
    e.preventDefault();if(busy||!api)return;
    if(Date.now()-lastSent<60000){msg('Wait a minute before requesting a new code.');return;}
    const email=el('account-email').value.trim();if(!email)return;
    lock(true);msg('Sending your sign-in code…');
    try{
      const {error}=await api.auth.signInWithOtp({email,options:{shouldCreateUser:true}});
      if(error){msg('Couldn’t send a code right now. Check the address and try again in a minute.');return;}
      setVerification('Email verification pending.');
      lastSent=Date.now();target=email;emailForm.hidden=true;codeForm.hidden=false;controls.hidden=false;el('change-email').hidden=false;el('sign-out').hidden=true;
      msg('Check your inbox or spam folder. Enter the one-time code here.');codes.focus();
    }catch{msg('Couldn’t reach sign-in. Try again in a minute.');}finally{lock(false);if(target)codes.focus();}
  });
  codeForm.addEventListener('submit',async e=>{
    e.preventDefault();if(busy||!api||(!target&&!challenge))return;
    const token=codes.value.trim();if(!/^\d{6,8}$/.test(token)){msg('Enter the digits from your email.');return;}
    lock(true);msg('Checking your code…');
    try{
      let signedResult;
      if(challenge){
        const result=await api.functions.invoke('player-username-login',{
          body:{action:'verify',challenge,code:token}
        });
        if(!result.error&&result.data?.ok&&result.data?.session?.access_token&&result.data?.session?.refresh_token){
          signedResult=await api.auth.setSession(result.data.session);
        }
      } else signedResult=await api.auth.verifyOtp({email:target,token,type:'email'});
      const {data,error}=signedResult||{};
      if(error||!data?.user){msg('That code didn’t work. Try the latest code, or request another.');return;}
      if(!data.user.email_confirmed_at){setVerification('Email verification pending.');msg('Your email isn’t verified yet. Request a new code and try again.');return;}
      shortcutUsername='';challenge='';updateRetryButton();
      const hadClaim=!!pending(); const saved=hadClaim?await saveClaim():false;
      el('change-email').hidden=true;el('sign-out').hidden=false;await signed(data.user.id);
      if(hadClaim&&!saved){msg('Signed in, but your unlock wasn’t saved. Use the save or return button.');return;}
      returnHome(true);
    }catch{msg('Couldn’t finish sign-in. Try again.');}finally{lock(false);}
  });
  el('change-email').addEventListener('click',()=>{codes.value='';target='';shortcutUsername='';challenge='';lastSent=0;updateRetryButton();el('change-email').textContent='Use a different email or request a new code';guest('Enter an email for a new code.');el('account-email').focus();});
  el('sign-out').addEventListener('click',async()=>{if(busy||!api)return;lock(true);try{const {error}=await api.auth.signOut({scope:'local'});if(error){msg('Couldn’t sign out. Try again.');return;}clearPending();returnHome();}finally{lock(false);}});
  claim.addEventListener('click',async()=>{if(busy||!api)return;lock(true);try{if(await saveClaim())await signed();}finally{lock(false);}});
  (async()=>{
    try{
      api=await window.FindPlayer.get();
      if(window.FindPlayer.stored()){
        const {data,error}=await api.auth.getUser();
        if(data?.user?.email_confirmed_at&&!error){
          const next=profileDestination();
          if(next){window.location.replace(new URL(next,window.location.href).href);return;}
          el('change-email').hidden=true;el('sign-out').hidden=false;await signed(data.user.id);return;
        }
      }
      if(initialUsername){shortcutUsername=initialUsername;await requestUsernameCode();}
      else guest();
    }catch{msg('Player sign-in is unavailable right now. You can still play as an unknown user.');}
  })();
})();