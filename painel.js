'use strict';
const $ = id => document.getElementById(id);
const editor = $('editor');
const status = message => { $('status').textContent = message; };
const esc = escolaEditorial.esc;
const storageKey = 'escola-da-casa-painel-v1';
const areaAulas = 'aulas';
const example = {
  script:'Uma cliente para diante da vitrine e ainda não escolheu. Ana reconhece sua chegada. A Vovozinha mostra como fazer uma pergunta que ajuda a cliente a decidir.',
  prompt:'Animação artesanal 3D de livro ilustrado e stop motion, no balcão da Delícias da Vovó. Use as fichas de Ana e Vovozinha para manter o elenco consistente. Interpretação natural, gestos pequenos, luz quente de padaria e falas em português do Brasil.',
  scenes:'Cena 1 · Plano de conjunto da vitrine. Ana percebe a cliente e faz contato visual.\nCena 2 · A cliente diz que procura algo para levar para o café. Ana pergunta quantas pessoas vão comer.\nCena 3 · A Vovozinha observa a escolha e conclui: “Acolher é ajudar a pessoa a escolher com calma.”',
  cast:['ec-0','ec-4']
};
const areaEstudos = 'estudos';
const endpoint = 'https://api.github.com/repos/deliciasdavovo/escoladeliciasdavovo/contents/escola-publicado.json';
const catalog = {};
const selection = {};
let area = 'inicio';
let trails = [];
let selectedTrail;
let published;
let drafts = {aulas:{}, estudos:{}, producao:{}, personagens:{}};
try { Object.assign(drafts, JSON.parse(localStorage.getItem(storageKey) || '{}')); } catch {}

function save(message = 'Rascunho salvo neste navegador.') {
  try {
    localStorage.setItem(storageKey, JSON.stringify(drafts));
    status(message);
    return true;
  } catch {
    status('Não foi possível guardar o rascunho neste navegador.');
    return false;
  }
}

function field(label, name, value, multiline = true) {
  return '<label>' + esc(label) + (multiline
    ? '<textarea name="' + name + '">' + esc(value) + '</textarea>'
    : '<input name="' + name + '" value="' + esc(value) + '">') + '</label>';
}

function select(entries, selected, id) {
  return '<select id="' + id + '">' + entries.map(entry =>
    '<option value="' + esc(entry.key) + '"' + (entry.key === selected ? ' selected' : '') + '>' +
    esc(entry.group ? entry.group + ' · ' + entry.title : entry.title) + '</option>').join('') + '</select>';
}

function lessonFields(data) {
  const labels = ['Pergunta', 'Resposta correta', 'Alternativa incorreta 1', 'Alternativa incorreta 2', 'Explicação'];
  return sectionCard('Entender',
    field('Texto da aula', 'text', data.text) +
    field('Link do vídeo', 'video', data.video, false) +
    field('Link do PDF', 'pdf', data.pdf, false)) +
    sectionCard('Praticar', field('Atividade para a equipe', 'task', data.task)) +
    sectionCard('Conferir', labels.map((label,i) => field(label,'quiz' + i,data.quiz?.[i])).join(''));
}

const areaLabels = {inicio:'Início', trilhas:'Trilhas', aulas:'Treinamentos', estudos:'Biblioteca', producao:'Produção de vídeos', personagens:'Personagens'};
const areaIcons = {trilhas:'▤', aulas:'▧', estudos:'▦', producao:'▷', personagens:'♙'};
const searchByArea = {};
const sectionByRecord = {};
function normal(value) { return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(); }

