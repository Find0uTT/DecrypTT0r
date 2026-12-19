(() => {
  const sh = window.FindShell;
  const key='find0utt.signal-01';
  function unlocked() {
    if(location.hash==='#signal-01')return true;
    try{if(localStorage.getItem(key)==='complete')return true;}catch{}
    try{return sessionStorage.getItem(key)==='complete';}catch{return false;}
  }
  const open=unlocked();
  const root=new URL('../assets/archive/',location.href);
  let books=[],state='loading';
  const clean=(s,max)=>typeof s==='string'?s.trim().slice(0,max):'';
  function list(q){
    if(state==='loading'){sh.print('Opening catalog… try again in a moment.');return;}
    if(state==='error'){sh.print('Catalog unavailable. Refresh to reconnect.','error');return;}
    if(!books.length){sh.print('0 books filed. No PDFs have been added yet.');return;}
    const shown=books.filter(b=>(b.title+' '+b.author).toLocaleLowerCase().includes(q.toLocaleLowerCase()));
    if(!shown.length){sh.print('No titles found.');return;}
    sh.print(shown.length+' matching '+(shown.length===1?'book.':'books.'));
    shown.slice(0,40).forEach(b=>sh.print(String(b.id).padStart(2,'0')+'  '+b.title+(b.author?' / '+b.author:'')));
    if(shown.length>40)sh.print('Only the first 40 are shown. Narrow with 0find <title or author>.');
    sh.print('Type 0read <number> to open a PDF.');
  }
  sh.init((cmd,arg)=>{
    if(cmd==='0exit'){sh.navigate('../');return;}
    if(!open){
      if(cmd==='0signal'){sh.navigate('signal-01.html');return;}
      if (['0helpme','0ls','0find','0read'].includes(cmd)) sh.print('Archive locked. Complete Signal 01 first.','error');
      else sh.invalid('Archive locked. Complete Signal 01 first.');
      sh.print('Type 0signal to open it, or 0exit to return.');
      return;
    }
    if(cmd==='0helpme'){sh.print('0helpme  show commands\n0ls  list books\n0find <title or author>  search\n0read <number>  open a PDF\n0clear  clear screen\n0exit  return to terminal');return;}
    if(cmd==='0ls'){list('');return;}
    if(cmd==='0find'){if(!arg)sh.invalid('Usage: 0find <title or author>');else list(arg);return;}
    if(cmd==='0read'){
      if(state!=='ready'){sh.print('Catalog not ready.','error');return;}
      const book=/^\d{1,6}$/.test(arg)&&books.find(b=>b.id===Number(arg));
      if(!book){sh.invalid('Book not found. Run 0ls for book numbers.');return;}
      sh.print('Opening '+book.title+'…');
      sh.link('Open PDF: '+book.title,book.url);
      sh.navigate(book.url);return;
    }
    sh.invalid('Unknown command. Type 0helpme.');
  });
  if(!open){
    sh.print('Archive locked. Complete Signal 01 to unlock it.','error');
    sh.print('Type 0signal to begin, or 0exit to return.');
    sh.link('Open Signal 01','signal-01.html');
    return;
  }
  sh.print('Archive online. Type 0ls to list books or 0helpme for commands.','info');
  (async()=>{
    try {
      const response=await fetch(new URL('catalog.json',root));
      if(!response.ok)throw Error();
      const source=await response.json();
      if(!Array.isArray(source))throw Error();
      books=source.flatMap(x=>{
        if(!x||typeof x!=='object')return [];
        const file=clean(x.file,90),title=clean(x.title,120);
        if(!title||! /^[a-z0-9][a-z0-9_-]{0,79}\.pdf$/i.test(file))return [];
        return [{title,author:clean(x.author,120),url:new URL(file,root).href}];
      }).map((book,i)=>({...book,id:i+1}));
      state='ready';sh.print(books.length+(books.length===1?' book filed.':' books filed.'));
    } catch {state='error';sh.print('Catalog unavailable. Refresh to reconnect.','error');}
  })();
})();