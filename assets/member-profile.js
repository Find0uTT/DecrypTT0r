(() => {
  const get=id=>document.getElementById(id);
  const status=get('profile-status'),card=get('profile-card'),signin=get('signin-profile');
  const create=get('create-handle'),manage=get('manage-profile');
  const valid=/^[A-Za-z0-9][A-Za-z0-9_]{2,19}$/;
  let revision=0;
  const set=text=>{status.textContent=text;};
  function requested(){
    try {const value=decodeURIComponent(location.hash.slice(1));return value&&valid.test(value)?value:'';}catch{return '';}
  }
  function hide(){
    card.hidden=true;
    get('profile-handle').textContent='';
    get('profile-context').textContent='';
    create.hidden=true;manage.hidden=true;signin.hidden=true;
  }
  signin.addEventListener('click',()=>{
    try{sessionStorage.setItem('find0utt.profile-return.v1',JSON.stringify({username:requested(),at:Date.now()}));}catch{}
  });
  async function render(){
    const turn=++revision;hide();
    if(!window.FindPlayer?.stored()){set('Sign in to view player profiles.');signin.hidden=false;return;}
    set('Checking sign-in…');
    try {
      const api=await window.FindPlayer.get();
      const {data:session,error:sessionError}=await api.auth.getSession();
      if(turn!==revision)return;
      if(sessionError){set('Couldn’t check your session. Try reloading or sign in again.');signin.hidden=false;return;}
      if(!session?.session){set('Sign in to view player profiles.');signin.hidden=false;return;}
      const name=requested();
      if(location.hash&&!name){set('Enter a full player handle in the terminal.');return;}
      const {data,error}=await api.rpc('find0utt_member_profile',{p_username:name||null});
      if(turn!==revision)return;
      if(error?.code==='42501'||error?.code==='PGRST301'){set('Sign in to view player profiles.');signin.hidden=false;return;}
      if(error?.code==='P0001'){set('Too many profile lookups. Try again in a minute.');return;}
      if(error){set('Couldn’t open this profile. Try reloading.');return;}
      if(!data||!valid.test(data.username||'')){
        set(name?'No player found with that username.':'Choose a username to bring your profile online.');
        create.hidden=!!name;return;
      }
      get('profile-handle').textContent='#'+data.username;
      get('profile-context').textContent=data.mine?'This is your member profile.':'Visible to signed-in #Find0uTT players.';
      manage.hidden=!data.mine;card.hidden=false;set('');
    }catch{if(turn===revision)set('Player profiles aren’t available right now. Try reloading.');}
  }
  window.addEventListener('hashchange',render);
  window.addEventListener('pageshow',e=>{if(e.persisted)void render();});
  window.addEventListener('storage',e=>{if(e.key==='find0utt-player-v1'||e.key===null)void render();});
  void render();
})();