function recordPicker(entries, key, extra = '') {
  const query = searchByArea[area] || '';
  const cards = entries.map(entry => {
    const isDraft = Boolean(drafts[area]?.[entry.key]);
    return '<button type="button" class="record-card" data-action="record" data-area="' + esc(area) + '" data-id="' + esc(entry.key) + '" data-search="' +
      esc(normal((entry.group || '') + ' ' + entry.title)) + '" aria-pressed="' + String(entry.key === key) + '">' +
      '<span class="record-symbol" aria-hidden="true">' + areaIcons[area] + '</span><span class="record-info">' +
      (entry.group ? '<small>' + esc(entry.group) + '</small>' : '') +
      '<strong>' + esc(entry.title) + '</strong><small class="draft-label"' + (isDraft ? '' : ' hidden') + '>Rascunho local</small></span></button>';
  }).join('');
  return '<aside class="record-sidebar"><div class="record-sidebar-head"><div><h2>' + areaLabels[area] + '</h2><span class="muted">' +
    entries.length + (entries.length === 1 ? ' documento' : ' documentos') + '</span></div>' + extra + '</div>' +
    '<label class="search-label"><span class="sr-only">Buscar documentos</span><input type="search" id="record-search" placeholder="Buscar documentos…" value="' + esc(query) + '"></label>' +
    '<div class="record-list">' + cards + '<p id="no-records" class="muted" hidden>Nenhum documento encontrado.</p></div></aside>';
}
function actionsFor(kind) {
  if (kind === 'producao') return '<div class="actions"><button data-action="save">Salvar rascunho</button><button data-action="copy-production">Copiar roteiro e prompts</button><button class="primary" data-action="download-production">Baixar roteiro e prompts</button></div>';
  if (kind === 'personagens') return '<div class="actions"><button data-action="save">Salvar ficha</button><button data-action="copy-character">Copiar prompt-base</button><button class="primary" data-action="download-character">Baixar ficha e prompt</button></div>';
  return $('publication-actions').innerHTML;
}
function documentShell(entries, key, title, subtitle, fields, options = {}) {
  const tabs = options.tabs || [];
  const sectionKey = area + ':' + key;
  const active = tabs.includes(sectionByRecord[sectionKey]) ? sectionByRecord[sectionKey] : tabs[0];
  editor.innerHTML = '<div class="document-layout">' + recordPicker(entries,key,options.extra) +
    '<article class="document-workspace"><header class="document-toolbar"><div class="document-location">' +
      '<span>' + areaLabels[area] + '</span><span aria-hidden="true">/</span><strong>' + esc(title) + '</strong></div>' + actionsFor(area) +
    '</header><div class="document-paper"><div class="document-head">' +
      (subtitle ? '<p class="document-category">' + esc(subtitle) + '</p>' : '') + '<h1>' + esc(title) + '</h1>' +
      '<p class="muted doc-note">' + (drafts[area]?.[key] ? 'Rascunho local · alterações guardadas neste navegador' : 'Documento editável · alterações guardadas neste navegador') + '</p></div>' +
      (tabs.length ? '<nav class="document-tabs" aria-label="Seções do documento">' + tabs.map(tab =>
        '<button type="button" data-action="doc-tab" data-id="' + esc(tab) + '" aria-pressed="' + String(tab === active) + '">' + esc(tab) + '</button>').join('') + '</nav>' : '') +
      '<form id="entry">' + fields + '</form></div></article></div>';
  function filterRecords() {
    const value = normal($('record-search').value).trim();
    searchByArea[area] = $('record-search').value;
    let count = 0;
    editor.querySelectorAll('.record-card').forEach(card => { card.hidden = !card.dataset.search.includes(value); if (!card.hidden) count++; });
    $('no-records').hidden = count > 0;
  }
  $('record-search').oninput = filterRecords;
  filterRecords();
  const activeCard = editor.querySelector('.record-card[aria-pressed="true"]');
  const list = editor.querySelector('.record-list');
  if (activeCard && !activeCard.hidden) {
    const box = list.getBoundingClientRect(), cardBox = activeCard.getBoundingClientRect();
    if (cardBox.bottom > box.bottom) list.scrollTop += cardBox.top - box.top;
    if (cardBox.right > box.right) list.scrollLeft += cardBox.left - box.left;
  }
  $('entry').onsubmit = event => event.preventDefault();
  $('entry').oninput = event => {
    capture(); const saved = save();
    if (saved) {
      editor.querySelector('.record-card[aria-pressed="true"] .draft-label')?.removeAttribute('hidden');
      editor.querySelector('.doc-note').textContent = 'Rascunho local · alterações guardadas neste navegador';
    } else editor.querySelector('.doc-note').textContent = 'Alterações não guardadas neste navegador';
    if (event.target.tagName === 'TEXTAREA') resizeText(event.target);
  };
  if (active) activateDocTab(active);
  else resizeDocument();
}
function resizeText(el) {
  if (!el.offsetWidth) return;
  el.style.height = 'auto';
  el.style.height = Math.max(112,el.scrollHeight + 4) + 'px';
}
function resizeDocument() { editor.querySelectorAll('textarea').forEach(resizeText); }
window.addEventListener('resize', resizeDocument);
function activateDocTab(tab) {
  sectionByRecord[area + ':' + selection[area]] = tab;
  editor.querySelectorAll('[data-action="doc-tab"]').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.id === tab)));
  editor.querySelectorAll('[data-doc-panel]').forEach(panel => { panel.hidden = panel.dataset.docPanel !== tab; });
  resizeDocument();
}
function sectionCard(name, contents) { return '<fieldset class="document-block" data-doc-panel="' + esc(name) + '"><legend>' + esc(name) + '</legend>' + contents + '</fieldset>'; }
function render() {
  editor.classList.toggle('overview', area === 'inicio' || area === 'trilhas');
  if (area === 'inicio') { renderHome(); return; }
  if (area === 'trilhas') { renderTrails(); return; }
  const source = catalog[area];
  if (area === 'personagens') { renderCharacters(); return; }
  const defaultKey = area === 'producao' ? 'service-0' : undefined;
  const record = source.find(entry => entry.key === (selection[area] || defaultKey)) || source[0];
  if (!record) { editor.innerHTML = '<p class="muted">Nenhum documento disponível.</p>'; return; }
  const key = selection[area] = record.key;
  const initial = area === 'producao' && key === 'service-0' ? example : {};
  const data = {...record, ...initial, ...published[area]?.[key], ...drafts[area][key]};
  const study = area === areaEstudos;
  const production = area === 'producao';
  const entries = study ? source.map(item => ({...item,title:drafts.estudos[item.key]?.title || published.estudos?.[item.key]?.title || item.title})) : source;
  const fields = study ? '<div class="document-block">' + field('Título', 'title', data.title, false) + '</div>' + data.sections.map((section,i) =>
    '<div class="document-block">' + field(section.title, 'section' + i, section.text) + '</div>').join('') : production ? productionFields(data) : lessonFields(data);
  documentShell(entries,key,data.title,record.group || areaLabels[area],fields,{tabs:study ? [] : production ? ['Roteiro','Prompts','Elenco'] : ['Entender','Praticar','Conferir']});
}

