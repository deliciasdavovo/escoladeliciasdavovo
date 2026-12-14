'use strict';
window.EscolaTreinamentos = (() => {
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const uid = () => globalThis.crypto?.randomUUID?.() || 'id-' + Date.now() + '-' + Math.random().toString(36).slice(2);
  function plain(value) {
    const el=document.createElement('template');
    el.innerHTML=String(value||'').replace(/<br\s*\/?\s*>/gi,'\n').replace(/<\/(p|li|div|h[1-6])>/gi,'\n$&');
    return (el.content.textContent||'').trim();
  }
  // Keep training documents portable, and never execute markup pasted into the editor.
  function sanitizeDocument(value) {
    const source=document.createElement('template');
    source.innerHTML=String(value||'');
    const output=document.createElement('div');
    const allowed=new Set(['P','DIV','H1','H2','H3','H4','B','STRONG','I','EM','U','S','UL','OL','LI','BLOCKQUOTE','BR','HR','A','TABLE','THEAD','TBODY','TR','TH','TD','PRE','CODE']);
    const blocked=new Set(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','LINK','META','SVG','MATH','FORM','INPUT','BUTTON','TEXTAREA','SELECT','NOSCRIPT']);
    function copy(node,target) {
      if(node.nodeType===3){target.appendChild(document.createTextNode(node.textContent));return;}
      if(node.nodeType!==1)return;
      const tag=node.tagName.toUpperCase();
      if(blocked.has(tag))return;
      if(!allowed.has(tag)){
        for(const child of node.childNodes)copy(child,target);
        return;
      }
      const clean=document.createElement(tag.toLowerCase());
      if(tag==='A'){
        const href=node.getAttribute('href')||'';
        try{const u=new URL(href,location.href);if(href&&['https:','http:'].includes(u.protocol)){clean.setAttribute('href',u.href);clean.setAttribute('target','_blank');clean.setAttribute('rel','noopener noreferrer');}}catch{}
      }
      for(const child of node.childNodes)copy(child,clean);
      target.appendChild(clean);
    }
    for(const child of source.content.childNodes)copy(child,output);
    return output.innerHTML;
  }
  function documentFromTraining(record,data) {
    const out=[];
    const para=value=>String(value||'').trim()?'<p>'+esc(plain(value)).replace(/\n/g,'<br>')+'</p>':'';
    const section=(title,body)=>{if(body)out.push('<h2>'+esc(title)+'</h2>'+body);};
    const list=(items,ordered=false)=>Array.isArray(items)&&items.length?'<'+(ordered?'ol':'ul')+'>'+items.filter(Boolean).map(item=>'<li>'+esc(plain(item))+'</li>').join('')+'</'+(ordered?'ol':'ul')+'>':'';
    if(data.principle) {
      section('Ideia central',para(data.principle));
      section('Situação do dia a dia',para(data.text));
      section('Como agir',para(data.right)+list(data.steps,true));
      section('O que evitar',para(data.wrong));
      section('Por que isso importa',para(data.why));
    } else {
      const intro=para(data.text);
      if(intro)out.push(intro);
      section('Ações na prática',list(data.items,true));
    }
    if(record.planned) section('Referência para desenvolver',para(record.planning));
    section('Aplicação no trabalho',para(data.task));
    section('O que observar durante a prática',list(data.criteria));
    return out.join('')||'<p></p>';
  }
  function registry(lessons,trails) {
    const list=lessons.slice();
    trails.forEach(trail=>trail.micros.forEach(micro=>{
      if(!micro.lessons.some(key=>lessons.some(lesson=>lesson.key===key))) {
        list.push({key:'micro-'+micro.id,group:trail.title,title:micro.title,text:'',task:micro.observe||'',planning:micro.development||'',planned:true});
      }
    }));
    return list;
  }
  function entries(trail,lessons) {
    const keys=new Set();
    trail.micros.forEach(micro=>{
      const valid=micro.lessons.filter(k=>lessons.some(l=>l.key===k));
      (valid.length?valid:['micro-'+micro.id]).forEach(k=>keys.add(k));
    });
    return Array.from(keys).map(k=>lessons.find(l=>l.key===k)).filter(Boolean);
  }
  function groups(lessons,trails) {
    const result=trails.map(t=>({...t,lessons:entries(t,lessons)}));
    const included=new Set(result.flatMap(t=>t.lessons.map(l=>l.key)));
    const other=lessons.filter(l=>!included.has(l.key));
    if(other.length) result.push({id:'outros',title:'A classificar',goal:'Aulas existentes ainda sem trilha definida no mapa.',lessons:other});
    return result;
  }
  function defaultSlides(record,data) {
    const key=record.key, known=key==='welcome-0'||key==='receive-0';
    if(known){
      const dir=key==='welcome-0'?'boas-vindas-paginas':'arte-de-receber';
      return Array.from({length:8},(_,i)=>({id:key+'-p'+(i+1),title:'',body:'',image:'materiais/'+dir+'/pagina-'+String(i+1).padStart(2,'0')+'.webp'}));
    }
    const slides=[{id:key+'-s1',title:record.title,body:plain(data.principle||data.text)}];
    if(data.principle&&data.text)slides.push({id:key+'-s2',title:'Situação do dia a dia',body:plain(data.text)});
    if(data.right||data.steps?.length)slides.push({id:key+'-s3',title:'Como agir',body:[plain(data.right),...(data.steps||[]).map((step,i)=>(i+1)+'. '+step)].filter(Boolean).join('\n')});
    if(data.wrong||data.why)slides.push({id:key+'-s4',title:'O que evitar e por quê',body:[plain(data.wrong),plain(data.why)].filter(Boolean).join('\n\n')});
    if(data.items?.length)slides.push({id:key+'-actions',title:'Ações na prática',body:data.items.map((item,i)=>(i+1)+'. '+item).join('\n')});
    return slides;
  }
  function defaultSimulations(record,data,encounters=[]) {
    const matching=encounters.filter(e=>e.lesson===record.key);
    if(matching.length) return matching.map(e=>({id:e.id,title:e.title,situation:e.situation,decision:e.question,action:e.apply,observation:e.observe}));
    const practice=plain(data.task)||(data.items||[]).join('\n');
    if(!practice) return [];
    return [{id:record.key+'-practice',title:'Aplicação no trabalho',situation:data.principle?plain(data.text):'',decision:data.principle?plain(data.quiz?.[0]):'',action:practice,observation:(data.criteria||[]).join('\n')}];
  }
  function dataFor(record,edit={},draft={},encounters=[]) {
    const data={...record,...edit,...draft};
    return {...data,documentHtml:typeof data.documentHtml==='string'?sanitizeDocument(data.documentHtml):documentFromTraining(record,data),slides:Array.isArray(data.slides)?data.slides:defaultSlides(record,data),
      simulations:Array.isArray(data.simulations)?data.simulations:defaultSimulations(record,data,encounters),
      video:data.video||'',pdf:data.pdf|| (record.key==='welcome-0'?'materiais/boas-vindas-entender.pdf':record.key==='receive-0'?'materiais/arte-de-receber.pdf':'')};
  }
  function safeUrl(value,preview=false) {
    if(!value)return ''; try { const url=new URL(value,location.href); return ['https:','http:'].includes(url.protocol)||(preview&&url.protocol==='blob:')?url.href:''; } catch{return '';}
  }
  return {esc,uid,plain,registry,entries,groups,dataFor,safeUrl,sanitizeDocument,documentFromTraining};
})();