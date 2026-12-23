'use strict';
(() => {
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=x=>JSON.parse(JSON.stringify(x));
const types=[['reposicao','Reposição'],['faxina','Faxinas'],['rotina','Rotinas diárias']];
let published=clone(window.PranchetasDaCasa||[]),boards=clone(published),draft=false,draftBase='',working=null;
const draftKey='escola-pranchetas-visuais-draft-v1',driveKey='escola-pranchetas-drive-v1',prefsKey='escola-pranchetas-prefs-v1';
let prefs={};
const get=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch(e){return fallback}};
const put=(key,data)=>{try{localStorage.setItem(key,JSON.stringify(data));return true}catch(e){return false}};
const remove=key=>{try{localStorage.removeItem(key)}catch(e){}};
const notice=msg=>{$('notice').hidden=!msg;$('notice').textContent=msg||''};
const loaded=get(draftKey,null);if(loaded&&Array.isArray(loaded.boards)){boards=loaded.boards;draftBase=loaded.base;draft=true}
prefs=get(prefsKey,{});
let activeId=boards.find(b=>b.id===location.hash.slice(1))?.id||boards.find(b=>b.id===prefs.board)?.id||boards[0]?.id;
$('unit').value=prefs.unit==='vila'?'vila':'matriz';
const unitName=()=>$('unit').value==='vila'?'Vila Nova':'Matriz';
const active=()=>boards.find(b=>b.id===activeId);
const groupsFor=b=>b.units?b.units[$('unit').value]:b.groups;
const items=gs=>gs.reduce((n,g)=>n+g.items.length,0);
const amount=i=>i.quantity??i.portion??'';
const cleanKey='escola-faxinas-execucao-v1';
let cleanChecks=get(cleanKey,{}),period='month';
const two=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate());
const parseDate=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};
const addDays=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12);
const monday=d=>addDays(d,-((d.getDay()+6)%7));
const dayNames=['DOM','SEG','TER','QUA','QUI','SEX','SÁB'];
let monthDate=iso(new Date()).slice(0,7),weekDate=iso(new Date());
$('clean-month-input').value=monthDate;$('clean-week-input').value=weekDate;
function periodDates(){
 if(period==='week'){const first=monday(parseDate(weekDate));return Array.from({length:7},(_,i)=>addDays(first,i))}
 const [y,m]=monthDate.split('-').map(Number),n=new Date(y,m,0).getDate();
 return Array.from({length:n},(_,i)=>new Date(y,m-1,i+1,12));
}
function periodTitle(ds){
 if(period==='week')return 'Semana de '+ds[0].toLocaleDateString('pt-BR')+' a '+ds.at(-1).toLocaleDateString('pt-BR');
 return ds[0].toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
}
function checkKey(b,info,date){return [b.id,$('unit').value,info,date].join('|')}
function itemId(b,g,i,gi,ii){return i.checkId||b.id+'-'+(b.units?$('unit').value:'comum')+'-'+gi+'-'+ii}
function renderCleaning(b,gs){
 const ds=periodDates(),title=periodTitle(ds);
 $('clean-week').setAttribute('aria-pressed',String(period==='week'));$('clean-month').setAttribute('aria-pressed',String(period==='month'));
 $('clean-month-label').hidden=period!=='month';$('clean-week-label').hidden=period!=='week';
 $('sheet-unit').textContent=unitName()+' • '+title;
 $('board-scope').textContent='Registro de execução de '+unitName();
 const colGroups=[];for(const d of ds){const wk=iso(monday(d));const prev=colGroups.at(-1);if(prev?.week===wk)prev.count++;else colGroups.push({week:wk,count:1})}
 const weekHeading=period==='month'?'<tr class="week-head"><th scope="col">Atividade / área</th>'+colGroups.map((g,i)=>'<th colspan="'+g.count+'" scope="colgroup">SEM '+(i+1)+'</th>').join('')+'</tr>':'';
 const dates='<tr class="date-head"><th scope="col">'+(period==='month'?'Data da execução':'Atividade / área')+'</th>'+ds.map(d=>'<th scope="col" class="'+(d.getDay()===0?'sunday':'')+'"><small>'+dayNames[d.getDay()]+'</small><strong>'+two(d.getDate())+(period==='week'?'/'+two(d.getMonth()+1):'')+'</strong></th>').join('')+'</tr>';
 let marked=0;
 const rows=gs.map((g,gi)=>'<tr class="group-row"><th colspan="'+(ds.length+1)+'" scope="rowgroup">'+esc(g.label||'Atividades')+'</th></tr>'+g.items.map((i,ii)=>{
 const id=itemId(b,g,i,gi,ii);
 return '<tr class="task-row"><th scope="row">'+esc(i.name)+'</th>'+ds.map(d=>{const dt=iso(d),check=!!cleanChecks[checkKey(b,id,dt)];if(check)marked++;return '<td class="'+(d.getDay()===0?'sunday':'')+'"><button class="clean-cell'+(check?' checked':'')+'" type="button" data-clean-item="'+esc(id)+'" data-clean-date="'+dt+'" aria-label="'+esc(i.name+' — '+d.toLocaleDateString('pt-BR'))+'" aria-pressed="'+check+'"><span aria-hidden="true">'+(check?'✓':'')+'</span></button></td>'}).join('')+'</tr>'
 }).join('')).join('');
 $('board-content').innerHTML='<div class="clean-table-scroll"><table class="clean-table '+(period==='month'?'monthly':'weekly')+'" aria-label="'+esc(b.title+' '+title)+'"><colgroup><col class="activity-col">'+ds.map(()=>'<col class="day-col">').join('')+'</colgroup><thead><tr class="print-period"><th colspan="'+(ds.length+1)+'">'+esc(b.title+' | '+unitName()+' | '+title)+'</th></tr>'+weekHeading+dates+'</thead><tbody>'+rows+'</tbody></table></div><p class="clean-legend"><span class="legend-square">✓</span> Faxina realizada <span class="legend-empty"></span> Sem registro de execução</p>';
 $('clean-status').textContent=marked+' marcações no período. Marque a data da realização; os registros ficam neste navegador.';
}
$('clean-week').addEventListener('click',()=>{if(period==='month'&&!weekDate.startsWith(monthDate)){weekDate=monthDate+'-01';$('clean-week-input').value=weekDate}period='week';render()});
$('clean-month').addEventListener('click',()=>{if(period==='week'){monthDate=weekDate.slice(0,7);$('clean-month-input').value=monthDate}period='month';render()});
$('clean-month-input').addEventListener('change',()=>{if($('clean-month-input').value){monthDate=$('clean-month-input').value;render()}});
$('clean-week-input').addEventListener('change',()=>{if($('clean-week-input').value){weekDate=$('clean-week-input').value;render()}});
$('board-content').addEventListener('click',e=>{
 const cell=e.target.closest('[data-clean-item]');if(!cell||active()?.type!=='faxina')return;
 const k=checkKey(active(),cell.dataset.cleanItem,cell.dataset.cleanDate);if(cleanChecks[k])delete cleanChecks[k];else cleanChecks[k]=true;
 const left=$('board-content').querySelector('.clean-table-scroll')?.scrollLeft||0;const ok=put(cleanKey,cleanChecks);render();const scroll=$('board-content').querySelector('.clean-table-scroll');if(scroll)scroll.scrollLeft=left;if(!ok)$('clean-status').textContent='O navegador não conseguiu salvar a marcação. Imprima antes de sair.';
 // Preserve keyboard focus after rebuilding the table.
 const next=[...$('board-content').querySelectorAll('[data-clean-item]')].find(x=>x.dataset.cleanItem===cell.dataset.cleanItem&&x.dataset.cleanDate===cell.dataset.cleanDate);next?.focus({preventScroll:true});
});
window.addEventListener('afterprint',()=>document.body.classList.remove('print-blank'));
$('clean-print-blank').addEventListener('click',()=>{document.body.classList.add('print-blank');window.print()});