function productionFields(data) {
  const cast = Object.entries({...catalog.personagens, ...drafts.personagens}).map(([key,item]) => [key,{...item,reference:item.reference || catalog.personagens[key]?.reference}]);
  return sectionCard('Roteiro', field('Roteiro','script',data.script)) +
    sectionCard('Prompts', field('Prompt de construção do vídeo','prompt',data.prompt) +
      field('Prompts por cena','scenes',data.scenes) + field('Links das referências','references',data.references)) +
    sectionCard('Elenco','<p class="muted">Selecione os personagens que participam da aula.</p><div class="cast-grid">' + cast.map(([key,item]) =>
      '<label class="cast-card"><input type="checkbox" name="cast" value="' + esc(key) + '"' +
      (data.cast?.includes(key) ? ' checked' : '') + '><span>' + esc(item.name) + '</span></label>').join('') + '</div>' +
      '<h3>Pranchas de referência</h3><div class="actions reference-links">' + cast.filter(([,item]) => escolaEditorial.url(item.reference)).map(([,item]) =>
      '<a href="' + esc(escolaEditorial.url(item.reference)) + '" download>Baixar ' + esc(item.name) + '</a>').join('') + '</div>');
}

const characterFields = {name:'Nome', role:'Função', appearance:'Aparência e figurino', traits:'Personalidade', direction:'Atuação e expressões', voice:'Voz', reference:'Link da imagem oficial', prompt:'Prompt-base'};
function renderCharacters() {
  const characters = {...catalog.personagens, ...drafts.personagens};
  const entries = Object.entries(characters).map(([key, value]) => ({key,title:value.name || 'Novo personagem',group:value.role || ''}));
  const key = selection.personagens = selection.personagens || entries[0].key;
  const item = {...catalog.personagens[key], ...characters[key]};
  item.reference ||= catalog.personagens[key]?.reference;
  const picture = escolaEditorial.url(item.reference);
  const fields = (picture ? '<div class="reference-card"><img class="reference" src="' + esc(picture) + '" referrerpolicy="no-referrer" alt="Referência de ' + esc(item.name) +
    '"><div><h3>Prancha de referência</h3><a href="' + esc(picture) + '" target="_blank" rel="noopener">Abrir imagem oficial</a></div></div>' : '') +
    '<div class="document-block">' + Object.entries(characterFields).map(([name,label]) =>
      field(label,name,item[name],name!=='name'&&name!=='reference')).join('') + '</div>';
  documentShell(entries,key,item.name || 'Novo personagem',item.role || 'Biblioteca de personagens',fields,
    {extra:'<button class="add-record" data-action="add-character" aria-label="Adicionar personagem" title="Adicionar personagem">+</button>'});
}

