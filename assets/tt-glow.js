(() => {
  'use strict';
  if(!document.body)return;
  const skipped='script,style,noscript,template,textarea,input,select,option,svg,math,canvas,.fu-tt-glow,.fu-zero-glow,.fu-handle-tt';
  const hasGlow=value=>/TT|0/.test(value??'');
  function glow(node){
    const parent=node.parentElement, value=node.data;
    if(!parent||!hasGlow(value)||parent.isContentEditable||parent.closest(skipped))return;
    const pieces=value.split(/(TT|0)/),fragment=document.createDocumentFragment();
    for(const piece of pieces){
      if(!piece)continue;
      if(piece==='TT'||piece==='0'){
        const mark=document.createElement('span');
        mark.className=piece==='0'?'fu-zero-glow':'fu-tt-glow';
        mark.textContent=piece;
        fragment.append(mark);
      }else fragment.append(document.createTextNode(piece));
    }
    node.replaceWith(fragment);
  }
  function scan(node){
    if(!node.isConnected)return;
    if(node.nodeType===Node.TEXT_NODE){glow(node);return;}
    if(node.nodeType!==Node.ELEMENT_NODE||node.closest(skipped)||node.isContentEditable)return;
    const walk=document.createTreeWalker(node,NodeFilter.SHOW_TEXT), hits=[];
    while(walk.nextNode())if(hasGlow(walk.currentNode.data))hits.push(walk.currentNode);
    for(const hit of hits)glow(hit);
  }
  scan(document.body);
  const observer=new MutationObserver(records=>{
    const pending=new Set();
    for(const record of records){
      if(record.type==='characterData')pending.add(record.target);
      else for(const node of record.addedNodes)pending.add(node);
    }
    for(const node of pending)scan(node);
  });
  observer.observe(document.body,{childList:true,subtree:true,characterData:true});
})();