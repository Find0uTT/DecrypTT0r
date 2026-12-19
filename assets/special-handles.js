(() => {
  function render(node,value,look){
    node.textContent=String(value||'');
    node.removeAttribute('data-fu-handle-look');
    if(typeof value!=='string'||!/^#[A-Za-z0-9][A-Za-z0-9_]{2,19}$/.test(value))return;
    const founder=look==='founder-crown', name=value.slice(1);
    if(founder)node.setAttribute('data-fu-handle-look','founder-crown');
    const crown=letter=>{const span=document.createElement('span');span.className='fu-crown-letter';span.textContent=letter;return span;};
    const hash=document.createElement('span');hash.className='fu-handle-hash';hash.textContent='#';
    const nodes=[hash];
    for(let i=0;i<name.length;){
      if(name.slice(i,i+2)==='TT'){
        const pair=document.createElement('span');pair.className='fu-handle-tt';
        if(founder&&i===0)pair.append(crown(name[i]),document.createTextNode(name[i+1]));
        else pair.textContent='TT';
        nodes.push(pair);i+=2;
      }else{
        nodes.push(founder&&i===0?crown(name[i]):document.createTextNode(name[i]));i++;
      }
    }
    node.replaceChildren(...nodes);
  }
  window.FindHandleLook=Object.freeze({render});
})();