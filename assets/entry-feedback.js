(() => {
  const active = new WeakMap();
  const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  function clear(input){
    const previous=active.get(input);
    if(previous){
      clearTimeout(previous.timer);
      previous.animation?.cancel();
      active.delete(input);
    }
    input.classList.remove('entry-invalid');
    input.removeAttribute('aria-invalid');
  }
  function invalid(input){
    clear(input);
    input.classList.add('entry-invalid');
    input.setAttribute('aria-invalid','true');
    let animation;
    if(!motion?.matches&&typeof input.animate==='function'){
      try{
        animation=input.animate(
          [0,-8,7,-5,4,-2,0].map(x=>({transform:'translateX('+x+'px)'})),
          {duration:315,easing:'ease-out'}
        );
      }catch{}
    }
    const current={animation,timer:setTimeout(()=>{
      if(active.get(input)!==current)return;
      input.classList.remove('entry-invalid');
      active.delete(input);
    },395)};
    active.set(input,current);
  }
  const soundURL = new URL('entry-error.mp3?v=louder-1', document.currentScript.src).href;
  const soundKey = 'find0utt.entry-sound-muted.v1';
  const controls = [...document.querySelectorAll('[data-entry-sound]')];
  let muted = false, audio;
  function storedMute(){
    try { return localStorage.getItem(soundKey) === '1'; } catch {}
    try { return sessionStorage.getItem(soundKey) === '1'; } catch { return muted; }
  }
  function applyMute(){
    for(const button of controls){
      button.hidden=false;
      button.setAttribute('aria-pressed',String(!muted));
      button.textContent=muted?'Sound Off':'Sound On';
    }
    if(muted)audio?.pause();
  }
  function prepareAudio(){
    if(!audio&&!muted&&typeof Audio==='function'){
      audio=new Audio();
      audio.preload='auto';
      audio.volume=0.42;
      audio.src=soundURL;
    }
    return audio;
  }
  function play(){
    if(muted)return;
    try{
      const clip=prepareAudio();
      if(!clip)return;
      clip.pause();
      if(clip.readyState>0)clip.currentTime=0;
      clip.play()?.catch(()=>{});
    }catch{}
  }
  muted=storedMute();applyMute();
  try{prepareAudio();}catch{}
  for(const button of controls){
    button.addEventListener('click',()=>{
      muted=!muted;
      try{localStorage.setItem(soundKey,muted?'1':'0');}
      catch{try{sessionStorage.setItem(soundKey,muted?'1':'0');}catch{}}
      applyMute();
      try{prepareAudio();}catch{}
    });
  }
  window.addEventListener('storage',event=>{
    if(event.key===soundKey||event.key===null){muted=storedMute();applyMute();}
  });
  window.addEventListener('pagehide',()=>audio?.pause());
  window.addEventListener('pageshow',event=>{if(event.persisted){muted=storedMute();applyMute();}});
  window.FindEntryFeedback={clear,invalid(input){invalid(input);play();}};
})();
