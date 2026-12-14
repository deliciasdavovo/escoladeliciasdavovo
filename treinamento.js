'use strict';
const T=EscolaTreinamentos, $=id=>document.getElementById(id);
const preview=new URLSearchParams(location.search).has('previa');
let record,data,tab='Conteúdo',current=0;
function safe(value){return T.safeUrl(value,preview);}
function display(){
  $('present-title').textContent=record.title;
  document.title=record.title+' · Escola da Casa';
  if(!preview){$('back-school').href='treinamento.html';$('back-school').textContent='Trilhas';}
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
function showTrainingCatalog(lessons,trails,published){
  $('present-title').textContent='Trilhas de treinamento';
  $('present-tabs').hidden=true;
  const groups=T.groups(lessons,trails);
  $('present-stage').innerHTML=groups.map(g=>{
    const available=g.lessons.filter(l=>!l.planned||published.aulas?.[l.key]?.documentHtml||published.aulas?.[l.key]?.slides?.length);
    if(!available.length)return '';
    return '<section class="training-group"><div class="training-group-head"><h2>'+T.esc(g.title)+'</h2></div><div class="training-card-grid">'+available.map(l=>'<a class="training-card" style="text-decoration:none" href="treinamento.html?lesson='+encodeURIComponent(l.key)+'"><span class="training-card-icon" aria-hidden="true">▧</span><span class="training-card-body"><strong>'+T.esc(l.title)+'</strong><small>'+T.esc(l.group)+'</small></span></a>').join('')+'</div></section>';
  }).join('');
}
function start(r,d){record=r;data=d;display();}
$('present-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b){tab=b.dataset.tab;display();window.scrollTo(0,0);}});
$('present-controls').addEventListener('click',e=>{const b=e.target.closest('[data-move]');if(!b)return;current=Math.max(0,Math.min(data.slides.length-1,current+Number(b.dataset.move)));display();});
document.addEventListener('keydown',e=>{if(tab!=='Slides'||!data||/INPUT|TEXTAREA|VIDEO/.test(e.target.tagName))return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();current=Math.max(0,Math.min(data.slides.length-1,current+(e.key==='ArrowRight'?1:-1)));display();}});
$('fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.();};
if(preview&&window!==parent&&parent.escolaTreinoPrevia){$('back-school').hidden=true;tab=parent.escolaTreinoPrevia.tab||'Conteúdo';start(parent.escolaTreinoPrevia.record,parent.escolaTreinoPrevia.data);}
else {
  const key=new URLSearchParams(location.search).get('lesson');
  const iframe=document.createElement('iframe');iframe.hidden=true;iframe.title='Catálogo de aulas';
  const catalogPromise=new Promise((resolve,reject)=>{iframe.onload=()=>{const value=iframe.contentWindow.escolaAulas;value?resolve(value):reject(Error('Catálogo indisponível.'));};iframe.onerror=()=>reject(Error('Catálogo indisponível.'));});
  iframe.src='index.html?v=conteudo-20261214';document.body.append(iframe);
  Promise.all([catalogPromise,escolaEditorial.read,fetch('escola-trilhas.json').then(r=>r.json())]).then(([lessons,published,trails])=>{
    const r=T.registry(lessons,trails).find(l=>l.key===key);
    if(!key){showTrainingCatalog(T.registry(lessons,trails),trails,published);iframe.remove();return;}
    if(!r)throw Error('Treinamento não encontrado.');
    start(r,T.dataFor(r,published.aulas?.[key],{},encontrosDaCasa));
    iframe.remove();
  }).catch(error=>{$('present-stage').textContent=error.message;});
}