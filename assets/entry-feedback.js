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
  window.FindEntryFeedback={clear,invalid};
})();
