(() => {
  const player=document.getElementById('terminal-player');
  if(!player||!window.FindPlayer)return;
  const valid=/^[A-Za-z0-9][A-Za-z0-9_]{2,19}$/;
  let api,pending,revision=0;
  const show=(text,look='')=>{
    if(window.FindHandleLook)window.FindHandleLook.render(player,text,look);
    else player.textContent=text;
  };
  const showGuest=()=>{++revision;show('unknown user');};
  async function signOut(){
    try {
      if(!api&&!window.FindPlayer.stored()){showGuest();return 'guest';}
      const client=api||await window.FindPlayer.get();
      const {data,error}=await client.auth.getSession();
      if(error)return 'failed';
      if(!data?.session){showGuest();return 'guest';}
      const result=await client.auth.signOut({scope:'local'});
      if(result.error)return 'failed';
      showGuest();
      try{sessionStorage.removeItem('find0utt.pending-claim.v1');}catch{}
      return 'signed-out';
    }catch{return 'failed';}
  }
  async function sessionState(){
    try{
      const client=api||await window.FindPlayer.get();
      const {data,error}=await client.auth.getSession();
      if(error)return 'unavailable';
      return data?.session?'member':'guest';
    }catch{return 'unavailable';}
  }
  async function recordReveal(code){
    if(!window.FindPlayer.stored())return;
    try{
      const client=api||await window.FindPlayer.get();
      const {data}=await client.auth.getSession();
      if(!data?.session)return;
      await client.rpc('find0utt_record_profile_code',{p_code:code});
    }catch{}
  }
  window.FindPlayerTerminal={signOut,sessionState,recordReveal};
  async function update(){
    const turn=++revision;
    let verified=false;
    try{
      const {data,error}=await api.auth.getUser();
      if(turn!==revision)return;
      if(error||!data?.user?.id){show('unknown user');return;}
      verified=true;
      show('player');
      const result=await api.rpc('find0utt_terminal_identity');
      if(turn!==revision)return;
      if(!result.error&&valid.test(result.data?.username||''))show('#'+result.data.username,result.data.founder===true?'founder-crown':'');
    }catch{
      if(turn===revision&&!verified)show('unknown user');
    }
  }
  function start(){
    if(!window.FindPlayer.stored()){showGuest();return;}
    if(api){void update();return;}
    if(!pending)pending=window.FindPlayer.get().then(client=>{
      api=client;
      api.auth.onAuthStateChange(event=>{
        if(event==='SIGNED_OUT')showGuest();
        else if(event==='SIGNED_IN'||event==='USER_UPDATED')setTimeout(()=>void update(),0);
      });
      void update();
    }).catch(()=>{}).finally(()=>{pending=null;});
  }
  window.addEventListener('pageshow',event=>{if(event.persisted)start();});
  window.addEventListener('storage',event=>{if(event.key==='find0utt-player-v1'||event.key===null)start();});
  start();
})();