'use strict';
const T=EscolaTreinamentos, $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const preview=params.has('previa');
let originTrail=params.get('trilha')||'';
const trainingLink=(key,trail)=>'treinamento.html?'+(trail?'trilha='+encodeURIComponent(trail)+'&':'')+'lesson='+encodeURIComponent(key);
const trailLink=id=>'treinamento.html?trilha='+encodeURIComponent(id);
let record,data,tab='Conteúdo',current=0;

const NOTION_HOME='https://app.notion.com/p/407e7e924f8080368acade0b34690dc8';
const NOTION_INDEX='https://app.notion.com/p/444e7e924f8081b79accfc76361f293f';
const notionFor=()=>NOTION_INDEX;
function lastOpened(){try{return JSON.parse(localStorage.getItem('escola:ultimo-acesso')||'null')}catch{return null}}
function rememberOpened(r){try{localStorage.setItem('escola:ultimo-acesso',JSON.stringify({key:r.key,trail:originTrail,title:r.title}))}catch{}}
function normalizeSearch(v){return String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()}
function notionAnchor(k,label='Abrir no Notion'){return '<a class="notion-link" href="'+T.esc(notionFor(k))+'" target="_blank" rel="noopener noreferrer">'+T.esc(label)+' <span aria-hidden="true">↗</span></a>'}
function lessonRow(l,g,index,published){
 const ready=availableLesson(l,published),id=T.esc(l.key);
 return '<li class="access-lesson"><span class="lesson-number">'+String(index+1).padStart(2,'0')+'</span><div class="lesson-info">'+(ready?'<a class="lesson-title" href="'+trainingLink(l.key,g.id)+'">'+T.esc(l.title)+'</a>':'<span class="lesson-title">'+T.esc(l.title)+'</span><span class="lesson-state">Em desenvolvimento</span>')+'</div><div class="lesson-actions">'+(ready?'<a class="read-link" href="'+trainingLink(l.key,g.id)+'">Ler aula <span aria-hidden="true">›</span></a>':'')+'</div></li>';
}
function showAccessCatalog(groups,published,selectedId){
 document.body.classList.add(selectedId?'trail-view':'catalog-view','access-catalog');
 document.body.classList.remove('lesson-view');
 $('present-title').textContent='Escola da Casa'; $('present-tabs').hidden=true; $('present-controls').innerHTML=''; $('fullscreen').hidden=true; $('catalog-extras').hidden=false;
 $('back-school').href=selectedId?'treinamento.html':'index.html'; $('back-school').textContent=selectedId?'‹ Todas as trilhas':'‹ Início';
 const stage=$('present-stage'),sel=groups.find(g=>g.id===selectedId);
 if(selectedId&&!sel){stage.innerHTML='<div class="access-empty"><h1>Trilha não encontrada</h1><a href="treinamento.html">Ver todas as trilhas</a></div>';return}
 const selection=sel?[sel]:groups;
 const total=selection.reduce((s,g)=>s+g.lessons.filter(l=>availableLesson(l,published)).length,0);
 const last=lastOpened(),lastGroup=last&&groups.find(g=>g.lessons.some(l=>l.key===last.key&&availableLesson(l,published)));
 document.title=(sel?sel.title:'Treinamentos')+' · Escola da Casa';
 stage.innerHTML='<section class="access-hero"><div><p class="access-kicker">Delícias da Vovó · Escola da Casa</p><h1>'+T.esc(sel?sel.title:'O que vamos aprender hoje?')+'</h1><p>'+T.esc(sel?sel.goal||'Escolha uma aula para ler o conteúdo.':'Encontre uma aula, consulte os materiais e pratique o jeito da nossa casa.')+'</p><div class="hero-actions">'+(lastGroup?'<a class="access-primary" href="'+trainingLink(last.key,lastGroup.id)+'">Retomar última aula: '+T.esc(last.title)+'</a>':'')+'<a class="access-secondary" href="'+NOTION_HOME+'" target="_blank" rel="noopener noreferrer">Biblioteca no Notion ↗</a></div></div><div class="access-mascot" aria-hidden="true"><span class="cafune-sprite"></span></div></section><div class="access-search"><div class="access-field"><label for="lesson-search">Buscar treinamento</label><input id="lesson-search" type="search" placeholder="Ex.: acolhimento, vitrine, comandas…" autocomplete="off"></div>'+(!sel?'<div class="access-field"><label for="lesson-filter">Trilha</label><select id="lesson-filter"><option value="">Todas as trilhas</option>'+groups.map(g=>'<option value="'+T.esc(g.id)+'">'+T.esc(g.title)+'</option>').join('')+'</select></div>':'')+'</div><div class="access-section-head"><h2>'+(sel?'Aulas da trilha':'Trilhas de aprendizagem')+'</h2><p id="lesson-result" role="status">'+total+' aulas disponíveis</p></div><div id="access-results"></div><aside class="access-support"><div><h2>Materiais de apoio</h2><p>Estudos, fichas e checklists para consultar quando precisar.</p></div><div><a href="biblioteca.html">Biblioteca</a><a href="pranchetas.html">Pranchetas</a><a href="painel.html">Painel da gestora</a></div></aside><p class="access-note">Aulas em desenvolvimento não são orientações validadas. A versão do portal e a do Notion podem diferir; editar no Notion não publica automaticamente no site.</p>';
 const search=$('lesson-search'),filter=$('lesson-filter'),results=$('access-results');
 function refresh(){
  const q=normalizeSearch(search.value),chosen=filter?.value||'';
  let count=0,html='';
  selection.filter(g=>!chosen||chosen===g.id).forEach((g)=>{
   const list=g.lessons.map((l,i)=>({l,i})).filter(({l})=>!q||normalizeSearch([l.title,g.title,l.key,l.text,l.principle].join(' ')).includes(q));
   if(!list.length)return;
   count+=list.length;
   const ready=list.filter(({l})=>availableLesson(l,published)).length,open=!!q||!!chosen||!!sel||g===selection[0];
   html+='<details class="access-group" '+(open?'open':'')+'><summary><div class="group-main"><span class="group-icon" aria-hidden="true">▦</span><div><strong>'+T.esc(g.title)+'</strong><span>'+ready+' de '+list.length+' aulas disponíveis</span></div></div><span class="group-toggle" aria-hidden="true">⌄</span></summary><ol class="access-lessons">'+list.map(({l,i})=>lessonRow(l,g,i,published)).join('')+'</ol></details>';
  });
  results.innerHTML=html||'<div class="access-empty"><strong>Nenhum treinamento encontrado.</strong><p>Tente outro termo ou escolha uma trilha diferente.</p><button id="clear-lesson-search">Limpar filtros</button></div>';
  $('lesson-result').textContent=q||chosen?count+' '+(count===1?'resultado':'resultados'):total+' aulas disponíveis';
  $('clear-lesson-search')?.addEventListener('click',()=>{search.value='';if(filter)filter.value='';refresh();search.focus()});
 }
 search.addEventListener('input',refresh);filter?.addEventListener('change',refresh);refresh();
}