function partition(gs){
 const total=items(gs);
 if(total<=13)return [gs];
 const target=Math.ceil(total/2),left=[],right=[];let n=0;
 for(const g of gs){const take=Math.max(0,Math.min(target-n,g.items.length));
  if(take)left.push({...g,items:g.items.slice(0,take)});
  if(take<g.items.length)right.push({...g,items:g.items.slice(take)});
  n+=g.items.length;
 }
 return [left,right].filter(c=>c.length);
}
function render(){
 const b=active();if(!b)return;const gs=groupsFor(b)||[];
 $('tabs').innerHTML=types.map(([id,label])=>'<button type="button" data-type="'+id+'" aria-pressed="'+String(b.type===id)+'">'+label+'</button>').join('');
 $('board-list').innerHTML=boards.filter(x=>x.type===b.type).map(x=>'<a class="board-link" href="#'+esc(x.id)+'" aria-current="'+String(x.id===activeId)+'">'+esc(x.title)+'</a>').join('');
 $('board-title').textContent=b.title;$('sheet-unit').textContent=b.units?unitName():'Matriz e Vila Nova';$('board-scope').textContent=b.units?'Lista específica de '+unitName():'Lista comum às duas unidades';
 $('draft-tools').hidden=!draft;
 const cleaning=b.type==='faxina';document.body.classList.toggle('cleaning-mode',cleaning);$('clean-controls').hidden=!cleaning;$('print-page').textContent=cleaning?'@page { size: A4 landscape; margin: 8mm; }':'@page { size: A4 portrait; margin: 10mm; }';
 if(cleaning){renderCleaning(b,gs);}else{const cols=partition(gs);
 $('board-content').innerHTML='<div class="sheet-columns '+(cols.length===1?'single':'')+'">'+cols.map(col=>'<div>'+col.map(g=>'<section class="sheet-group">'+(g.label?'<h3>'+esc(g.label)+'</h3>':'')+'<ul>'+g.items.map(i=>'<li class="sheet-item"><span>'+esc(i.name)+'</span>'+(amount(i)?'<span class="sheet-amount">'+esc(amount(i))+'</span>':'')+'</li>').join('')+'</ul></section>').join('')+'</div>').join('')+'</div>';
 }
 prefs={board:activeId,unit:$('unit').value};put(prefsKey,prefs);
}
function choose(id){if(!boards.some(b=>b.id===id))return;activeId=id;render()}
$('tabs').addEventListener('click',e=>{const t=e.target.closest('[data-type]');if(!t)return;const b=boards.find(x=>x.type===t.dataset.type);if(b)location.hash=b.id});
window.addEventListener('hashchange',()=>choose(location.hash.slice(1)));
$('unit').addEventListener('change',render);$('print').addEventListener('click',()=>{document.body.classList.remove('print-blank');window.print()});
function workGroups(){return working.units?working.units[$('unit').value]:working.groups}
function renderEditor(){
 $('editor-scope').textContent=working.units?'Alterando '+unitName()+'.':'Alterando a lista compartilhada entre Matriz e Vila Nova.';
 $('unit-customization').innerHTML=working.units?'':'<button class="secondary" id="customize-unit" type="button">Personalizar para cada unidade</button>';
 $('edit-groups').innerHTML=workGroups().map((g,gi)=>'<section class="edit-group" data-group="'+gi+'"><div class="edit-group-head"><label>Grupo<input data-field="group" data-gi="'+gi+'" value="'+esc(g.label)+'" maxlength="90"></label><button class="secondary" data-act="remove-group" data-gi="'+gi+'" type="button">Remover grupo</button></div>'+g.items.map((i,ii)=>'<div class="edit-row"><label>Item<input data-field="name" data-gi="'+gi+'" data-ii="'+ii+'" value="'+esc(i.name)+'" maxlength="100" required></label><label>Quantidade (opcional)<input data-field="amount" data-gi="'+gi+'" data-ii="'+ii+'" value="'+esc(amount(i))+'" maxlength="32" placeholder="Ex.: 30 g"></label><button class="secondary remove-item" data-act="remove-item" data-gi="'+gi+'" data-ii="'+ii+'" type="button">Remover</button></div>').join('')+'<button class="secondary add-item" data-act="add-item" data-gi="'+gi+'" type="button">+ Adicionar item</button></section>').join('');
}
$('edit').addEventListener('click',()=>{working=clone(active());$('edit-title').value=working.title;$('edit-error').textContent='';renderEditor();$('edit-dialog').showModal()});
$('edit-title').addEventListener('input',()=>{if(working)working.title=$('edit-title').value});
$('edit-groups').addEventListener('input',e=>{const el=e.target,f=el.dataset.field;if(!f)return;const g=workGroups()[Number(el.dataset.gi)];if(f==='group'){g.label=el.value;return}const item=g.items[Number(el.dataset.ii)];if(f==='name')item.name=el.value;else if(f==='amount'){if(Object.hasOwn(item,'portion'))item.portion=el.value;else item.quantity=el.value}});
$('edit-groups').addEventListener('click',e=>{const button=e.target.closest('[data-act]');if(!button)return;const gs=workGroups(),gi=Number(button.dataset.gi),ii=Number(button.dataset.ii);if(button.dataset.act==='add-item')gs[gi].items.push({name:'',quantity:'',checkId:globalThis.crypto?.randomUUID?.()||'item-'+Date.now()+'-'+Math.random().toString(36).slice(2)});if(button.dataset.act==='remove-item')gs[gi].items.splice(ii,1);if(button.dataset.act==='remove-group')gs.splice(gi,1);renderEditor()});
$('add-group').addEventListener('click',()=>{workGroups().push({label:'',items:[{name:'',quantity:'',checkId:globalThis.crypto?.randomUUID?.()||'item-'+Date.now()+'-'+Math.random().toString(36).slice(2)}]});renderEditor()});
$('unit-customization').addEventListener('click',e=>{if(e.target.id!=='customize-unit'||working.units)return;working.units={matriz:clone(working.groups),vila:clone(working.groups)};delete working.groups;renderEditor()});
function cancelEdit(){working=null;$('edit-dialog').close()}
$('cancel-edit').addEventListener('click',cancelEdit);$('cancel-edit-bottom').addEventListener('click',cancelEdit);
$('edit-form').addEventListener('submit',e=>{e.preventDefault();const gs=workGroups();
 working.title=$('edit-title').value.trim();if(!working.title||!gs.length||!items(gs)||gs.some(g=>!g.items.length||g.items.some(i=>!i.name.trim()))){$('edit-error').textContent='Preencha o título e o nome de cada item. Cada grupo deve ter pelo menos um item.';return}
 for(const g of gs){g.label=g.label.trim();for(const i of g.items){i.name=i.name.trim();if(i.quantity!==undefined)i.quantity=i.quantity.trim();if(i.portion!==undefined)i.portion=i.portion.trim()}}
 if(!draft)draftBase=JSON.stringify(published);
 boards=boards.map(b=>b.id===activeId?working:b);draft=true;const ok=put(draftKey,{base:draftBase,boards});
 cancelEdit();render();notice(ok?'Rascunho salvo neste navegador. Você já pode imprimir ou publicar para toda a equipe.':'Rascunho disponível nesta página, mas o navegador não conseguiu salvá-lo. Publique ou imprima antes de fechar.');
});
$('discard').addEventListener('click',()=>{if(!confirm('Descartar todas as alterações não publicadas das pranchetas?'))return;boards=clone(published);draft=false;draftBase='';remove(draftKey);render();notice('Rascunho descartado.')});
$('publish').addEventListener('click',()=>{if(!draft)return;$('github-token').value='';$('publish-status').textContent='';$('publish-dialog').showModal()});
$('cancel-publish').addEventListener('click',()=>{$('github-token').value='';$('publish-dialog').close()});
$('publish-dialog').addEventListener('close',()=>{$('github-token').value=''});
const url='https://api.github.com/repos/deliciasdavovo/escoladeliciasdavovo/contents/pranchetas-dados.js';
function decode(s){const raw=atob(s.replace(/\s/g,''));return new TextDecoder().decode(Uint8Array.from(raw,c=>c.charCodeAt(0)))}
function encode(s){const bytes=new TextEncoder().encode(s);let raw='';for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(raw)}
function parseSource(s){const first=s.indexOf('window.PranchetasDaCasa =');if(first<0)throw Error('Formato inesperado do arquivo de pranchetas.');return JSON.parse(s.slice(first+'window.PranchetasDaCasa ='.length).trim().replace(/;\s*$/,''))}
$('publish-form').addEventListener('submit',async e=>{
 e.preventDefault();const token=$('github-token').value.trim();if(!token||!draft)return;const btn=$('confirm-publish');btn.disabled=true;$('cancel-publish').disabled=true;$('publish-status').textContent='Verificando a versão no GitHub…';
 try{
  const headers={Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json'};
  const res=await fetch(url+'?ref=main',{headers,cache:'no-store'});if(!res.ok)throw Error('Não foi possível ler o arquivo (HTTP '+res.status+'). Confira a permissão do token.');
  const remote=await res.json();if(JSON.stringify(parseSource(decode(remote.content)))!==draftBase)throw Error('Uma versão mais recente foi publicada. Seu rascunho está preservado; recarregue o site e revise antes de publicar.');
  const source="'use strict';\nwindow.PranchetasDaCasa = "+JSON.stringify(boards,null,2)+";\n";
  const write=await fetch(url,{method:'PUT',headers,body:JSON.stringify({message:'Atualiza pranchetas operacionais pelo painel',content:encode(source),sha:remote.sha,branch:'main'})});
  if(!write.ok)throw Error('A publicação não foi concluída (HTTP '+write.status+'). Seu rascunho foi preservado.');
  published=clone(boards);draft=false;draftBase='';remove(draftKey);$('publish-dialog').close();render();notice('Publicado na main. A atualização do GitHub Pages pode levar alguns minutos.');
 }catch(error){$('publish-status').textContent=String(error.message||error)}finally{$('github-token').value='';btn.disabled=false;$('cancel-publish').disabled=false}
});
let drive=get(driveKey,null);if(drive===null)drive=get('escola-pranchetas-v1',{})?.drive||'';
function validDrive(raw){try{const u=new URL(raw);return u.protocol==='https:'&&['drive.google.com','docs.google.com'].includes(u.hostname)&&!u.username&&!u.password?u.href:''}catch(e){return ''}}
function renderDrive(){const link=validDrive(drive);$('drive-url').value=link;$('drive-open').hidden=!link;if(link)$('drive-open').href=link;else $('drive-open').removeAttribute('href');$('remove-drive').disabled=!link;$('drive-status').textContent=link?'Link vinculado neste navegador. O acesso depende das permissões do Drive.':''}
$('drive-form').addEventListener('submit',e=>{e.preventDefault();const link=validDrive($('drive-url').value.trim());if(!link){$('drive-status').textContent='Informe um link HTTPS de drive.google.com ou docs.google.com.';return}drive=link;put(driveKey,link);renderDrive()});
$('remove-drive').addEventListener('click',()=>{drive='';put(driveKey,'');renderDrive()});
render();renderDrive();if(draft)notice(draftBase===JSON.stringify(published)?'Você está visualizando um rascunho local ainda não publicado.':'Há um rascunho local baseado em uma versão antiga. Revise antes de publicar.');
})();