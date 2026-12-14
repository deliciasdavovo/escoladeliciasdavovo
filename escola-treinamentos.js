'use strict';
window.EscolaTreinamentos = (() => {
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const uid = () => globalThis.crypto?.randomUUID?.() || 'id-' + Date.now() + '-' + Math.random().toString(36).slice(2);
  function plain(value) {
    const el=document.createElement('template');
    el.innerHTML=String(value||'').replace(/<br\s*\/?\s*>/gi,'\n').replace(/<\/(p|li|div|h[1-6])>/gi,'\n$&');
    return (el.content.textContent||'').trim();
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
    return {...data,slides:Array.isArray(data.slides)?data.slides:defaultSlides(record,data),
      simulations:Array.isArray(data.simulations)?data.simulations:defaultSimulations(record,data,encounters),
      video:data.video||'',pdf:data.pdf|| (record.key==='welcome-0'?'materiais/boas-vindas-entender.pdf':record.key==='receive-0'?'materiais/arte-de-receber.pdf':'')};
  }
  function safeUrl(value,preview=false) {
    if(!value)return ''; try { const url=new URL(value,location.href); return ['https:','http:'].includes(url.protocol)||(preview&&url.protocol==='blob:')?url.href:''; } catch{return '';}
  }
  return {esc,uid,plain,registry,entries,groups,dataFor,safeUrl};
})();