function capture() {
  const form = new FormData($('entry'));
  const value = name => String(form.get(name) || '').trim();
  const key = selection[area];
  let data;
  if (area === areaAulas) {
    data = Object.fromEntries(['text','task','video','pdf'].map(name => [name,value(name)]));
    const quiz = Array.from({length:5}, (_,i) => value('quiz' + i));
    if (quiz.some(Boolean)) data.quiz = quiz;
  } else if (area === areaEstudos) {
    data = {title:value('title'), sections:catalog.estudos.find(study => study.key===key).sections.map(
      (section,i) => ({title:section.title,text:value('section' + i)}))};
  } else if (area === 'producao') {
    data = {script:value('script'),prompt:value('prompt'),scenes:value('scenes'),references:value('references'),cast:form.getAll('cast')};
  } else data = Object.fromEntries(Object.keys(characterFields).map(name => [name,value(name)]));
  drafts[area][key] = data;
  return data;
}

function validate(data) {
  if (area === areaEstudos && !data.title) throw new Error('Preencha o título do estudo.');
  if (data.quiz && (data.quiz.slice(0,4).some(value => !value) || new Set(data.quiz.slice(1,4)).size !== 3)) {
    throw new Error('Preencha a pergunta e três alternativas diferentes.');
  }
  for (const name of ['video','pdf']) {
    const value = data[name];
    if (value && (!escolaEditorial.url(value) || (!/^https:\/\//i.test(value) && !value.startsWith('materiais/')))) {
      throw new Error('Use um link HTTPS ou um arquivo da pasta materiais/.');
    }
  }
}

function preview(data) {
  const key = selection[area];
  window.escolaPrevia = {...published,[area]:{...published[area],[key]:data}};
  showPage(area,key,true);
}

function showPage(pageArea,key,isDraft=false) {
  const frame = $('preview-frame');
  const integrated = key.startsWith('IS');
  const activeArea = pageArea;
  frame.onload = async () => {
    const page = frame.contentWindow;
    if (activeArea === areaEstudos) {
      await page.escolaEstudos;
      const detail = page.document.getElementById(key);
      detail.querySelector('details').open = true;
      detail.scrollIntoView();
    } else if (!integrated) {
      await page.escolaAulas;
      const split = key.lastIndexOf('-');
      page.openCourse(key.slice(0,split));
      page.chooseLesson(Number(key.slice(split+1)));
    }
  };
  $('preview-dialog').showModal();
  frame.title = isDraft ? 'Prévia no site da equipe' : 'Aula no site da equipe';
  $('preview-dialog').querySelector('button').textContent = isDraft ? 'Fechar prévia' : 'Fechar aula';
  frame.src = (pageArea === areaEstudos ? 'biblioteca.html' : 'index.html') + (isDraft ? '?previa' : '') + (integrated ? '#' + key : '');
}

async function copy(value) {
  if (!value.trim()) { status('Preencha o prompt antes de copiar.'); return; }
  try { await navigator.clipboard.writeText(value); status('Copiado.'); }
  catch { status('Selecione o texto no campo para copiar.'); }
}

function characterText(character) {
  return Object.entries(characterFields).map(([key,label]) => {
    const value = key==='reference' ? escolaEditorial.url(character[key]) : character[key];
    return value ? label + '\n' + value : '';
  }).filter(Boolean).join('\n\n');
}

function productionText(lesson,data) {
  const cast = {...catalog.personagens,...drafts.personagens};
  const characters = data.cast.map(key => {
    const character = {...catalog.personagens[key],...cast[key]};
    character.reference ||= catalog.personagens[key]?.reference;
    return characterText(character);
  }).filter(Boolean);
  return ['ESCOLA DA CASA — PRODUÇÃO DE VÍDEO',lesson.group + ' — ' + lesson.title,
    data.script && 'ROTEIRO\n' + data.script,
    data.prompt && 'PROMPT GERAL\n' + data.prompt,
    data.scenes && 'PROMPTS POR CENA\n' + data.scenes,
    data.references && 'REFERÊNCIAS DA AULA\n' + data.references,
    characters.length && 'ELENCO\n\n' + characters.join('\n\n')
  ].filter(Boolean).join('\n\n');
}

function downloadText(name,content) {
  if (!content.trim()) { status('Preencha o material antes de baixar.'); return; }
  const url=URL.createObjectURL(new Blob([content+'\n'],{type:'text/plain;charset=utf-8'}));
  const anchor=document.createElement('a');
  anchor.href=url;
  anchor.download=name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]+/g,'-')+'.txt';
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url),1000);
  status('Arquivo de produção preparado para baixar.');
}

