'use strict';
const TS=EscolaTreinamentos;
const trainingUI={trail:null,tab:'Conteúdo',slide:0,query:'',key:null,data:null};
const trainingAssets=new Map();
let assetDatabase;
let documentRange=null;
function assetDB(){
  if(!assetDatabase)assetDatabase=new Promise((resolve,reject)=>{
    const req=indexedDB.open('escola-treinamentos-assets',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('files');
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
  return assetDatabase;
}
async function assetOp(mode,id,value){
  const db=await assetDB();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('files',mode),store=tx.objectStore('files');
    const req=mode==='readwrite'?store.put(value,id):store.get(id);
    tx.oncomplete=()=>resolve(req.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
  });
}
const localAsset=value=>typeof value==='string'&&value.startsWith('asset:');
async function putTrainingAsset(file,kind){
  const ext=file.name.split('.').pop().toLowerCase();
  const allowed=kind==='image'?['png','jpg','jpeg','webp']:kind==='video'?['mp4','webm']:['pdf'];
  if(!allowed.includes(ext))throw Error('Formato não aceito. Use '+allowed.join(', ')+'.');
  const max=kind==='image'?8:20;
  if(file.size>max*1024*1024)throw Error('Arquivo acima do limite de '+max+' MB. Reduza o tamanho ou use um link para o vídeo.');
  const id=TS.uid();
  await assetOp('readwrite',id,{file,name:file.name,ext,kind});
  return 'asset:'+id;
}
async function assetUrl(value){
  if(!localAsset(value))return TS.safeUrl(value, true);
  if(trainingAssets.has(value))return trainingAssets.get(value);
  const row=await assetOp('readonly',value.slice(6));
  if(!row)throw Error('O arquivo local não está mais disponível. Anexe novamente.');
  const url=URL.createObjectURL(row.file);
  trainingAssets.set(value,url);
  return url;
}
function mediaTag(value,kind,cls=''){
  if(!value)return '';
  const url=localAsset(value)?'':TS.safeUrl(value,true);
  const attrs=localAsset(value)?' data-asset="'+esc(value)+'"':'';
  if(kind==='image')return '<img class="'+esc(cls)+'" alt="Slide enviado" '+attrs+(url?' src="'+esc(url)+'"':'')+'>';
  if(kind==='video')return '<video class="'+esc(cls)+'" controls playsinline preload="metadata" '+attrs+(url?' src="'+esc(url)+'"':'')+'></video>';
  return '<a class="media-link" target="_blank" rel="noopener" '+attrs+(url?' href="'+esc(url)+'"':'')+'>Abrir PDF anexado</a>';
}
function hydrateAssets(){
  editor.querySelectorAll('[data-asset]').forEach(async el=>{
    try{const url=await assetUrl(el.dataset.asset); if(el.tagName==='A')el.href=url;else el.src=url;}
    catch(error){if(el.isConnected)status(error.message);}
  });
}
function trainingGroups(){return TS.groups(catalog.aulas,trails);}
function trainingTrailFor(key){return trainingGroups().find(t=>t.lessons.some(l=>l.key===key))?.id||null;}
function actualTraining(key){
  const record=catalog.aulas.find(l=>l.key===key);
  if(!record)return null;
  const edit=published.aulas?.[key]||{},draft=drafts.aulas[key]||{};
  const complete=TS.dataFor(record,edit,draft,encontrosDaCasa);
  return {record,data:{...edit,...draft,documentHtml:complete.documentHtml,slides:complete.slides.map(s=>({...s})),simulations:complete.simulations.map(s=>({...s})),video:complete.video,pdf:complete.pdf}};
}
function renderTrainingCatalog(){
  trainingUI.key=null;
  const groups=trainingGroups();
  const q=trainingUI.query;
  editor.classList.add('overview');
  editor.innerHTML='<div class="training-index-head"><div><p class="document-category">FORMAÇÃO DA EQUIPE</p><h1>Trilhas de treinamento</h1><p class="muted">'+catalog.aulas.length+' aulas e temas para desenvolver · '+groups.length+' grupos</p></div>'+
    '<input type="search" id="training-search" aria-label="Buscar treinamento" placeholder="Buscar por aula, tema ou trilha…" value="'+esc(q)+'"></div>'+
    '<div class="training-track-grid">'+groups.map(g=>'<button type="button" class="training-track" data-tr-action="choose-trail" data-id="'+esc(g.id)+'" aria-pressed="'+(trainingUI.trail===g.id)+'"><span class="training-track-icon" aria-hidden="true">▤</span><span><strong>'+esc(g.title)+'</strong><small>'+g.lessons.length+(g.lessons.length===1?' aula ou tema':' aulas e temas')+'</small></span></button>').join('')+'</div>'+
    '<div class="training-catalog-bar"><h2>'+(trainingUI.trail?esc(groups.find(g=>g.id===trainingUI.trail)?.title||'Todas as trilhas'):'Todas as trilhas')+'</h2>'+(trainingUI.trail?'<button data-tr-action="clear-trail">Ver todas</button>':'')+'</div>'+
    '<div id="training-catalog">'+trainingCatalogCards(groups,q)+'</div>';
  $('training-search').oninput=e=>{trainingUI.query=e.target.value;$('training-catalog').innerHTML=trainingCatalogCards(groups,trainingUI.query);};
}
function trainingCatalogCards(groups,q){
  const query=normal(q).trim();
  const filtered=groups.filter(g=>!trainingUI.trail||trainingUI.trail===g.id);
  let n=0;
  const html=filtered.map(g=>{
    const lessons=g.lessons.filter(l=>normal(g.title+' '+l.title+' '+l.group).includes(query));
    if(!lessons.length)return '';
    n+=lessons.length;
    return '<section class="training-group"><div class="training-group-head"><h3>'+esc(g.title)+'</h3><span class="muted">'+lessons.length+(lessons.length===1?' item':' itens')+'</span></div><div class="training-card-grid">'+lessons.map(l=>{
      const edited=drafts.aulas[l.key]||published.aulas?.[l.key];
      return '<button class="training-card" data-tr-action="open-training" data-id="'+esc(l.key)+'" data-trail="'+esc(g.id)+'"><span class="training-card-icon" aria-hidden="true">▧</span><span class="training-card-body"><strong>'+esc(l.title)+'</strong><small>'+esc(l.planned?'Tema a desenvolver':l.group)+'</small><span class="training-card-state">'+(drafts.aulas[l.key]?'Rascunho local':edited?.documentHtml!==undefined||edited?.slides?'Treinamento publicado':l.planned?'Em planejamento':'Material disponível')+'</span></span></button>';
    }).join('')+'</div></section>';
  }).join('');
  return n?html:'<p class="muted training-empty">Nenhum treinamento encontrado.</p>';
}
function openTraining(key,trail){
  const current=actualTraining(key);
  if(!current){status('Treinamento não encontrado.');return;}
  area=areaAulas;selection.aulas=key;
  trainingUI.key=key;trainingUI.data=current.data;trainingUI.trail=trail||trainingTrailFor(key);
  trainingUI.tab='Conteúdo';trainingUI.slide=0;
  document.querySelectorAll('[data-panel]').forEach(tab=>tab.setAttribute('aria-pressed',String(tab.dataset.panel==='trilhas')));
  status('');renderTrainingEditor(current.record);window.scrollTo(0,0);
}
function recordForTraining(){return catalog.aulas.find(l=>l.key===trainingUI.key);}
function editText(field,value,placeholder,cls='',index=''){
  return '<div contenteditable="plaintext-only" spellcheck="true" role="textbox" aria-label="'+esc(placeholder)+'" aria-multiline="true" class="inline-edit '+esc(cls)+'" data-edit="'+esc(field)+'" '+(index!==''?'data-index="'+index+'"':'')+' data-placeholder="'+esc(placeholder)+'">'+esc(value)+'</div>';
}
function setTrainingData(message){
  if(!trainingUI.key||!trainingUI.data)return;
  drafts.aulas[trainingUI.key]=JSON.parse(JSON.stringify(trainingUI.data));
  save(message);
}
function captureTraining(){return JSON.parse(JSON.stringify(trainingUI.data));}
function renderTrainingEditor(record=recordForTraining()){
  if(!record)return renderTrainingCatalog();
  const d=trainingUI.data;
  const track=trainingGroups().find(t=>t.id===trainingUI.trail);
  editor.classList.remove('overview');
  documentRange=null;
  const tabs=['Conteúdo','Slides','Simulações','Vídeo'];
  editor.innerHTML='<div class="training-editor"><div class="training-editor-top"><button data-tr-action="back-training" class="back-to-trails">‹ Trilhas</button><div class="training-editor-name"><small>'+esc(track?.title||record.group)+'</small><h1>'+esc(record.title)+'</h1></div><div class="actions"><button data-tr-action="save-training">Salvar</button><button data-tr-action="present-preview">Apresentar</button><button class="primary" data-tr-action="publish-training">Publicar</button></div></div>'+
  '<nav class="training-tabs" aria-label="Seções do treinamento">'+tabs.map(tab=>'<button type="button" data-tr-action="training-tab" data-id="'+tab+'" aria-pressed="'+(trainingUI.tab===tab)+'">'+tab+(tab==='Slides'?' <span>'+d.slides.length+'</span>':'')+'</button>').join('')+'</nav>'+
  '<div class="training-stage">'+(trainingUI.tab==='Conteúdo'?documentArea(d,record):trainingUI.tab==='Slides'?slideArea(d,record):trainingUI.tab==='Simulações'?simulationArea(d,record):videoArea(d))+'</div></div>';
  hydrateAssets();
}
function documentArea(d,record){
  const tools=[
    ['undo','','↶','Desfazer'],['redo','','↷','Refazer'],
    ['formatBlock','p','Texto normal','Parágrafo'],['formatBlock','h2','Título','Título de seção'],['formatBlock','h3','Subtítulo','Subtítulo'],
    ['bold','','<strong>B</strong>','Negrito'],['italic','','<em>I</em>','Itálico'],['underline','','<u>U</u>','Sublinhado'],
    ['insertUnorderedList','','• Lista','Lista com marcadores'],['insertOrderedList','','1. Lista','Lista numerada'],
    ['formatBlock','blockquote','Citação','Citação'],['removeFormat','','Limpar','Limpar formatação']
  ];
  const toolbar=tools.map(([command,value,label,title])=>'<button type="button" data-tr-action="doc-format" data-command="'+command+'" data-value="'+value+'" aria-label="'+esc(title)+'" title="'+esc(title)+'">'+label+'</button>').join('');
  const pdf=d.pdf?'<div class="doc-attachment"><span>Material complementar: </span>'+mediaTag(d.pdf,'pdf')+'</div>':'';
  return '<div class="training-document"><div class="rich-doc-toolbar" role="toolbar" aria-label="Formatação do documento">'+toolbar+'</div>'+
    '<div class="rich-doc-desk"><article class="rich-doc-paper"><div class="rich-doc-heading"><p class="document-category">'+esc(record.group||'Escola da Casa')+'</p><h1>'+esc(record.title)+'</h1></div>'+
      '<div id="training-doc-body" class="rich-doc-content" data-edit="training-document" contenteditable="true" spellcheck="true" role="textbox" aria-label="Conteúdo do treinamento" aria-multiline="true" data-placeholder="Escreva o conteúdo do treinamento aqui…">'+TS.sanitizeDocument(d.documentHtml)+'</div>'+pdf+
    '</article></div></div>';
}
function rememberDocRange(){
  const doc=$('training-doc-body'),sel=window.getSelection();
  if(doc&&sel?.rangeCount&&doc.contains(sel.anchorNode)&&doc.contains(sel.focusNode))documentRange=sel.getRangeAt(0).cloneRange();
}
document.addEventListener('selectionchange',rememberDocRange);
editor.addEventListener('mousedown',event=>{
  if(event.target.closest('[data-tr-action="doc-format"]'))event.preventDefault();
});
function syncTrainingDocument(){
  const doc=$('training-doc-body');
  if(!doc||!trainingUI.data)return;
  trainingUI.data.documentHtml=TS.sanitizeDocument(doc.innerHTML);
  setTrainingData();
}
function formatTrainingDocument(control){
  const doc=$('training-doc-body');if(!doc)return;
  const sel=window.getSelection();
  const existing=sel?.rangeCount&&doc.contains(sel.anchorNode)&&doc.contains(sel.focusNode);
  if(!existing){
    doc.focus();
    if(documentRange&&doc.contains(documentRange.commonAncestorContainer)){
      sel.removeAllRanges();sel.addRange(documentRange);
    }else{
      const range=document.createRange();range.selectNodeContents(doc);range.collapse(false);sel.removeAllRanges();sel.addRange(range);
    }
  }
  // Commands operate only on this editable document, never on the rest of the page.
  const cmd=control.dataset.command;
  if(!['undo','redo','formatBlock','bold','italic','underline','insertUnorderedList','insertOrderedList','removeFormat'].includes(cmd))return;
  if(cmd!=='undo'&&cmd!=='redo')document.execCommand('styleWithCSS',false,false);
  document.execCommand(cmd,false,control.dataset.value||null);
  syncTrainingDocument();rememberDocRange();
}
editor.addEventListener('paste',event=>{
  if(!event.target.closest('#training-doc-body'))return;
  event.preventDefault();
  const data=event.clipboardData;
  if(!data)return;
  const html=data.getData('text/html');
  if(html)document.execCommand('insertHTML',false,TS.sanitizeDocument(html));
  else document.execCommand('insertText',false,data.getData('text/plain'));
  syncTrainingDocument();
});
editor.addEventListener('drop',event=>{if(event.target.closest('#training-doc-body'))event.preventDefault();});
function slideArea(d,record){
  if(!d.slides.length)d.slides.push({id:TS.uid(),title:record.title,body:''});
  trainingUI.slide=Math.min(Math.max(trainingUI.slide,0),d.slides.length-1);
  const s=d.slides[trainingUI.slide],index=trainingUI.slide;
  return '<div class="slide-layout"><aside class="slide-sidebar"><div class="slide-sidebar-head"><h2>Slides</h2><button data-tr-action="add-slide" aria-label="Adicionar slide">＋</button></div><div class="slide-thumbs">'+d.slides.map((slide,i)=>
      '<button class="slide-thumb" aria-pressed="'+(index===i)+'" data-tr-action="select-slide" data-id="'+i+'"><span class="slide-num">'+(i+1)+'</span><span class="slide-mini">'+(slide.image?mediaTag(slide.image,'image','thumbnail-image'):'<span class="mini-title">'+esc(slide.title||'Novo slide')+'</span><span class="mini-body">'+esc((slide.body||'').slice(0,78))+'</span>')+'</span></button>').join('')+'</div>'+
      '<button class="full-button" data-tr-action="pick-images">Importar imagens</button><input id="slide-images" type="file" accept="image/png,image/jpeg,image/webp" multiple hidden><div class="pdf-attachment"><button class="full-button" data-tr-action="pick-pdf">Anexar PDF</button><input id="slide-pdf" type="file" accept="application/pdf,.pdf" hidden>'+(d.pdf?mediaTag(d.pdf,'pdf')+' <button class="quiet-button" data-tr-action="remove-pdf">Remover</button>':'')+'</div></aside>'+
      '<div class="slide-workspace"><div class="slide-controls"><span>Slide '+(index+1)+' de '+d.slides.length+'</span><div class="actions"><button data-tr-action="slide-up" '+(index===0?'disabled':'')+' title="Mover slide para antes">↑</button><button data-tr-action="slide-down" '+(index===d.slides.length-1?'disabled':'')+' title="Mover slide para depois">↓</button><button data-tr-action="duplicate-slide">Duplicar</button><button data-tr-action="delete-slide" '+(d.slides.length<2?'disabled':'')+'>Excluir</button></div></div>'+
      '<div class="slide-canvas '+(s.image?'has-image':'')+'">'+(s.image?mediaTag(s.image,'image','main-slide-image'):'')+'<div class="slide-written">'+editText('slide-title',s.title,'Título do slide','slide-title')+editText('slide-body',s.body,'Escreva o conteúdo aqui…','slide-body')+'</div></div>'+
      '<div class="slide-bottom"><span class="muted">Clique diretamente no texto para editar.</span><div class="actions"><button data-tr-action="replace-image">'+(s.image?'Trocar imagem':'Adicionar imagem')+'</button>'+(s.image?'<button data-tr-action="remove-image">Retirar imagem</button>':'')+'<input type="file" id="replace-slide-image" accept="image/png,image/jpeg,image/webp" hidden></div></div>'+
      (record.planned&&record.planning?'<div class="planning-note"><strong>Referência para desenvolver</strong><p>'+esc(record.planning)+'</p></div>':'')+'</div></div>';
}
function simulationArea(d,record){
  const descriptions=[['situation','Situação real','Onde acontece? O que o colaborador observa?'],['decision','Decisão','O que faria nessa situação?'],['action','Simulação de ações','Como a equipe vai simular e praticar?'],['observation','O que observar','Que comportamento a gestora deve acompanhar?']];
  return '<div class="simulation-workspace"><div class="simulation-heading"><div><h2>Simulações de situações e ações</h2><p class="muted">Treine decisões reais, dramatizações e execução no posto de trabalho.</p></div><button class="primary" data-tr-action="add-simulation">+ Nova simulação</button></div>'+
  (d.simulations.length?d.simulations.map((s,i)=>'<article class="simulation-card"><div class="simulation-card-head">'+editText('sim-title',s.title,'Título da simulação','sim-title',i)+'<button data-tr-action="delete-simulation" data-id="'+i+'">Excluir</button></div><div class="simulation-steps">'+descriptions.map(([key,label,placeholder],j)=>'<div class="sim-step"><span class="sim-step-num">'+(j+1)+'</span><div><h3>'+label+'</h3>'+editText('sim-'+key,s[key],placeholder,'sim-copy',i)+'</div></div>').join('')+'</div></article>').join(''):'<div class="training-empty">Nenhuma simulação ainda. Adicione uma situação para a equipe praticar.</div>')+'</div>';
}
function videoArea(d){
  const isDirect=localAsset(d.video)||/\.(mp4|webm)(?:$|[?#])/i.test(d.video||'');
  return '<div class="video-workspace"><h2>Vídeo do treinamento</h2><p class="muted">Envie o vídeo pronto em MP4 ou WebM (até 20 MB) ou use um link HTTPS para arquivos maiores.</p>'+
  '<div class="video-preview">'+(d.video?(isDirect?mediaTag(d.video,'video'):'<a target="_blank" rel="noopener" href="'+esc(TS.safeUrl(d.video))+'">Assistir ao vídeo vinculado</a>'):'<div class="video-placeholder"><span aria-hidden="true">▷</span><h3>Nenhum vídeo enviado</h3><p>O vídeo aparecerá na apresentação após a publicação.</p></div>')+'</div>'+
  '<div class="actions"><button class="primary" data-tr-action="pick-video">'+(d.video?'Trocar vídeo':'Enviar vídeo')+'</button><input type="file" id="training-video" accept="video/mp4,video/webm,.mp4,.webm" hidden>'+(d.video?'<button data-tr-action="remove-video">Remover vídeo</button>':'')+'</div>'+
  '<div class="video-link-row"><input id="training-video-url" type="url" aria-label="Link HTTPS do vídeo" placeholder="https://…" value="'+esc(d.video&&!localAsset(d.video)&&/^https:/i.test(d.video)?d.video:'')+'"><button data-tr-action="set-video-link">Usar link</button></div></div>';
}
async function trainingPreview(){
  const data=captureTraining();
  data.slides=await Promise.all(data.slides.map(async slide=>({...slide,image:slide.image?await assetUrl(slide.image):''})));
  data.video=data.video?await assetUrl(data.video):'';
  data.pdf=data.pdf?await assetUrl(data.pdf):'';
  window.escolaTreinoPrevia={record:recordForTraining(),data,tab:trainingUI.tab};
  const frame=$('preview-frame');frame.onload=null;frame.title='Apresentação do treinamento';
  $('preview-dialog').querySelector('button').textContent='Fechar apresentação';
  $('preview-dialog').showModal();
  frame.src='treinamento.html?previa=1&v=conteudo';
}
editor.addEventListener('input',event=>{
  if(!trainingUI.key||area!==areaAulas)return;
  const el=event.target.closest('[data-edit]');if(!el)return;
  const f=el.dataset.edit,value=el.innerText||'';
  if(f==='training-document'){syncTrainingDocument();return;}
  if(f.startsWith('slide-')){
    const s=trainingUI.data.slides[trainingUI.slide];s[f.slice(6)]=value;
    const thumb=editor.querySelector('.slide-thumb[aria-pressed="true"] .mini-'+(f==='slide-title'?'title':'body'));
    if(thumb)thumb.textContent=(f==='slide-body'?value.slice(0,78):value)||'Novo slide';
  }else if(f.startsWith('sim-'))trainingUI.data.simulations[Number(el.dataset.index)][f.slice(4)]=value;
  setTrainingData();
});
editor.addEventListener('change',async event=>{
  const el=event.target;
  if(!['slide-images','slide-pdf','replace-slide-image','training-video'].includes(el.id)||!el.files?.length)return;
  const key=trainingUI.key, d=trainingUI.data, index=trainingUI.slide, files=Array.from(el.files);
  try{
    status('Guardando arquivo neste navegador…');
    if(el.id==='slide-images'){
      const imported=[];
      for(const file of files)imported.push({id:TS.uid(),title:'',body:'',image:await putTrainingAsset(file,'image')});
      const empty=d.slides.length===1&&!d.slides[0].image&&!d.slides[0].body?.trim();
      if(empty)d.slides.splice(0,1,...imported);else d.slides.push(...imported);
      if(trainingUI.key===key)trainingUI.slide=d.slides.length-imported.length;
    }else if(el.id==='replace-slide-image')d.slides[index].image=await putTrainingAsset(files[0],'image');
    else if(el.id==='training-video')d.video=await putTrainingAsset(files[0],'video');
    else d.pdf=await putTrainingAsset(files[0],'pdf');
    drafts.aulas[key]=JSON.parse(JSON.stringify(d));save('Arquivo guardado como rascunho. Será enviado ao publicar.');
    if(trainingUI.key===key&&area===areaAulas)renderTrainingEditor();
  }catch(error){status(error.message||'Não foi possível guardar o arquivo.');}
  finally{el.value='';}
});
editor.addEventListener('click',async event=>{
  const control=event.target.closest('[data-tr-action]');if(!control)return;
  const action=control.dataset.trAction,id=control.dataset.id;
  if(action==='choose-trail'){trainingUI.trail=trainingUI.trail===id?null:id;renderTrainingCatalog();return;}
  if(action==='clear-trail'){trainingUI.trail=null;renderTrainingCatalog();return;}
  if(action==='open-training'){openTraining(id,control.dataset.trail);return;}
  if(action==='back-training'){navigate('trilhas');return;}
  if(!trainingUI.key||!trainingUI.data)return;
  const d=trainingUI.data,i=trainingUI.slide,s=d.slides[i];
  if(action==='doc-format'){formatTrainingDocument(control);return;}
  if(action==='training-tab'){trainingUI.tab=id;renderTrainingEditor();return;}
  if(action==='select-slide'){trainingUI.slide=Number(id);renderTrainingEditor();return;}
  if(action==='pick-images')return $('slide-images').click();
  if(action==='pick-pdf')return $('slide-pdf').click();
  if(action==='replace-image')return $('replace-slide-image').click();
  if(action==='pick-video')return $('training-video').click();
  if(action==='present-preview'){try{await trainingPreview();}catch(error){status(error.message);}return;}
  if(action==='publish-training'){setTrainingData();$('publication-status').textContent='';$('publish-dialog').showModal();return;}
  if(action==='save-training'){setTrainingData();return;}
  if(action==='add-slide'){d.slides.splice(i+1,0,{id:TS.uid(),title:'',body:''});trainingUI.slide=i+1;}
  else if(action==='duplicate-slide'){d.slides.splice(i+1,0,{...s,id:TS.uid()});trainingUI.slide=i+1;}
  else if(action==='delete-slide'){if(d.slides.length>1&&confirm('Excluir este slide do rascunho?')){d.slides.splice(i,1);trainingUI.slide=Math.min(i,d.slides.length-1);}else return;}
  else if(action==='slide-up'&&i>0){[d.slides[i-1],d.slides[i]]=[d.slides[i],d.slides[i-1]];trainingUI.slide=i-1;}
  else if(action==='slide-down'&&i<d.slides.length-1){[d.slides[i+1],d.slides[i]]=[d.slides[i],d.slides[i+1]];trainingUI.slide=i+1;}
  else if(action==='remove-image')delete s.image;
  else if(action==='remove-pdf')d.pdf='';
  else if(action==='remove-video')d.video='';
  else if(action==='add-simulation')d.simulations.push({id:TS.uid(),title:'Nova simulação',situation:'',decision:'',action:'',observation:''});
  else if(action==='delete-simulation'){if(!confirm('Excluir esta simulação do rascunho?'))return;d.simulations.splice(Number(id),1);}
  else if(action==='set-video-link'){
    const url=$('training-video-url').value.trim();
    if(!/^https:\/\//i.test(url)||!TS.safeUrl(url)){status('Use um link HTTPS válido.');return;}
    d.video=url;
  }else return;
  setTrainingData();renderTrainingEditor();
});
function dataURLBase64(blob){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob);});}
async function publishTraining(token,key,report){
  const data=captureTraining();
  data.documentHtml=TS.sanitizeDocument(data.documentHtml);
  if(!TS.plain(data.documentHtml)&&!data.slides.some(s=>s.title?.trim()||s.body?.trim()||s.image)&&!data.pdf)throw Error('Escreva o conteúdo ou adicione um material ao treinamento.');
  const root='https://api.github.com/repos/deliciasdavovo/escoladeliciasdavovo';
  const headers={Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json'};
  async function api(path,method='GET',body){
    const res=await fetch(root+path,{method,headers,cache:'no-store',...(body?{body:JSON.stringify(body)}:{})});
    if(!res.ok)throw Error('GitHub recusou a operação (HTTP '+res.status+'). Confira o token ou tente novamente.');
    return res.json();
  }
  report('Conferindo a versão publicada…');
  const ref=await api('/git/ref/heads/main'),head=ref.object.sha,commit=await api('/git/commits/'+head);
  const current=await api('/contents/escola-publicado.json?ref='+head),next=JSON.parse(decode(current.content));
  if(JSON.stringify(next.aulas[key])!==JSON.stringify(published.aulas[key])){
    published=next;throw Error('Este treinamento mudou desde que o painel foi aberto. Revise antes de publicar novamente.');
  }
  const tree=[],resolved=new Map();
  async function material(value){
    if(!value||!localAsset(value))return value||'';
    if(resolved.has(value))return resolved.get(value);
    const row=await assetOp('readonly',value.slice(6));
    if(!row)throw Error('Arquivo local ausente. Envie o arquivo novamente.');
    report('Enviando '+row.name+'…');
    const blob=await api('/git/blobs','POST',{content:await dataURLBase64(row.file),encoding:'base64'});
    const path='materiais/treinamentos/'+key.replace(/[^a-zA-Z0-9_-]/g,'-')+'/'+value.slice(6)+'.'+row.ext;
    tree.push({path,mode:'100644',type:'blob',sha:blob.sha});resolved.set(value,path);return path;
  }
  for(const slide of data.slides)if(slide.image)slide.image=await material(slide.image);
  data.video=await material(data.video);data.pdf=await material(data.pdf);
  next.aulas[key]=data;
  const jsonBlob=await api('/git/blobs','POST',{content:encode(JSON.stringify(next,null,2)+'\n'),encoding:'base64'});
  tree.push({path:'escola-publicado.json',mode:'100644',type:'blob',sha:jsonBlob.sha});
  const newTree=await api('/git/trees','POST',{base_tree:commit.tree.sha,tree});
  const newCommit=await api('/git/commits','POST',{message:'Publica treinamento: '+recordForTraining().title,tree:newTree.sha,parents:[head]});
  report('Publicando treinamento e materiais…');
  await api('/git/refs/heads/main','PATCH',{sha:newCommit.sha,force:false});
  published=next;delete drafts.aulas[key];save('Treinamento enviado. O GitHub Pages pode levar alguns minutos para atualizar.');
  trainingUI.data=data;renderTrainingEditor();$('publish-dialog').close();
}
