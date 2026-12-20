(() => {
  const originScript=document.currentScript?.src;
  if(!originScript||document.getElementById('fu-site-terminal'))return;
  const base=new URL('../',originScript);
  const current=new URL(location.href);
  const isHome=current.pathname===base.pathname||current.pathname===new URL('index.html',base).pathname;
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
  const dock=el('aside','fu-terminal'+(isHome?' fu-terminal-home':''));dock.id='fu-site-terminal';dock.setAttribute('aria-label','DecrypTT0r site navigation');
  const toggle=el('button','fu-terminal-bubble');toggle.type='button';toggle.setAttribute('aria-controls','fu-terminal-panel');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','Open site terminal');toggle.title='Open site terminal';
  // The yellow oval rim and green vortex are drawn separately so only the interior swirls.
  const svgNS='http://www.w3.org/2000/svg';
  function shape(tag,attrs={}){
    const n=document.createElementNS(svgNS,tag);
    for(const [key,value] of Object.entries(attrs))n.setAttribute(key,String(value));
    return n;
  }
  const glyph=shape('svg',{viewBox:'0 0 64 68',class:'fu-portal-icon','aria-hidden':'true',focusable:'false'});
  const defs=shape('defs'),mask=shape('clipPath',{id:'fu-portal-window'});
  mask.append(shape('ellipse',{cx:30,cy:34,rx:10.15,ry:20}));defs.append(mask);
  glyph.append(defs,
    shape('ellipse',{cx:36,cy:34,rx:17.8,ry:28.2,fill:'#d4b91f',stroke:'#11160c','stroke-width':2.4}),
    shape('ellipse',{cx:30,cy:34,rx:17.8,ry:28.2,fill:'#ffed24',stroke:'#11160c','stroke-width':2.2}),
    shape('ellipse',{cx:30,cy:34,rx:12.4,ry:22.5,fill:'#121b0e'}),
    shape('ellipse',{cx:30,cy:34,rx:10.15,ry:20,fill:'#4a9951'}));
  const windowLayer=shape('g',{'clip-path':'url(#fu-portal-window)'});
  const camera=shape('g',{transform:'translate(30 34) scale(.52 1)'});
  const swirl=shape('g',{class:'fu-portal-swirl'});
  // The invisible-size boundary of this disc keeps the rotation centered.
  swirl.append(shape('circle',{r:20.3,fill:'#47873e'}));
  function spiral(phase){
    let line='';
    for(let i=0;i<=82;i++){
      const t=i/82, a=phase+Math.PI*4.6*t, r=1.2+18.7*t;
      line+=(i?' L':'M')+(Math.cos(a)*r).toFixed(2)+' '+(Math.sin(a)*r).toFixed(2);
    }
    return line;
  }
  for(const [phase,color,width] of [[0,'#ffdf39',3.2],[Math.PI,'#c8d64a',2.4],[Math.PI*.55,'#72b64a',1.6]]){
    swirl.append(shape('path',{d:spiral(phase),fill:'none',stroke:color,'stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round'}));
  }
  for(const [x,y,r] of [[-13,-11,1.2],[10,-9,1.45],[15,7,1.1],[-10,11,1.3],[-4,-14,.9],[5,13,.9]]){
    swirl.append(shape('circle',{cx:x,cy:y,r,fill:'#e0ed60'}));
  }
  camera.append(swirl);windowLayer.append(camera);glyph.append(windowLayer);
  toggle.append(glyph);
  const panel=el('div','fu-terminal-panel');panel.hidden=true;panel.id='fu-terminal-panel';
  const top=el('div','fu-terminal-head');const title=el('strong','','DecrypTT0r');
  const close=el('button','fu-terminal-close','Close');close.type='button';top.append(title,close);
  const form=el('form','fu-terminal-form');
  const input=el('input','fu-terminal-input');input.type='text';input.maxLength=120;input.autocomplete='off';input.autocapitalize='none';input.spellcheck=false;input.enterKeyHint='go';input.id='fu-site-command';input.setAttribute('aria-label','Site command');input.placeholder='Type 0helpme';
  const run=el('button','fu-terminal-run','Run');run.type='submit';form.append(input,run);
  const status=el('div','fu-terminal-status');status.setAttribute('role','status');
  const help=el('ul','fu-terminal-help');
  const helpPanel=el('div','fu-terminal-help-panel');helpPanel.hidden=true;
  const links=el('div','fu-terminal-links');
  const profile=document.getElementById('profile-card'),profileSources=document.getElementById('profile-action-sources');
  const profileStatus=document.getElementById('profile-status');
  const profileMenu=el('section','fu-profile-menu');profileMenu.hidden=true;
  const profileTitle=el('strong','','Profile commands');
  const profileHelp=el('ul','fu-terminal-help fu-profile-help');
  profileMenu.append(profileTitle,profileHelp);
  let reportProfile=false;
  const profileActions=new Map();
  const profileRows=[
    ['0editprofile','edit-profile','Edit profile',true],
    ['0copyprofile','copy-profile','Copy profile link',false],
    ['0username','manage-profile','Manage my username',true],
    ['0achievements','my-achievements','My achievements',true],
    ['0followplayer','follow-player','Follow player',false]
  ];
  if(profile&&profileSources){
    toggle.id='profile-portal-trigger';
    for(const [cmd,id,label,closes] of profileRows){
      const source=document.getElementById(id);
      if(!source||!profileSources.contains(source))continue;
      const row=el('li'), key=el('code','',cmd), button=el('button','fu-terminal-mini',label);
      button.type='button';row.append(key,button);profileHelp.append(row);
      profileActions.set(cmd,{row,button,source,label,closes});
      button.addEventListener('click',()=>void command(cmd));
    }
    const changes=new MutationObserver(syncProfileMenu);
    changes.observe(profile,{attributes:true,attributeFilter:['hidden']});
    changes.observe(profileSources,{attributes:true,attributeFilter:['hidden','disabled','aria-expanded'],subtree:true,childList:true,characterData:true});
    if(profileStatus)new MutationObserver(()=>{
      const message=profileStatus.textContent.trim();
      if(reportProfile&&!panel.hidden&&!profile.hidden&&message)line(message);
    }).observe(profileStatus,{childList:true,characterData:true,subtree:true});
  }
  function syncProfileMenu(){
    let any=false;
    for(const a of profileActions.values()){
      const visible=!profile.hidden&&!a.source.hidden;
      a.row.hidden=!visible;a.button.disabled=!!a.source.disabled;
      const label=a.source.textContent.trim()||a.label;
      if(a.button.textContent!==label)a.button.textContent=label;
      if(a.source.hasAttribute('aria-expanded'))a.button.setAttribute('aria-expanded',a.source.getAttribute('aria-expanded'));
      any||=visible;
    }
    profileMenu.hidden=!any;
  }
  syncProfileMenu();
  helpPanel.append(profileMenu,help);
  panel.append(top,form,status,helpPanel,links);dock.append(panel,toggle);document.body.append(dock);
  const routes=Object.freeze({
    '0home':'','0account':'pages/account.html','0profile':'pages/profile.html',
    '0achievements':'pages/achievements.html','0vault':'pages/account.html',
    '0tpp':'pages/personality.html','0scan':'pages/personality.html','0follow the code':'pages/signal-01.html'
  });
  const helpItems=[
    ['0home','Main terminal'],['0profile','Your profile'],['0account','Sign in or manage account'],
    ['0achievements','Achievements and socials'],['0vault','Private Vault'],
    ['0library','Archive'],['0socials','Brand socials'],
    ['#Username','A player profile or sign-in']
  ];
  for(const [code,label] of helpItems){const row=el('li');row.append(el('code','',code),el('span','',label));help.append(row);}
  for(const [cmd,title] of [['0home','Home'],['0profile','Profile'],['0helpme','Commands']]){
    const shortcut=el('button','fu-terminal-mini',title);shortcut.type='button';shortcut.addEventListener('click',()=>void command(cmd));links.append(shortcut);
  }
  function open(opened){
    panel.hidden=!opened;toggle.setAttribute('aria-expanded',String(opened));toggle.setAttribute('aria-label',opened?'Close site terminal':'Open site terminal');toggle.title=opened?'Close site terminal':'Open site terminal';
    if(opened){syncProfileMenu();input.focus();}else{reportProfile=false;helpPanel.hidden=true;toggle.focus();}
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
    helpPanel.hidden=true;reportProfile=false;line('');
    if(!entry){line('Enter a site command or type 0helpme.');input.focus();return;}
    if(cmd==='0helpme'){helpPanel.hidden=false;return;}
    const action=profileActions.get(cmd);
    if(action){
      if(!profile.hidden&&!action.source.hidden){
        if(action.source.disabled){line('That profile action is busy. Try again shortly.');return;}
        if(action.closes)open(false);else reportProfile=true;
        action.source.click();return;
      }
      if(cmd!=='0achievements'){line('That command is not available on this profile.');return;}
    }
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