editor.addEventListener('click', event => {
  const control = event.target.closest('[data-action]');
  if (!control) return;
  const action = control.dataset.action;
  if (action === 'doc-tab') { activateDocTab(control.dataset.id); return; }
  if (action === 'area') { navigate(control.dataset.id); return; }
  if (action === 'encounter') { openEncounter(control.dataset.id); return; }
  if (action === 'trails') { selectedTrail = undefined; navigate('trilhas'); return; }
  if (action === 'trail') { selectedTrail = control.dataset.id; renderTrails(); return; }
  if (action === 'record') { navigate(control.dataset.area,control.dataset.id); return; }
  if (action === 'open-lesson') { showPage(areaAulas,control.dataset.id); return; }
  if (!$('entry')) return;
  const data = capture();
  if (action === 'save') save();
  if (action === 'preview' || action === 'publish') {
    try {
      validate(data);
      if (action === 'preview') preview(data);
      else { $('publication-status').textContent = ''; $('publish-dialog').showModal(); }
    } catch (error) { status(error.message); }
  }
  if (action === 'copy-character') copy(data.prompt);
  if (action === 'download-character') {
    downloadText('Ficha-' + (data.name || 'personagem'),characterText(data));
  }
  if (action === 'copy-production' || action === 'download-production') {
    if (![data.script,data.prompt,data.scenes,data.references].some(Boolean) && !data.cast.length) {
      status('Preencha o material da aula ou selecione um personagem.');
      return;
    }
    const key = selection.producao;
    const lesson = catalog.producao.find(item => item.key === key);
    const text = productionText(lesson,data);
    if (action === 'copy-production') copy(text);
    else downloadText('Producao-' + key,text);
  }
  if (action === 'add-character') {
    const key = crypto.randomUUID();
    drafts.personagens[key] = {name:'Novo personagem'};
    selection.personagens = key;
    save();
    renderCharacters();
    $('entry').elements.name.select();
  }
});

$('preview-dialog').addEventListener('close', () => {
  $('preview-frame').onload = null;
  $('preview-frame').src = 'about:blank';
  delete window.escolaPrevia;
});
$('cancel-publication').onclick = () => $('publish-dialog').close();
$('publish-dialog').addEventListener('close', () => { $('token').value=''; });

function encode(value) {
  return btoa(Array.from(new TextEncoder().encode(value), byte => String.fromCharCode(byte)).join(''));
}
function decode(value) {
  return new TextDecoder().decode(Uint8Array.from(atob(value), char => char.charCodeAt(0)));
}

