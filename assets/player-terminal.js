(() => {
  if (!window.FindPlayer?.stored()) return;
  window.FindPlayer.get().then(async api=>{
    const update=async ()=>{const {data,error}=await api.auth.getUser();const signed=!!data?.user&&!error;const p=document.getElementById('terminal-player');if(p)p.textContent=signed?'player':'guest';};
    const subscription=api.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){const p=document.getElementById('terminal-player');if(p)p.textContent='guest';}else if(event==='SIGNED_IN')setTimeout(()=>void update(),0);});
    void update();
    window.addEventListener('pageshow',event=>{if(event.persisted)void update();});
  }).catch(()=>{});
})();