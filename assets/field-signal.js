(() => {
  const sh=window.FindShell;
  let stage=0;
  const key='find0utt.signal-01';
  const remember=()=>{
    try{localStorage.setItem(key,'complete');}catch{}
    try{sessionStorage.setItem(key,'complete');}catch{}
  };
  const hasAccess=()=>{
    if(stage===3)return true;
    try{if(localStorage.getItem(key)==='complete')return true;}catch{}
    try{return sessionStorage.getItem(key)==='complete';}catch{return false;}
  };
  const echo=()=>{sh.print('01 / THE ECHO','info');sh.print('P X O X R X T X A X L');sh.print('Not every letter is part of the signal. The interference always looks the same.');sh.print('Reply with 0answer <word>.');};
  const gate=()=>{sh.print('02 / THE GATE','info');sh.print('I follow you when there’s light. In the dark, I disappear. What am I?');sh.print('Reply with 0answer <word>.');};
  function state(){
    if(stage===0)sh.print('Do you want to play a game? Type 0play.');
    if(stage===1)echo();
    if(stage===2)gate();
    if(stage===3)sh.print('Signal 01 complete. Type 0library to open the Archive.');
  }
  sh.init((cmd,arg)=>{
    if(cmd==='0helpme'){sh.print('0helpme  show commands\n0play  start\n0signal  repeat the current clue\n0answer <word>  send a reply\n0hint  ask for a clue\n0library  open the unlocked archive\n0clear  clear screen\n0exit  return to terminal');return;}
    if(cmd==='0exit'){sh.navigate('../');return;}
    if(cmd==='0signal'){state();return;}
    if(cmd==='0library'){
      if(!hasAccess()){sh.print('Archive locked. Finish Signal 01 first.','error');return;}
      sh.navigate(stage===3?'archive.html?view=terminal#signal-01':'archive.html?view=terminal');return;
    }
    if(cmd==='0play'){if(stage===0)stage=1;state();return;}
    if(cmd==='0hint'){
      if(stage===1)sh.print('Ignore the letter that keeps repeating.');
      else if(stage===2)sh.print('It stretches away from your feet when the sun is low.');
      else state();
      return;
    }
    if(cmd==='0answer'){
      if(stage===0||stage===3){state();return;}
      if(!arg){sh.print('Usage: 0answer <word>');return;}
      const answer=arg.toLowerCase().replace(/^(?:a|the|my|your)\s+/,'');
      if(stage===1&&answer==='portal'){stage=2;sh.print('Signal restored.','info');gate();return;}
      if(stage===2&&answer==='shadow'){
        stage=3;remember();
        sh.print('Gate open / 001 complete','info');
        sh.print('You caught the signal. The next one might not be on a screen.');
        sh.print('Type 0library to enter the Archive.');
        sh.link('Open the Archive','archive.html?view=terminal#signal-01');
        return;
      }
      sh.print('No match. Try again or type 0hint.','error');return;
    }
    sh.print('Unknown command. Type 0helpme.','error');
  });
})();