$('publication').onsubmit = async event => {
  event.preventDefault();
  const action = $('confirm-publication');
  const report = message => { $('publication-status').textContent = message; };
  const activeArea = area;
  const key = selection[area];
  const token = $('token').value.trim();
  $('token').value = '';
  action.disabled = true;
  $('cancel-publication').disabled = true;
  report('Enviando a atualização ao GitHub…');
  try {
    const data = capture();
    validate(data);
    const headers = {Authorization:'Bearer ' + token, Accept:'application/vnd.github+json'};
    const current = await fetch(endpoint + '?ref=main', {headers, cache:'no-store'});
    if (!current.ok) throw new Error('Não foi possível ler o conteúdo no GitHub (HTTP ' + current.status + '). Confira a permissão do token.');
    const file = await current.json();
    const next = JSON.parse(decode(file.content));
    if (JSON.stringify(next[activeArea][key]) !== JSON.stringify(published[activeArea][key])) {
      published = next;
      throw new Error('Esta página mudou desde que o painel abriu. Confira a versão publicada antes de confirmar de novo.');
    }
    if (activeArea === areaAulas) {
      const original = catalog.aulas.find(lesson => lesson.key === key);
      for (const field of ['text','task','quiz']) {
        if (JSON.stringify(data[field]) === JSON.stringify(original[field])) delete data[field];
      }
    }
    next[activeArea][key] = data;
    const response = await fetch(endpoint, {method:'PUT',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({
      branch:'main', message:'Atualiza conteúdo da Escola da Casa', sha:file.sha,
      content:encode(JSON.stringify(next,null,2) + '\n')
    })});
    if (!response.ok) throw new Error(response.status === 409
      ? 'O conteúdo foi atualizado por outra publicação. Tente novamente.'
      : 'O GitHub recusou a publicação (HTTP ' + response.status + '). Confira a permissão de escrita.');
    published = next;
    delete drafts[activeArea][key];
    save('Alteração enviada. O GitHub Pages pode levar alguns minutos para atualizar o site.');
    $('publish-dialog').close();
  } catch (error) { report(error.message); }
  finally { action.disabled = false; $('cancel-publication').disabled = false; }
};

function navigate(next, key) {
  area = next;
  if (key) selection[next] = key;
  document.querySelectorAll('[data-panel]').forEach(tab => tab.setAttribute('aria-pressed',String(tab.dataset.panel===next)));
  status('');
  render();
  window.scrollTo({top:0,behavior:'auto'});
}

function renderHome() {
  const areas = [
    ['trilhas','Trilhas de treinamento',trails.length,'Organize a formação por macro e microcategorias.'],
    ['aulas','Treinamentos',catalog.aulas.length,'Edite aulas, atividades, vídeos e avaliações.'],
    ['estudos','Biblioteca do Conhecimento',catalog.estudos.length,'Abra e edite os documentos de referência.'],
    ['producao','Produção de vídeos',catalog.producao.length,'Crie roteiros, prompts e referências por aula.'],
    ['personagens','Personagens',Object.keys({...catalog.personagens,...drafts.personagens}).length,'Consulte as fichas e as pranchas do elenco.']
  ];
  editor.innerHTML = '<div class="overview-heading"><div><p class="document-category">ESPAÇO DE TRABALHO</p><h1>Painel da gestora</h1><p class="muted">Encontre os documentos da Escola da Casa.</p></div></div>' +
    '<div class="workspace-grid">' + areas.map(([id,title,count,description]) =>
      '<button class="workspace-card" type="button" data-action="area" data-id="' + id + '"><span class="workspace-symbol" aria-hidden="true">' + areaIcons[id] + '</span><span class="workspace-count">' + count + (id === 'trilhas' ? ' trilhas' : id === 'personagens' ? ' personagens' : ' documentos') + '</span><strong>' + title + '</strong><span class="muted">' + description + '</span></button>').join('') + '</div>' +
    '<div class="dashboard-list"><h2>Encontros para aplicar</h2><div class="encounter-grid">' +
      encontrosDaCasa.map(item => '<article class="encounter-card"><small>' + esc(item.area) + '</small><h3>' + esc(item.title) + '</h3><button data-action="encounter" data-id="' + esc(item.id) + '">Abrir encontro</button></article>').join('') +
    '</div></div>';
}

