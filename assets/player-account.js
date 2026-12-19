(() => {
  const el=id=>document.getElementById(id), msg=(txt)=>{el('account-note').textContent=txt;};
  const emailForm=el('email-form'), codeForm=el('code-form'), vault=el('player-vault'), codes=el('account-code'), claim=el('claim-button'), controls=el('account-controls');
  const itemKey='find0utt.pending-claim.v1', title=t=>t.charAt(0).toUpperCase()+t.slice(1)+' Project Tee';
  const allowed=/^(alpha|beta|sigma|gamma|delta|omega)$/;
  let api, target='',busy=false,lastSent=0;
  const profile=el('player-profile'), profileForm=el('profile-form'), profileName=el('profile-name');
  const profileSave=el('profile-save'), profileNote=el('profile-note'), profileRetry=el('profile-retry');
  const validUsername=/^[A-Za-z0-9][A-Za-z0-9_]{2,19}$/;
  const reservedUsernames=new Set(['admin','administrator','staff','support','system','root','find0utt','guest','player','moderator']);
  let profileOwner=null, profileCurrent=null, profileReady=false, profileBusy=false, profileTurn=0;
  function setProfileControls(){
    const disabled=busy||profileBusy||!profileReady;
    profileName.disabled=disabled;
    profileSave.disabled=disabled;
    profileRetry.disabled=busy||profileBusy||!profileOwner;
  }
  function profileMessage(text){profileNote.textContent=text;}
  const readProfile=id=>api.from('player_profiles').select('username').eq('player_id',id).maybeSingle();
  function profileUnavailable(){
    profileReady=false;
    profileRetry.hidden=false;
    profileMessage('Couldn’t load your username. Your sign-in and Vault still work.');
  }
  async function loadProfile(id){
    const turn=++profileTurn;
    profileOwner=id;profileCurrent=null;profileReady=false;profileBusy=true;
    profile.hidden=false;profileForm.hidden=true;profileRetry.hidden=true;profileName.value='';
    profileMessage('Loading your username…');setProfileControls();
    try{
      const {data,error}=await readProfile(id);
      if(turn!==profileTurn)return;
      if(error||(data&&!validUsername.test(data.username||''))){profileUnavailable();return;}
      profileCurrent=data?.username||null;profileReady=true;profileName.value=profileCurrent||'';
      profileForm.hidden=false;profileMessage(profileCurrent?'This is the name shown on your terminal.':'No username yet. You can keep using the site without one.');
    }catch{if(turn===profileTurn)profileUnavailable();}
    finally{if(turn===profileTurn){profileBusy=false;setProfileControls();}}
  }
  function hideProfile(){
    profileTurn++; profileOwner=null;profileCurrent=null;profileReady=false;profileBusy=false;
    profile.hidden=true;profileName.value='';setProfileControls();
  }
  profileRetry.addEventListener('click',()=>{if(profileOwner&&!busy&&!profileBusy)void loadProfile(profileOwner);});
  profileForm.addEventListener('submit',async e=>{
    e.preventDefault();if(!api||!profileOwner||!profileReady||profileBusy||busy)return;
    const username=profileName.value.trim();
    if(!validUsername.test(username)){profileMessage('Use 3 to 20 letters, numbers, or underscores, starting with a letter or number.');return;}
    if(reservedUsernames.has(username.toLowerCase())){profileMessage('That username is reserved. Try a different one.');return;}
    if(username===profileCurrent){profileName.value=username;profileMessage('That’s already your username.');return;}
    const id=profileOwner, turn=++profileTurn;
    profileBusy=true;setProfileControls();profileMessage('Saving your username…');
    try {
      const table=api.from('player_profiles');
      const write=profileCurrent===null?table.insert({username}):table.update({username}).eq('player_id',id);
      const {data,error}=await write.select('username').maybeSingle();
      if(turn!==profileTurn)return;
      if(error?.code==='23505'){
        if(profileCurrent===null){
          const latest=await readProfile(id);
          if(turn!==profileTurn)return;
          if(!latest.error&&validUsername.test(latest.data?.username||'')){
            profileCurrent=latest.data.username;
            if(profileCurrent===username){
              profileName.value=username;profileMessage('Username saved.');return;
            }
            profileMessage('This account now has a username. Review your choice and save again to change it.');return;
          }
        }
        profileMessage('That username is taken. Try a different one.');return;
      }
      if(error?.code==='23514'){profileMessage('That username is reserved or not allowed. Try a different one.');return;}
      if(error){profileMessage('Couldn’t save your username. Try again.');return;}
      if(!data){profileReady=false;profileRetry.hidden=false;profileMessage('No profile was updated. Reload your username and try again.');return;}
      if(data.username!==username){profileMessage('The save could not be verified. Reload the page before trying again.');return;}
      profileCurrent=username;profileName.value=username;profileMessage('Username saved.');
    }catch{if(turn===profileTurn)profileMessage('Couldn’t save your username. Try again.');}
    finally{if(turn===profileTurn){profileBusy=false;setProfileControls();}}
  });
  const pending=()=>{try{const d=JSON.parse(sessionStorage.getItem(itemKey)||'null');return d&&allowed.test(d.type)&&Number.isFinite(d.at)&&Date.now()-d.at>=0&&Date.now()-d.at<1200000?d.type:null;}catch{return null;}};
  const clearPending=()=>{try{sessionStorage.removeItem(itemKey);}catch{}};
  const lock=value=>{busy=value;[...emailForm.elements,...codeForm.elements,claim,el('sign-out')].forEach(x=>x.disabled=value);setProfileControls();};
  function guest(text){hideProfile();emailForm.hidden=false;vault.hidden=true;codeForm.hidden=true;controls.hidden=true;msg(text||'Enter your email to get a one-time sign-in code.');}
  async function signed(id){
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
  function returnHome(){window.location.replace(new URL('../',window.location.href).href);}
  emailForm.addEventListener('submit',async e=>{
    e.preventDefault();if(busy||!api)return;
    if(Date.now()-lastSent<60000){msg('Wait a minute before requesting a new code.');return;}
    const email=el('account-email').value.trim();if(!email)return;
    lock(true);msg('Sending your sign-in code…');
    try{
      const {error}=await api.auth.signInWithOtp({email,options:{shouldCreateUser:true}});
      if(error){msg('Couldn’t send a code right now. Check the address and try again in a minute.');return;}
      lastSent=Date.now();target=email;emailForm.hidden=true;codeForm.hidden=false;controls.hidden=false;el('change-email').hidden=false;el('sign-out').hidden=true;
      msg('Check your inbox or spam folder. Enter the one-time code here.');codes.focus();
    }catch{msg('Couldn’t reach sign-in. Try again in a minute.');}finally{lock(false);if(target)codes.focus();}
  });
  codeForm.addEventListener('submit',async e=>{
    e.preventDefault();if(busy||!api||!target)return;
    const token=codes.value.trim();if(!/^\d{6,8}$/.test(token)){msg('Enter the digits from your email.');return;}
    lock(true);msg('Checking your code…');
    try{
      const {data,error}=await api.auth.verifyOtp({email:target,token,type:'email'});
      if(error||!data?.user){msg('That code didn’t work. Try the latest code, or request another.');return;}
      const hadClaim=!!pending(); const saved=hadClaim?await saveClaim():false;
      el('change-email').hidden=true;el('sign-out').hidden=false;await signed(data.user.id);
      if(hadClaim&&!saved){msg('Signed in, but your unlock wasn’t saved. Use the save or return button.');return;}
      returnHome();
    }catch{msg('Couldn’t finish sign-in. Try again.');}finally{lock(false);}
  });
  el('change-email').addEventListener('click',()=>{codes.value='';target='';guest('Enter an email for a new code.');el('account-email').focus();});
  el('sign-out').addEventListener('click',async()=>{if(busy||!api)return;lock(true);try{const {error}=await api.auth.signOut({scope:'local'});if(error){msg('Couldn’t sign out. Try again.');return;}clearPending();returnHome();}finally{lock(false);}});
  claim.addEventListener('click',async()=>{if(busy||!api)return;lock(true);try{if(await saveClaim())await signed();}finally{lock(false);}});
  (async()=>{
    try{
      api=await window.FindPlayer.get();
      if(window.FindPlayer.stored()){
        const {data,error}=await api.auth.getUser();
        if(data?.user&&!error){el('change-email').hidden=true;el('sign-out').hidden=false;await signed(data.user.id);return;}
      }
      guest();
    }catch{msg('Player sign-in is unavailable right now. You can still play as a guest.');}
  })();
})();