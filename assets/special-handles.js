(() => {
  function render(node,value,look){
    node.textContent=String(value||'');
    node.removeAttribute('data-fu-handle-look');
    if(look!=='founder-crown'||typeof value!=='string'||!/^#[A-Za-z0-9][A-Za-z0-9_]{2,19}$/.test(value))return;
    const first=document.createElement('span');
    first.className='fu-crown-letter';
    first.textContent=value.charAt(1);
    node.replaceChildren(document.createTextNode('#'),first,document.createTextNode(value.slice(2)));
    node.setAttribute('data-fu-handle-look','founder-crown');
  }
  window.FindHandleLook=Object.freeze({render});
})();