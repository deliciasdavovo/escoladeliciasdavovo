'use strict';
(() => {
  const boards=window.PranchetasDaCasa||[];
  const types=[['reposicao','Reposição'],['faxina','Faxinas'],['rotina','Rotinas diárias']];
  const note={reposicao:'Use a mesma unidade de medida no mínimo e no disponível. As quantidades mínimas são editáveis por unidade; a reposição é calculada quando os dois campos são preenchidos.',faxina:'Defina a frequência e o dia previstos por unidade. Execute conforme os POPs e as instruções aprovadas pela gestão. Marque N/A para áreas ou equipamentos não existentes.',rotina:'Confira durante o turno. Registre faltas, pedidos pendentes e outras situações que precisam de passagem de responsabilidade.'};
  const key='escola-pranchetas-v1';
  const $=id=>document.getElementById(id);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let state={plans:{},records:{},prefs:{},drive:''},storageOk=true;
  try{const read=JSON.parse(localStorage.getItem(key)||'null');if(read&&typeof read==='object'){state={...state,...read};state.plans=state.plans||{};state.records=state.records||{};state.prefs=state.prefs||{};}}catch(e){storageOk=false}
  const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(state));storageOk=true;$('saved').textContent='Salvo neste navegador. Os registros não são sincronizados.'}catch(e){storageOk=false;$('saved').textContent='Não foi possível salvar neste navegador. Imprima antes de sair.'}};
  const parseHash=()=>boards.find(b=>b.id===location.hash.slice(1));
  let active=parseHash()||boards.find(b=>b.id===state.prefs.board)||boards[0];
  $('unit').value=['matriz','vila'].includes(state.prefs.unit)?state.prefs.unit:'matriz';
  $('shift').value=['manha','tarde','integral'].includes(state.prefs.shift)?state.prefs.shift:'manha';
  $('date').value=today();
  function planKey(){return [$('unit').value,active.id].join(':')}
  function recordKey(){return [$('unit').value,active.id,$('date').value,$('shift').value].join(':')}
  function record(){const k=recordKey();return state.records[k]||(state.records[k]={rows:{},responsible:'',reviewer:'',notes:''})}
  function plan(){const k=planKey();return state.plans[k]||(state.plans[k]={rows:{}})}
  function rowId(gi,ii){return gi+'-'+ii}
  function allGroups(){return active.units?active.units[$('unit').value]:active.groups}
  function rows(){return allGroups().flatMap((g,gi)=>g.items.map((item,ii)=>({...item,id:rowId(gi,ii)})))}
  const selected=(a,b)=>a===b?' selected':'';
  const statusOpt=s=>['','feito','na'].map((v,i)=>'<option value="'+v+'"'+selected(s||'',v)+'>'+['Pendente','Feito','N/A'][i]+'</option>').join('');
  const freqOpt=s=>['','Diária','Semanal','Quinzenal','Mensal','Conforme necessidade'].map(v=>'<option value="'+esc(v)+'"'+selected(s||'',v)+'>'+esc(v||'A definir')+'</option>').join('');
  const amount=(a,b)=>{if(a===''||b===''||a==null||b==null)return '';const x=Number(a),y=Number(b);return Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&y>=0?Math.max(0,Math.round((x-y)*1000)/1000).toLocaleString('pt-BR',{maximumFractionDigits:3}):''};
  function renderTabs(){
    $('tabs').innerHTML=types.map(([id,label])=>'<button type="button" data-type="'+id+'" aria-pressed="'+String(active.type===id)+'">'+label+'</button>').join('');
    $('board-list').innerHTML=boards.filter(b=>b.type===active.type).map(b=>{
      const gs=b.units?b.units[$('unit').value]:b.groups;
      return '<a class="board-link" href="#'+b.id+'" aria-current="'+String(b.id===active.id)+'">'+esc(b.title)+'<small>'+gs.reduce((sum,g)=>sum+g.items.length,0)+' itens</small></a>'
    }).join('');
  }
  function cell(label,inner){return '<td data-label="'+label+'">'+inner+'</td>'}
  function inputNum(field,id,item,value){return '<input type="number" inputmode="decimal" min="0" step="any" data-row="'+id+'" data-field="'+field+'" value="'+esc(value??'')+'" aria-label="'+esc((field==='minimum'?'Quantidade mínima de ':'Quantidade disponível de ')+item.name)+'">'}
  function statusInput(id,item,r){return '<select data-row="'+id+'" data-field="status" aria-label="'+esc('Conferência de '+item.name)+'">'+statusOpt(r.status)+'</select>'}
  function rowHTML(item,gi,ii){
    const id=rowId(gi,ii);const p=plan().rows[id]||{},r=record().rows[id]||{};
    let name=esc(item.name)+(item.portion?'<span class="portion">Porção: '+esc(item.portion)+'</span>':'')+(item.ref?'<a href="#'+esc(item.ref)+'">Abrir prancheta ↗</a>':'');
    let fields='';
    if(active.type==='reposicao'){
      fields=cell('Mínimo',inputNum('minimum',id,item,p.minimum))+cell('Disponível',inputNum('available',id,item,r.available))+cell('A repor','<output class="calc" aria-label="Quantidade a repor">'+amount(p.minimum,r.available)+'</output>')+cell('Conferido','<input type="checkbox" data-row="'+id+'" data-field="done" aria-label="'+esc('Conferido: '+item.name)+'"'+(r.done?' checked':'')+'>');
    }else if(active.type==='faxina'){
      fields=cell('Frequência','<select data-row="'+id+'" data-field="frequency" aria-label="'+esc('Frequência de '+item.name)+'">'+freqOpt(p.frequency)+'</select>')+cell('Dia / turno','<input type="text" data-row="'+id+'" data-field="planned" maxlength="60" value="'+esc(p.planned??'')+'" aria-label="'+esc('Dia ou turno previsto de '+item.name)+'" placeholder="A definir">')+cell('Conferência',statusInput(id,item,r));
    }else fields=cell('Conferência',statusInput(id,item,r));
    const cls=active.type==='reposicao'?(r.done?'done':''):(r.status==='feito'?'done':r.status==='na'?'na':'');
    return '<tr data-item="'+id+'" class="'+cls+'"><td>'+name+'</td>'+fields+'</tr>'
  }
  function render(){
    renderTabs();
    $('board-title').textContent=active.title;$('board-desc').textContent=active.desc;$('board-note').textContent=note[active.type];
    $('responsible').value=record().responsible||'';$('reviewer').value=record().reviewer||'';$('notes').value=record().notes||'';
    let headings=active.type==='reposicao'?'<th class="item-col" scope="col">Produto / item</th><th class="number-col" scope="col">Mínimo</th><th class="number-col" scope="col">Disponível</th><th class="number-col" scope="col">A repor</th><th class="check-col" scope="col">Conferido</th>':active.type==='faxina'?'<th class="item-col" scope="col">Área / tarefa</th><th class="freq-col" scope="col">Frequência</th><th class="day-col" scope="col">Dia / turno</th><th class="status-col" scope="col">Conferência</th>':'<th class="routine-item" scope="col">Tarefa</th><th scope="col">Conferência</th>';
    $('board-content').innerHTML=allGroups().map((g,gi)=>'<section class="board-group"><h3 id="group-'+gi+'">'+esc(g.label)+'</h3><table class="board-table '+(active.type==='rotina'?'routine-table':'')+'" aria-labelledby="group-'+gi+'"><thead><tr>'+headings+'</tr></thead><tbody>'+g.items.map((item,ii)=>rowHTML(item,gi,ii)).join('')+'</tbody></table></section>').join('');
    renderProgress();
    $('saved').textContent=storageOk?'Os registros ficam neste navegador.':'O armazenamento local está indisponível. Imprima antes de sair.';
  }
  function renderProgress(){
    const rr=record().rows;let done=0,na=0;const total=rows().length;
    for(const item of rows()){const r=rr[item.id]||{};if(active.type==='reposicao'?r.done:r.status==='feito')done++;else if(r.status==='na')na++}
    $('progress').textContent=done+' de '+(total-na)+' conferidos'+(na?' · '+na+' N/A':'');
  }
  function selectBoard(b){if(!b)return;active=b;state.prefs.board=b.id;save();render()}
  $('tabs').addEventListener('click',e=>{const b=e.target.closest('[data-type]');if(!b)return;const first=boards.find(x=>x.type===b.dataset.type);if(first){if(location.hash==='#'+first.id)selectBoard(first);else location.hash=first.id}});
  window.addEventListener('hashchange',()=>{const b=parseHash();if(b)selectBoard(b)});
  for(const id of ['unit','date','shift'])$(id).addEventListener('change',()=>{if(!$('date').value)$('date').value=today();state.prefs.unit=$('unit').value;state.prefs.shift=$('shift').value;save();render()});
  for(const id of ['responsible','reviewer','notes'])$(id).addEventListener('input',()=>{record()[id]=$(id).value;save()});
  function update(e){
    const el=e.target;if(!el.dataset.row||!el.dataset.field)return;
    const id=el.dataset.row,field=el.dataset.field;
    if(el.type==='number'&&!el.validity.valid)return;
    const isPlan=['minimum','frequency','planned'].includes(field);
    const target=(isPlan?plan():record()).rows;
    const item=target[id]||(target[id]={});
    item[field]=el.type==='checkbox'?el.checked:el.value;
    const tr=el.closest('tr');
    const r=record().rows[id]||{},p=plan().rows[id]||{};
    const out=tr.querySelector('.calc');if(out)out.textContent=amount(p.minimum,r.available);
    tr.classList.toggle('done',active.type==='reposicao'?!!r.done:r.status==='feito');
    tr.classList.toggle('na',r.status==='na');
    renderProgress();save();
  }
  $('board-content').addEventListener('input',update);
  $('board-content').addEventListener('change',update);
  $('clear').addEventListener('click',()=>{if(!confirm('Limpar apenas o registro desta prancheta, unidade, data e turno? As quantidades mínimas e o planejamento de faxinas serão mantidos.'))return;delete state.records[recordKey()];save();render()});
  function preparePrint(){$('print-notes').textContent=$('notes').value||''}
  window.addEventListener('beforeprint',preparePrint);
  function printBoard(){preparePrint();window.print()}
  $('print').addEventListener('click',printBoard);$('print-bottom').addEventListener('click',printBoard);
  function validDrive(raw){try{const url=new URL(raw);return url.protocol==='https:'&&['drive.google.com','docs.google.com'].includes(url.hostname)&&!url.username&&!url.password?url.href:''}catch(e){return ''}}
  function renderDrive(){const url=validDrive(state.drive||'');$('drive-url').value=url;$('drive-open').hidden=!url;if(url)$('drive-open').href=url;else $('drive-open').removeAttribute('href');$('remove-drive').disabled=!url;$('drive-status').textContent=url?'Link vinculado neste navegador. O acesso depende das permissões do Drive.':''}
  $('drive-form').addEventListener('submit',e=>{e.preventDefault();const url=validDrive($('drive-url').value.trim());if(!url){$('drive-status').textContent='Informe um link HTTPS de drive.google.com ou docs.google.com.';return}state.drive=url;save();renderDrive()});
  $('remove-drive').addEventListener('click',()=>{state.drive='';save();renderDrive()});
  render();renderDrive();
})();
