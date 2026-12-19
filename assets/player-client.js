(() => {
  const sdk='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js';
  const storageKey='find0utt-player-v1';
  let promise;
  function create(){if(!window.supabase?.createClient)throw Error('Player sign-in library unavailable');return window.supabase.createClient('https://wikoasaisvqqiqofitfz.supabase.co','sb_publishable_NE2qHk0JWE7RWNzNrPK_Ug_itVtcIB2',{auth:{storageKey,detectSessionInUrl:false,flowType:'pkce',persistSession:true,autoRefreshToken:true}});}
  function get(){if(!promise)promise=window.supabase?.createClient?Promise.resolve(create()):new Promise((res,rej)=>{const s=document.createElement('script');s.src=sdk;s.crossOrigin='anonymous';s.onload=()=>{try{res(create());}catch(e){rej(e);}};s.onerror=()=>rej(Error('Could not load player sign-in.'));document.head.append(s);});return promise;}
  function stored(){try{return !!localStorage.getItem(storageKey);}catch{return false;}}
  window.FindPlayer={get,stored};
})();