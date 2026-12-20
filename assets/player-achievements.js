(() => {
  const by=id=>document.getElementById(id);
  const platforms={
    x:{label:'X',origin:'https://x.com',host:'x.com',prefix:'',handle:/^[A-Za-z0-9_]{1,15}$/},
    instagram:{label:'Instagram',origin:'https://www.instagram.com',host:'www.instagram.com',prefix:'',handle:/^[A-Za-z0-9_.]{1,30}$/},
    tiktok:{label:'TikTok',origin:'https://www.tiktok.com',host:'www.tiktok.com',prefix:'@',handle:/^[A-Za-z0-9_.]{2,24}$/},
    youtube:{label:'YouTube',origin:'https://www.youtube.com',host:'www.youtube.com',prefix:'@',handle:/^[A-Za-z0-9_.-]{3,30}$/},
  };
  function canonical(platform,value){
    if(!Object.hasOwn(platforms,platform)||typeof value!=='string')return null;
    const info=platforms[platform], input=value.trim();
    if(!input||input.length>260)return null;
    let handle=input.replace(/^@/,'');
    if(input.includes('/')||input.includes(':')||input.includes('?')||input.includes('#')){
      if(!/^https:\/\//i.test(input)||/[\s\\]/.test(input))return null;
      let url;
      try{url=new URL(input);}catch{return null;}
      const host=url.hostname.toLowerCase();
      const base=info.host.replace(/^www\./,'');
      if(url.protocol!=='https:'||url.username||url.password||url.port||
        (host!==base&&host!=='www.'+base))return null;
      const path=url.pathname.replace(/\/$/,'');
      if(platform==='youtube'&&/^\/channel\/UC[A-Za-z0-9_-]{22}$/.test(path))return info.origin+path;
      const prefix='/'+info.prefix;
      if(!path.startsWith(prefix))return null;
      handle=path.slice(prefix.length);
    }
    if(!info.handle.test(handle))return null;
    return info.origin+'/'+info.prefix+handle;
  }

  function node(tag,text,className){
    const result=document.createElement(tag);
    if(text)result.textContent=text;
    if(className)result.className=className;
    return result;
  }
  const socials=by('social-editor'), linksStatus=by('socials-status'), retry=by('reload-links');
  const rowByPlatform=new Map();
  const signedIn=by('player-content'), signedOut=by('sign-in-action'), status=by('page-status');
  const milestone=by('vault-status'), shareButton=by('share-open'), share=by('achievement-share');
  const draft=by('achievement-draft'), shareStatus=by('share-status');
  const shareText='I earned First Vault Unlock by saving my shirt concept in The Pers0nality ProjecTT. #Find0uTT';
  const gameURL='https://find0utt.com/pages/personality.html';
  let api,verified=false,revision=0,subscribed=false,loadingLinks=0,earned=false,owner=null;

  for(const [platform,info] of Object.entries(platforms)){
    const form=node('form','','social-row');form.method='post';
    const label=node('label',info.label+' handle or profile URL');label.htmlFor='social-'+platform;
    const input=node('input');input.id='social-'+platform;input.name='profile';input.type='text';input.maxLength=260;
    input.autocomplete='off';input.autocapitalize='none';input.spellcheck=false;input.placeholder='@handle or https://…';
    const saved=node('a','Open saved '+info.label+' profile');saved.hidden=true;saved.target='_blank';saved.rel='noopener noreferrer';
    const actions=node('div','','social-input');
    const save=node('button','Save');save.type='submit';save.setAttribute('aria-label','Save '+info.label+' link');
    const remove=node('button','Remove');remove.type='button';remove.hidden=true;remove.setAttribute('aria-label','Remove '+info.label+' link');
    const note=node('p','','line');note.setAttribute('role','status');
    actions.append(input,save,remove);form.append(label,actions,saved,note);socials.append(form);
    const row={input,save,remove,saved,note,url:null,busy:false};
    rowByPlatform.set(platform,row);
    form.addEventListener('submit',event=>{event.preventDefault();void saveLink(platform);});
    remove.addEventListener('click',()=>void removeLink(platform));
  }

  function showRow(row,url){
    row.url=url;
    row.input.value=url||'';
    row.remove.hidden=!url;
    row.saved.hidden=!url;
    if(url)row.saved.href=url;else row.saved.removeAttribute('href');
  }
  function lockRow(row,busy){
    row.busy=busy;
    row.input.disabled=busy;
    row.save.disabled=busy;
    row.remove.disabled=busy;
  }
  function findingState(data){
    const count=Math.max(0,Math.min(8,Number(data?.found)||0));
    return data?.earned===true?{text:'Achievement unlocked. Finding0uTT complete.',earned:true}:
      {text:count+' / 8 reveal pages discovered.',earned:false};
  }
  async function readFinding(){
    const turn=revision, status=by('eight-reveals-status'), reward=by('eight-reveals-reward');
    status.textContent='Checking your discoveries…';reward.hidden=true;
    try{
      const {data,error}=await api.rpc('find0utt_my_eight_reveals');
      if(turn!==revision)return;
      if(error||!data)throw Error('No progress returned');
      const state=findingState(data);
      status.textContent=state.text;reward.hidden=!state.earned;
    }catch{if(turn===revision)status.textContent='Couldn’t check your discoveries. Refresh to try again.';}
  }
  function zodiacState(data){
    const signs={aries:'Aries ♈',taurus:'Taurus ♉',gemini:'Gemini ♊',cancer:'Cancer ♋',leo:'Leo ♌',virgo:'Virgo ♍',libra:'Libra ♎',scorpio:'Scorpio ♏',sagittarius:'Sagittarius ♐',capricorn:'Capricorn ♑',aquarius:'Aquarius ♒',pisces:'Pisces ♓'};
    const sign=Object.hasOwn(signs,data?.eligible_sign)?signs[data.eligible_sign]:null;
    return data?.earned===true?{title:'Achievement unlocked.',detail:sign?'Your '+sign+' shirt is unlocked. Checkout opens when that shirt drops.':'Your achievement is saved. Add your birthday again to match a shirt.'}:{title:'Locked. Save your birth month and day to unlock the shirt for your sign.',detail:''};
  }
  function showZodiac(title,detail=''){
    by('zodiac-achievement-status').textContent=title;
    const shirt=by('zodiac-shirt-status');shirt.textContent=detail;shirt.hidden=!detail;
  }
  async function readZodiac(){
    const turn=revision;
    showZodiac('Checking your zodiac unlock…');
    try{
      const {data,error}=await api.rpc('find0utt_my_zodiac_unlock');
      if(turn!==revision)return;
      if(error||!data){showZodiac('Couldn’t check this achievement. Refresh to try again.');return;}
      const reward=zodiacState(data);
      showZodiac(reward.title,reward.detail);
    }catch{if(turn===revision)showZodiac('Couldn’t check this achievement. Refresh to try again.');}
  }
  function guest(message){
    showZodiac('Checking your zodiac unlock…');
    verified=false;owner=null;revision++;loadingLinks++;
    earned=false;share.hidden=true;draft.value='';shareStatus.textContent='';
    signedIn.hidden=true;signedOut.hidden=false;status.textContent=message;
    for(const row of rowByPlatform.values()){lockRow(row,false);showRow(row,null);row.note.textContent='';}
  }
  function unavailable(){
    linksStatus.textContent='Couldn’t load your links. Please reload to try again.';
    socials.hidden=true;retry.hidden=false;
  }
  async function readLinks(){
    const turn=revision, request=++loadingLinks;
    retry.hidden=true;socials.hidden=true;linksStatus.textContent='Loading your links…';
    try{
      const {data,error}=await api.from('player_socials').select('platform,profile_url');
      if(turn!==revision||request!==loadingLinks)return;
      if(error||!Array.isArray(data)){unavailable();return;}
      for(const row of rowByPlatform.values()){showRow(row,null);row.note.textContent='';}
      for(const entry of data){
        const row=rowByPlatform.get(entry.platform);
        const url=canonical(entry.platform,entry.profile_url);
        if(row&&url)showRow(row,url);
      }
      linksStatus.textContent='Add, update, or remove links below.';
      socials.hidden=false;
    }catch{if(turn===revision&&request===loadingLinks)unavailable();}
  }
  async function saveLink(platform){
    const row=rowByPlatform.get(platform),turn=revision;
    if(!verified||socials.hidden||row.busy)return;
    const url=canonical(platform,row.input.value);
    if(!url){row.note.textContent='Enter a valid '+platforms[platform].label+' handle or HTTPS profile link.';return;}
    if(row.url===url){row.input.value=url;row.note.textContent='That link is already saved.';return;}
    lockRow(row,true);row.note.textContent='Saving…';
    try{
      const {data,error}=await api.from('player_socials')
        .upsert({platform,profile_url:url},{onConflict:'player_id,platform',defaultToNull:false})
        .select('platform,profile_url').maybeSingle();
      if(turn!==revision)return;
      if(error||data?.platform!==platform||data?.profile_url!==url){row.note.textContent='Couldn’t save this link. Try again.';return;}
      showRow(row,url);row.note.textContent='Link saved.';
    }catch{if(turn===revision)row.note.textContent='Couldn’t save this link. Try again.';}
    finally{if(turn===revision)lockRow(row,false);}
  }
  async function removeLink(platform){
    const row=rowByPlatform.get(platform),turn=revision;
    if(!verified||socials.hidden||row.busy||!row.url)return;
    lockRow(row,true);row.note.textContent='Removing…';
    try{
      const {data,error}=await api.from('player_socials').delete().eq('platform',platform).select('platform');
      if(turn!==revision)return;
      if(error||!Array.isArray(data)){row.note.textContent='Couldn’t remove this link. Try again.';return;}
      if(data.some(entry=>entry.platform===platform)){
        showRow(row,null);row.note.textContent='Link removed.';return;
      }
      const check=await api.from('player_socials').select('platform').eq('platform',platform).maybeSingle();
      if(turn!==revision)return;
      if(!check.error&&!check.data){showRow(row,null);row.note.textContent='This link is no longer saved.';}
      else row.note.textContent='Couldn’t verify that this link was removed. Try again.';
    }catch{if(turn===revision)row.note.textContent='Couldn’t remove this link. Try again.';}
    finally{if(turn===revision)lockRow(row,false);}
  }

  async function readVault(){
    const turn=revision;
    earned=false;share.hidden=true;shareButton.hidden=true;milestone.textContent='Checking the Vault…';
    try{
      const {data,error}=await api.from('player_vault').select('shirt_type').limit(1);
      if(turn!==revision)return;
      if(error||!Array.isArray(data)){milestone.textContent='Couldn’t check this achievement. Refresh to try again.';return;}
      earned=data.some(entry=>/^(alpha|beta|sigma|gamma|delta|omega)$/.test(entry.shirt_type));
      milestone.textContent=earned?'Unlocked. Your first concept is saved.':'Locked. Save a shirt concept to earn it.';
      shareButton.hidden=!earned;
    }catch{if(turn===revision)milestone.textContent='Couldn’t check this achievement. Refresh to try again.';}
  }

  shareButton.addEventListener('click',()=>{
    if(!verified||!earned)return;
    draft.value=shareText+' '+gameURL;
    const draftOnX=new URL('https://twitter.com/intent/tweet');
    draftOnX.searchParams.set('text',shareText);
    draftOnX.searchParams.set('url',gameURL);
    by('achievement-x').href=draftOnX.href;
    by('achievement-device').hidden=typeof navigator.share!=='function';
    share.hidden=false;shareStatus.textContent='';share.focus();
  });
  by('achievement-copy').addEventListener('click',async()=>{
    if(!verified||!earned||share.hidden)return;
    const turn=revision;
    try{await navigator.clipboard.writeText(draft.value);if(turn===revision)shareStatus.textContent='Share draft copied.';}
    catch{if(turn===revision){draft.focus();draft.select();shareStatus.textContent='Copy the selected draft to share it.';}}
  });
  by('achievement-device').addEventListener('click',async()=>{
    if(!verified||!earned||share.hidden||typeof navigator.share!=='function')return;
    const turn=revision;
    try{await navigator.share({title:'First Vault Unlock | #Find0uTT',text:shareText,url:gameURL});}
    catch(error){if(turn===revision&&error?.name!=='AbortError')shareStatus.textContent='Couldn’t open the share menu. You can copy the draft instead.';}
  });
  by('achievement-card').addEventListener('click',()=>{
    if(!verified||!earned||share.hidden)return;
    try{
      const canvas=document.createElement('canvas');
      canvas.width=1080;canvas.height=1350;
      const ctx=canvas.getContext('2d');
      if(!ctx)throw Error('Canvas unavailable');
      const bg=ctx.createLinearGradient(0,0,1080,1350);
      bg.addColorStop(0,'#122b1b');bg.addColorStop(1,'#040906');
      ctx.fillStyle=bg;ctx.fillRect(0,0,1080,1350);
      ctx.strokeStyle='#396347';ctx.lineWidth=5;ctx.strokeRect(58,58,964,1234);
      ctx.fillStyle='#ff3131';
      ctx.beginPath();ctx.moveTo(263,367);ctx.quadraticCurveTo(540,410,817,367);ctx.lineTo(817,425);
      ctx.quadraticCurveTo(540,459,263,425);ctx.fill();
      ctx.fillRect(305,461,470,30);ctx.fillRect(375,420,40,197);ctx.fillRect(665,420,40,197);
      ctx.textAlign='center';ctx.fillStyle='#8cea9e';ctx.font='bold 38px monospace';
      ctx.fillText('ACHIEVEMENT UNLOCKED',540,188);
      ctx.fillStyle='#e4f6e8';ctx.font='bold 67px monospace';
      ctx.fillText('First Vault Unlock',540,750);
      ctx.fillStyle='#b1c9b8';ctx.font='34px monospace';
      ctx.fillText('The Pers0nality ProjecTT',540,820);
      ctx.font='bold 72px Arial, Helvetica, sans-serif';ctx.textAlign='left';
      const marks=[['#Find','#4a9951'],['0','#ffed24'],['u','#4a9951'],['TT','#ff3131']];
      let x=(1080-marks.reduce((width,[word])=>width+ctx.measureText(word).width,0))/2;
      for(const [word,color] of marks){ctx.fillStyle=color;ctx.fillText(word,x,1065);x+=ctx.measureText(word).width;}
      ctx.fillStyle='#b1c9b8';ctx.font='32px monospace';ctx.textAlign='center';ctx.fillText('find0utt.com',540,1163);
      const download=node('a');download.download='find0utt-first-vault-unlock.png';download.href=canvas.toDataURL('image/png');
      document.body.append(download);download.click();download.remove();
      shareStatus.textContent='Achievement card prepared for download.';
    }catch{shareStatus.textContent='Couldn’t make the image on this device. You can still copy the draft.';}
  });
  retry.addEventListener('click',()=>{if(verified)void readLinks();});

  async function start(){
    if(!window.FindPlayer?.stored()){
      guest('Sign in to see your achievements or manage your private social links.');
      return;
    }
    const turn=++revision;
    verified=false;signedIn.hidden=true;signedOut.hidden=true;status.textContent='Checking sign-in…';
    try{
      api=await window.FindPlayer.get();
      if(turn!==revision)return;
      const {data,error}=await api.auth.getUser();
      if(turn!==revision)return;
      if(error||!data?.user?.id){guest('Sign in to see your achievements or manage your private social links.');return;}
      if(!subscribed){
        api.auth.onAuthStateChange((event,session)=>{
          if(event==='SIGNED_OUT')guest('Signed out. Sign in to reopen your private profile.');
          else if(event==='SIGNED_IN'&&session?.user?.id&&session.user.id!==owner){
            guest('Checking your current sign-in…');
            setTimeout(()=>void start(),0);
          }
        });
        subscribed=true;
      }
      owner=data.user.id;verified=true;signedIn.hidden=false;status.textContent='Signed in. Your profile is private.';
      for(const row of rowByPlatform.values())lockRow(row,false);
      void readLinks();void readVault();void readZodiac();void readFinding();
    }catch{if(turn===revision)guest('Couldn’t verify sign-in. Return to the account page to try again.');}
  }
  window.addEventListener('pageshow',event=>{if(event.persisted)void start();});
  void start();
})();