function renderTrails() {
  const trail = trails.find(item => item.id === selectedTrail);
  if (!trail) {
    editor.innerHTML = '<div class="overview-heading"><h1>Trilhas de treinamento</h1><p class="muted">Selecione uma trilha para consultar seus módulos e aulas.</p></div><div class="trail-grid">' + trails.map(item =>
      `<article class="trail-card"><h3>${esc(item.title)}</h3><p>${esc(item.goal)}</p>
      <button data-action="trail" data-id="${item.id}">Abrir ${esc(item.title)}</button></article>`
    ).join('') + '</div>';
    return;
  }
  editor.innerHTML = `<p><button data-action="trails">← Todas as trilhas</button></p><h2>${esc(trail.title)}</h2>
    <p>${esc(trail.goal)}</p><p class="muted">${esc(trail.audience)}</p>
    ${trail.micros.map(micro => {
      const lessons = micro.lessons.map(key => catalog.aulas.find(item => item.key === key)).filter(Boolean);
      const studies = micro.studies.map(key => catalog.estudos.find(item => item.key === key)).filter(Boolean);
      return `<details class="micro"><summary>${esc(micro.title)}</summary>
        <p>${esc(micro.observe)}</p>
        ${!lessons.length ? `<p class="muted">${esc(micro.development)}</p>` : ''}
        ${lessons.map(lesson => `<div class="actions">
          <button data-action="open-lesson" data-id="${esc(lesson.key)}">Abrir aula: ${esc(lesson.title)}</button>
          <button data-action="record" data-area="aulas" data-id="${esc(lesson.key)}" aria-label="Editar ${esc(lesson.title)}">Editar</button>
        </div>`).join('')}
        ${studies.map(study => `<p><a target="_blank" rel="noopener" href="biblioteca.html#${esc(study.key)}">${esc(study.title)} ↗</a></p>`).join('')}
      </details>`;
    }).join('')}`;
}

function openEncounter(id) {
  const encounter = encontrosDaCasa.find(item => item.id === id);
  if (!encounter) return;
  const material = published.aulas[encounter.lesson];
  $('encounter-content').innerHTML = `<h2>${esc(encounter.title)}</h2>
    <h3>Situação para a equipe</h3><p>${esc(encounter.situation)}</p>
    <p><strong>${esc(encounter.question)}</strong></p>
    ${escolaEditorial.url(material?.video)
      ? '<h3>Vídeo do encontro</h3>' + escolaEditorial.materials({video:material.video})
      : '<p class="muted">O vídeo deste encontro ainda pode ser vinculado em Editar aulas.</p>'}
    <h3>Treinamento conduzido pela gestora</h3><p>${esc(encounter.apply)}</p>
    <h3>O que observar no turno</h3><p>${esc(encounter.observe)}</p>
    <div class="actions"><button id="encounter-lesson">Abrir aula de apoio</button>
    <button id="encounter-edit">Editar material da aula</button></div>`;
  const dialog = $('encounter-dialog');
  $('encounter-lesson').onclick = () => { dialog.close(); showPage(areaAulas,encounter.lesson); };
  $('encounter-edit').onclick = () => { dialog.close(); navigate(areaAulas,encounter.lesson); };
  dialog.showModal();
}

function loadCatalog(id, property) {
  const frame = $(id);
  if (frame.contentWindow[property]) return frame.contentWindow[property];
  return new Promise((resolve,reject) => {
    frame.addEventListener('load', () => {
      const result = frame.contentWindow[property];
      if (result) resolve(result);
      else reject(new Error('Catálogo indisponível.'));
    }, {once:true});
  });
}
Promise.all([
  loadCatalog('catalog-aulas','escolaAulas'), loadCatalog('catalog-estudos','escolaEstudos'),
  escolaEditorial.read, fetch('escola-elenco.json?v=aurora').then(response => response.json()),
  fetch('escola-trilhas.json').then(response => response.json())
]).then(([lessons,studies,data,characters,trackCatalog]) => {
  catalog.aulas = catalog.producao = lessons;
  catalog.estudos = studies;
  catalog.personagens = Object.fromEntries(characters.map((item,i) => ['ec-' + i,item]));
  published = data;
  trails = trackCatalog;
  document.querySelectorAll('[data-panel]').forEach(button => button.addEventListener('click', () => navigate(button.dataset.panel)));
  navigate(area);
}).catch(error => status('Não foi possível abrir o painel. ' + error.message));