function safe(value){return T.safeUrl(value,preview);}
function display(){
  $('present-title').textContent=record.title;
  document.title=record.title+' · Escola da Casa';
  document.body.classList.remove('catalog-view','trail-view');
  document.body.classList.add('lesson-view');
  $('present-tabs').hidden=false;
  if(!preview){$('back-school').href=originTrail?trailLink(originTrail):'treinamento.html';$('back-school').textContent=originTrail?'‹ Voltar à trilha':'‹ Voltar às trilhas';}
  $('fullscreen').hidden=false;
  $('catalog-extras').hidden=true;
  const notion=$('lesson-notion');if(notion){notion.hidden=preview;notion.href=notionFor(record.key);notion.textContent='Biblioteca no Notion ↗';}
  const tabs=['Conteúdo','Slides','Simulações','Vídeo'];
  $('present-tabs').innerHTML=tabs.map(t=>'<button data-tab="'+t+'" aria-pressed="'+(tab===t)+'">'+t+'</button>').join('');
  const stage=$('present-stage'), controls=$('present-controls');
  controls.innerHTML='';
  if(tab==='Conteúdo'){
    const content=T.sanitizeDocument(data.documentHtml);
    const pdf=safe(data.pdf);
    stage.innerHTML='<article class="rich-doc-paper presentation-doc"><div class="rich-doc-heading"><p class="document-category">'+T.esc(record.group||'Escola da Casa')+'</p><h1>'+T.esc(record.title)+'</h1></div><div class="rich-doc-content read-only">'+(T.plain(content)?content:'<p class="muted">Conteúdo em desenvolvimento.</p>')+'</div>'+(pdf?'<div class="doc-attachment"><a href="'+T.esc(pdf)+'" target="_blank" rel="noopener">Abrir material complementar em PDF</a></div>':'')+'</article>';
    controls.innerHTML='<button class="primary" id="open-slides">Abrir slides</button>';
    $('open-slides').onclick=()=>{tab='Slides';display();window.scrollTo(0,0);};
  }else if(tab==='Slides'){
    const slides=data.slides||[];
    const s=slides[current];
    const pdf=safe(data.pdf);
    if(!s){stage.innerHTML='<div class="present-empty">Este treinamento ainda não tem slides.'+(pdf?'<p><a href="'+T.esc(pdf)+'" target="_blank" rel="noopener">Abrir PDF</a></p>':'')+'</div>';return;}
    const image=safe(s.image);
    stage.innerHTML='<article class="present-slide '+(image?'with-image':'')+'">'+(image?'<img src="'+T.esc(image)+'" alt="'+T.esc(s.title||'Slide '+(current+1))+'">':'')+
      ((s.title||s.body||!image)?'<div class="present-written">'+(s.title?'<h1>'+T.esc(s.title)+'</h1>':'')+(s.body?'<div>'+T.esc(s.body)+'</div>':!image?'<p class="muted">Conteúdo em desenvolvimento.</p>':'')+'</div>':'')+'</article>';
    controls.innerHTML='<button data-move="-1" '+(current===0?'disabled':'')+'>‹ Anterior</button><span>Slide '+(current+1)+' de '+slides.length+'</span>'+
      (current<slides.length-1?'<button class="primary" data-move="1">Próximo ›</button>':'<button class="primary" id="next-section">Ir para '+(data.simulations?.length?'simulações':'vídeo')+'</button>')+
      (pdf?'<a class="present-pdf" href="'+T.esc(pdf)+'" target="_blank" rel="noopener">Abrir PDF original</a>':'');
    $('next-section')?.addEventListener('click',()=>{tab=data.simulations?.length?'Simulações':'Vídeo';display();});
  }else if(tab==='Simulações'){
    const sims=data.simulations||[];
    stage.innerHTML=sims.length?sims.map(s=>'<article class="present-simulation"><h1>'+T.esc(s.title||'Simulação')+'</h1>'+
      [['Situação',s.situation],['Decisão a discutir',s.decision],['Simulação de ações',s.action],['O que observar',s.observation]].filter(([,v])=>v).map(([label,v])=>'<section><h2>'+label+'</h2><p>'+T.esc(v)+'</p></section>').join('')+'</article>').join(''):'<div class="present-empty">Nenhuma simulação disponível ainda.</div>';
  }else{
    const video=safe(data.video);
    stage.innerHTML=video?'<div class="present-video">'+(/\.(mp4|webm)(?:$|[?#])/i.test(video)||video.startsWith('blob:')?'<video src="'+T.esc(video)+'" controls playsinline preload="metadata"></video>':'<a class="primary video-open" href="'+T.esc(video)+'" target="_blank" rel="noopener">Assistir ao vídeo</a>')+'</div>':'<div class="present-empty">O vídeo deste treinamento ainda não foi publicado.</div>';
  }
}
function availableLesson(l,published) {
  const edit=published.aulas?.[l.key];
  return !l.planned||!!(edit&&(T.plain(edit.documentHtml)||edit.slides?.length||edit.video||edit.pdf));
}
function countLabel(n){return n+' '+(n===1?'treinamento':'treinamentos');}

function cafuneRoute(group,published){
  if(!group.lessons.length)return '';
  const lessons=group.lessons,count=lessons.length,ready=lessons.map(l=>availableLesson(l,published));
  let last='';try{last=localStorage.getItem('escola:cafune:'+group.id)||'';}catch{}
  let active=lessons.findIndex((l,i)=>l.key===last&&ready[i]);const visited=active>=0;
  if(active<0)active=Math.max(0,ready.findIndex(Boolean));
  const pos=i=>((i+.5)/count*100).toFixed(4)+'%';
  const stations=lessons.map((l,i)=>{
    const label=T.esc(l.title+(ready[i]?'':' — em desenvolvimento'));
    return ready[i]?'<a class="cafune-station '+(i===active?'active':'')+'" data-cafune-stop="'+i+'" href="'+trainingLink(l.key,group.id)+'" aria-label="'+label+'" title="'+label+'">'+(i+1)+'</a>':'<span class="cafune-station pending" aria-label="'+label+'" title="'+label+'">'+(i+1)+'</span>';
  }).join('');
  return '<section class="cafune-route" aria-label="Caminho da Cafuné"><div class="cafune-route-top"><strong>Seu caminho com a Cafuné</strong><span id="cafune-status">'+(visited?'Último treinamento aberto: '+T.esc(lessons[active].title):'Escolha um treinamento para começar')+'</span></div><div class="cafune-track-window"><div class="cafune-track" style="--route-count:'+count+';--route-min:'+Math.max(250,count*110)+'px;--route-edge:'+(50/count)+'%;--cafune-pos:'+pos(active)+'"><div class="cafune-walker" aria-hidden="true"><span class="cafune-sprite"></span></div><div class="cafune-stations">'+stations+'</div></div></div></section>';
}
function bindCafune(group,published,stage){
  const track=stage.querySelector('.cafune-track');if(!track)return;
  const walker=track.querySelector('.cafune-walker'),viewport=stage.querySelector('.cafune-track-window');
  const lessons=group.lessons,count=lessons.length;let leaving=false;
  const pos=i=>((i+.5)/count*100).toFixed(4)+'%';
  const scrollToStop=(i,behavior)=>viewport.scrollTo({left:Math.max(0,(i+.5)/count*track.clientWidth-viewport.clientWidth/2),behavior});
  const initial=track.querySelector('.cafune-station.active[data-cafune-stop]');if(initial)requestAnimationFrame(()=>scrollToStop(Number(initial.dataset.cafuneStop),'auto'));
  stage.querySelectorAll('a[data-cafune-stop],a[data-cafune-lesson]').forEach(link=>link.addEventListener('click',e=>{
    if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.defaultPrevented)return;
    const i=Number(link.dataset.cafuneStop??link.dataset.cafuneLesson),lesson=lessons[i];
    if(!lesson||!availableLesson(lesson,published))return;
    e.preventDefault();if(leaving)return;leaving=true;
    try{localStorage.setItem('escola:cafune:'+group.id,lesson.key);}catch{}
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches,href=link.href;
    track.style.setProperty('--cafune-pos',pos(i));track.querySelectorAll('.cafune-station').forEach(s=>s.classList.toggle('active',s.dataset.cafuneStop!==undefined&&Number(s.dataset.cafuneStop)===i));
    $('cafune-status').textContent='Abrindo: '+lesson.title;
    if(reduced){location.assign(href);return;}
    walker.classList.add('is-walking');scrollToStop(i,'smooth');
    stage.querySelector('.cafune-route').scrollIntoView({behavior:'smooth',block:'nearest'});
    setTimeout(()=>location.assign(href),720);
  }));
  window.addEventListener('pageshow',()=>{if(leaving){const active=track.querySelector('.cafune-station.active[data-cafune-stop]');if(active)$('cafune-status').textContent='Último treinamento aberto: '+lessons[Number(active.dataset.cafuneStop)].title;}leaving=false;walker.classList.remove('is-walking');});
}

function showTrainingCatalog(groups,published,selectedId){
  document.body.classList.add(selectedId?'trail-view':'catalog-view');
  document.body.classList.remove('lesson-view');
  $('present-title').textContent='Escola da Casa';
  $('present-tabs').hidden=true;
  $('present-controls').innerHTML='';
  $('fullscreen').hidden=true;
  $('catalog-extras').hidden=false;
  $('back-school').href=selectedId?'treinamento.html':'index.html';
  $('back-school').textContent=selectedId?'‹ Trilhas':'‹ Início';
  const stage=$('present-stage');
  if(selectedId){
    const group=groups.find(g=>g.id===selectedId);
    if(!group){
      stage.innerHTML='<section class="catalog-heading"><h1>Trilha não encontrada</h1><a class="catalog-return" href="treinamento.html">Voltar às trilhas</a></section>';
      document.title='Trilha não encontrada · Escola da Casa';return;
    }
    document.title=group.title+' · Escola da Casa';
    stage.innerHTML='<section class="catalog-heading"><h1>'+T.esc(group.title)+'</h1><p>'+T.esc(group.goal||'')+'</p></section>'+cafuneRoute(group,published)+'<div class="formation-grid lesson-grid">'+group.lessons.map((l,i)=>{
      const complete=availableLesson(l,published);
      const inner='<div class="formation-card-text"><strong>'+T.esc(l.title)+'</strong><span>'+(complete?'Abrir treinamento':'Em desenvolvimento')+'</span></div>'+(complete?'<span class="formation-arrow" aria-hidden="true">›</span>':'');
      return complete?'<a class="formation-card lesson-card" data-cafune-lesson="'+i+'" href="'+trainingLink(l.key,group.id)+'">'+inner+'</a>':'<article class="formation-card lesson-card pending">'+inner+'</article>';
    }).join('')+'</div>';
    bindCafune(group,published,stage);
  }else{
    document.title='Trilhas · Escola da Casa';
    stage.innerHTML='<section class="catalog-heading"><h1>Trilhas</h1></section><div class="cafune-greeting"><span class="cafune-sprite" aria-hidden="true"></span><p>Oi, eu sou a Cafuné! Escolha sua trilha.</p></div><div class="formation-grid">'+groups.map(g=>{
      const total=g.lessons.length,ready=g.lessons.filter(l=>availableLesson(l,published)).length;
      return '<a class="formation-card" href="'+trailLink(g.id)+'"><div class="formation-card-text"><strong>'+T.esc(g.title)+'</strong><span>'+countLabel(total)+(ready===0?' · Em desenvolvimento':'')+'</span></div><span class="formation-arrow" aria-hidden="true">›</span></a>';
    }).join('')+'</div>';
  }
}
function start(r,d){record=r;data=d;if(!preview)rememberOpened(r);display();}
$('present-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b){tab=b.dataset.tab;display();window.scrollTo(0,0);}});
$('present-controls').addEventListener('click',e=>{const b=e.target.closest('[data-move]');if(!b)return;current=Math.max(0,Math.min(data.slides.length-1,current+Number(b.dataset.move)));display();});
document.addEventListener('keydown',e=>{if(tab!=='Slides'||!data||/INPUT|TEXTAREA|VIDEO/.test(e.target.tagName))return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();current=Math.max(0,Math.min(data.slides.length-1,current+(e.key==='ArrowRight'?1:-1)));display();}});
$('fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.();};
if(preview&&window!==parent&&parent.escolaTreinoPrevia){$('back-school').hidden=true;tab=parent.escolaTreinoPrevia.tab||'Conteúdo';start(parent.escolaTreinoPrevia.record,parent.escolaTreinoPrevia.data);}
else {
  const key=params.get('lesson');
  const iframe=document.createElement('iframe');iframe.hidden=true;iframe.title='Catálogo de aulas';
  const catalogPromise=new Promise((resolve,reject)=>{iframe.onload=()=>{const value=iframe.contentWindow.escolaAulas;value?resolve(value):reject(Error('Catálogo indisponível.'));};iframe.onerror=()=>reject(Error('Catálogo indisponível.'));});
  iframe.src='index.html?v=trilhas-20261214';document.body.append(iframe);
  Promise.all([catalogPromise,escolaEditorial.read,fetch('escola-trilhas.json').then(r=>r.json())]).then(([lessons,published,trails])=>{
    const registry=T.registry(lessons,trails),groups=T.groups(registry,trails);
    if(!key){showAccessCatalog(groups,published,originTrail);iframe.remove();return;}
    const r=registry.find(l=>l.key===key);
    if(!r||!availableLesson(r,published))throw Error('Treinamento ainda não disponível.');
    if(!groups.some(g=>g.id===originTrail&&g.lessons.some(l=>l.key===key)))originTrail=groups.find(g=>g.lessons.some(l=>l.key===key))?.id||'';
    start(r,T.dataFor(r,published.aulas?.[key],{},encontrosDaCasa));
    iframe.remove();
  }).catch(error=>{$('present-stage').textContent=error.message;});
}