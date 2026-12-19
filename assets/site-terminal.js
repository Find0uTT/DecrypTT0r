(() => {
  const originScript=document.currentScript?.src;
  if(!originScript||document.getElementById('fu-site-terminal'))return;
  const base=new URL('../',originScript);
  const current=new URL(location.href);
  const isHome=current.pathname===base.pathname||current.pathname===new URL('index.html',base).pathname;
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
  const dock=el('aside','fu-terminal'+(isHome?' fu-terminal-home':''));dock.id='fu-site-terminal';dock.setAttribute('aria-label','DecrypTT0r site navigation');
  const toggle=el('button','fu-terminal-bubble');toggle.type='button';toggle.setAttribute('aria-controls','fu-terminal-panel');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','Open site terminal');toggle.title='Open site terminal';
  const glyph=el('span','fu-terminal-glyph','>_');glyph.setAttribute('aria-hidden','true');toggle.append(glyph);
  const panel=el('div','fu-terminal-panel');panel.hidden=true;panel.id='fu-terminal-panel';
  const top=el('div','fu-terminal-head');const title=el('strong','','DecrypTT0r');
  const close=el('button','fu-terminal-close','Close');close.type='button';top.append(title,close);
  const form=el('form','fu-terminal-form');
  const input=el('input','fu-terminal-input');input.type='text';input.maxLength=120;input.autocomplete='off';input.autocapitalize='none';input.spellcheck=false;input.enterKeyHint='go';input.id='fu-site-command';input.setAttribute('aria-label','Site command');input.placeholder='Type 0helpme';
  const run=el('button','fu-terminal-run','Run');run.type='submit';form.append(input,run);
  const status=el('div','fu-terminal-status');status.setAttribute('role','status');
  const help=el('ul','fu-terminal-help');help.hidden=true;
  const links=el('div','fu-terminal-links');
  panel.append(top,form,status,help,links);dock.append(panel,toggle);document.body.append(dock);
  const routes=Object.freeze({
    '0home':'','0account':'pages/account.html','0profile':'pages/profile.html',
    '0achievements':'pages/achievements.html','0vault':'pages/account.html',
    '0scan':'pages/personality.html','0follow the code':'pages/signal-01.html'
  });
  const helpItems=[
    ['0home','Main terminal'],['0profile','Your profile'],['0account','Sign in or manage account'],
    ['0achievements','Achievements and socials'],['0vault','Private Vault'],['0scan','Personality Scan'],
    ['0follow the code','Signal 01'],['0library','Archive'],['0socials','Brand socials'],
    ['#Username','A player profile or sign-in']
  ];
  for(const [code,label] of helpItems){const row=el('li');row.append(el('code','',code),el('span','',label));help.append(row);}
  for(const [cmd,title] of [['0home','Home'],['0profile','Profile'],['0helpme','Commands']]){
    const shortcut=el('button','fu-terminal-mini',title);shortcut.type='button';shortcut.addEventListener('click',()=>void command(cmd));links.append(shortcut);
  }
  function open(opened){
    panel.hidden=!opened;toggle.setAttribute('aria-expanded',String(opened));toggle.setAttribute('aria-label',opened?'Close site terminal':'Open site terminal');toggle.title=opened?'Close site terminal':'Open site terminal';
    if(opened)input.focus();else toggle.focus();
  }
  toggle.addEventListener('click',()=>open(panel.hidden));close.addEventListener('click',()=>open(false));
  dock.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!panel.hidden){ev.preventDefault();open(false);}});
  form.addEventListener('submit',ev=>{ev.preventDefault();void command(input.value);});
  const jump=path=>location.assign(new URL(path,base).href);
  function line(text){status.replaceChildren();status.textContent=text;}
  function unlocked(){try{if(localStorage.getItem('find0utt.signal-01')==='complete')return true;}catch{}try{return sessionStorage.getItem('find0utt.signal-01')==='complete';}catch{return false;}}
  function relay(entry){
    if(isHome&&window.FindRootTerminal?.run){open(false);window.FindRootTerminal.run(entry);return;}
    try{sessionStorage.setItem('find0utt.site-command.v1',JSON.stringify({entry,at:Date.now()}));jump('#site-command');}
    catch{line('Open the full terminal to run that code.');}
  }
  let busy=false;
  async function playerRoute(name){
    const auth=window.FindPlayer;
    const p='pages/account.html';
    if(!auth){line('Sign-in is unavailable. Try 0account.');return;}
    if(auth.stored()){
      const api=await auth.get();const {data,error}=await api.auth.getSession();
      if(error){line('Couldn’t check sign-in. Try 0account.');return;}
      if(data?.session){jump('pages/profile.html#'+encodeURIComponent(name));return;}
    }
    try{sessionStorage.setItem('find0utt.username-login.v1',JSON.stringify({username:name,at:Date.now()}));}catch{}
    jump(p);
  }
  async function command(value){
    if(busy)return;
    const entry=String(value||'').trim();
    const raw=entry.toLowerCase().replace(/\s+/g,' ');
    const cmd=raw==='0help'?'0helpme':raw;
    help.hidden=true;line('');
    if(!entry){line('Enter a site command or type 0helpme.');input.focus();return;}
    if(cmd==='0helpme'){help.hidden=false;return;}
    if(Object.hasOwn(routes,cmd)){jump(routes[cmd]);return;}
    if(cmd==='0library'){if(unlocked())jump('pages/archive.html?view=terminal');else line('Archive locked. Complete Signal 01 first.');return;}
    if(cmd==='0socials'){
      for(const [name,url] of [['X','https://x.com/Find0UTT'],['Instagram','https://www.instagram.com/find0utt_/?hl=en-gb'],['TikTok','https://www.tiktok.com/@.find0utt']]){
        const a=el('a','fu-terminal-social',name);a.href=url;a.target='_blank';a.rel='noopener noreferrer';status.append(a);
      }return;
    }
    if(cmd==='0logouTT'.toLowerCase()){
      const auth=window.FindPlayer;
      if(!auth?.stored()){line('You’re already signed out.');return;}
      busy=true;run.disabled=true;
      try{const api=await auth.get();const {error}=await api.auth.signOut({scope:'local'});if(error){line('Couldn’t sign out. Try again.');return;}
        try{sessionStorage.removeItem('find0utt.pending-claim.v1');}catch{}jump('');
      }catch{line('Couldn’t sign out. Try again.');}
      finally{busy=false;run.disabled=false;}
      return;
    }
    if(/^[#@][A-Za-z0-9][A-Za-z0-9_]{2,19}$/.test(entry)){
      busy=true;run.disabled=true;
      try{await playerRoute(entry.slice(1));}catch{line('Couldn’t check sign-in. Try 0account.');}
      finally{busy=false;run.disabled=false;}return;
    }
    if((/^0[a-z][a-z0-9 _-]*$/i.test(entry)&&/^(0start|0answer\b|0hint|0signal|0read\b|0find\b|0exit|0unlock|0share|0save)\b/i.test(entry))&&document.getElementById('shell-input')){
      line('Use this page’s puzzle terminal for that command.');document.getElementById('shell-input').focus();return;
    }
    if(entry.length<=120){relay(entry);return;}
    line('That command is too long.');
  }
})();