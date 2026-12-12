(function(){
  'use strict';
  const base='larobok-irk', modules=[];
  const bookIcon=`<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M12 6Q7 3 2 4v15q5-1 10 2 5-3 10-2V4q-5-1-10 2v15"/><path d="M5 8l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1"/></svg>`;
  const menu=document.createElement('nav');
  menu.id='irk-menu';
  menu.setAttribute('aria-label','Sidomeny');
  menu.innerHTML=`<button type="button" aria-haspopup="dialog" aria-controls="irk-book">${bookIcon}Lärobok om IRK</button>
    <a href="#rattsfragor" aria-controls="doc-tema"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v17m-5 1h10M3 7l9-2 9 2M5 7l-4 8h8L5 7Zm14 0-4 8h8l-4-8Z"/><path d="M1 15q4 5 8 0m6 0q4 5 8 0"/></svg>Rättsfrågor</a>`;
  const trigger=menu.firstElementChild;
  const book=document.createElement('dialog');
  book.id='irk-book';
  book.setAttribute('aria-labelledby','ib-title');
  book.innerHTML=`<header><div id="ib-title">${bookIcon}Lärobok om IRK</div>
    <button type="button" id="ib-close">Stäng <span aria-hidden="true">×</span></button></header>
    <div class="ib-layout">
      <nav aria-label="Lärobokens innehåll"></nav>
      <section id="ib-sheet" aria-labelledby="ib-heading">
        <label class="ib-jump">Innehåll <select aria-label="Gå till avsnitt"></select></label>
        <div id="ib-page"></div>
      </section>
    </div>`;
  const q=selector=>book.querySelector(selector);
  const sheet=q('#ib-sheet'), page=q('#ib-page'), jump=q('select');
  let origin=null;
  let active, index=0, last='';
  function route(m,i){return `${base}-${m.key}-${m.steps[i].key}`}
  function navigate(m,i){
    if(!m?.steps[i])return;
    history.replaceState(history.state,'','#'+route(m,i));
    show(m,i);
  }
  function show(m,i){
    const step=m.steps[i];
    active=m;
    index=i;
    last=route(m,i);
    q('nav').innerHTML=modules.map(mod=>`<div class="ib-kicker">Delmodul ${mod.number}</div>
      <h3>${mod.title}</h3>
      ${mod.steps.map((item,k)=>`<button data-ib-to="${route(mod,k)}" ${m===mod&&k===i?'aria-current="step"':''}><span>${k+1}</span>${item.label}</button>`).join('')}`).join('');
    jump.innerHTML=modules.map(mod=>`<optgroup label="${mod.number}. ${mod.title}">${mod.steps.map((item,k)=>`<option value="${route(mod,k)}">${k+1}. ${item.label}</option>`).join('')}</optgroup>`).join('');
    jump.value=last;
    const prev=m.steps[i-1],next=m.steps[i+1];
    page.innerHTML=`<div class="ib-kicker">Delmodul ${m.number} <span>·</span> Steg ${i+1} av ${m.steps.length}</div>
      <h2 tabindex="-1" id="ib-heading">${step.title}</h2>
      <div id="ib-lesson"></div>
      ${window.irkGuides?.fromBook(m.key,step.key)||''}
      ${m.sources(step)}
      <footer>
        ${prev?`<button data-ib-prev>← <span>${prev.label}</span></button>`:'<small>Fiktivt exempel</small>'}
        <button class="ib-primary" data-ib-next>${next?`${next.label} →`:origin?'Tillbaka till rättsfrågan':'Till startsidan'}</button>
      </footer>`;
    step.render(q('#ib-lesson'));
    sheet.scrollTop=0;
    q('#ib-heading').focus({preventScroll:true});
  }
  function find(id){
    for(const m of modules){
      const i=m.steps.findIndex((_,k)=>route(m,k)===id);
      if(i>=0)return [m,i];
    }
    return [modules[0],0];
  }
  function open(id){
    if(!modules.length)return false;
    const [m,i]=find(id);
    if(!book.open){
      origin=document.body.classList.contains('theme-mode')?window.irkGuides.current():null;
      book.showModal();
    }
    q('#ib-close').firstChild.textContent=origin?'Tillbaka till rättsfrågan ':'Stäng ';
    show(m,i);
    return true;
  }
  function close(){
    history.replaceState(history.state,'',origin?.hash||'#start');
    book.close();
    (origin?.link||trigger).focus({preventScroll:true});
  }
  trigger.onclick=()=>{location.hash=last||base};
  q('#ib-close').onclick=close;
  book.addEventListener('cancel',e=>{e.preventDefault();close()});
  book.addEventListener('keydown',e=>e.stopPropagation());
  window.addEventListener('hashchange',()=>{
    if(book.open&&!location.hash.startsWith('#'+base))book.close();
  });
  jump.onchange=()=>navigate(...find(jump.value));
  book.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.dataset.ibTo)navigate(...find(b.dataset.ibTo));
    if(b.hasAttribute('data-ib-prev'))navigate(active,index-1);
    if(b.hasAttribute('data-ib-next')){
      if(active.steps[index+1])navigate(active,index+1);
      else close();
    }
  });
  window.irkBook={
    open,
    sections(){return modules.flatMap(m=>m.steps.map((s,i)=>({
      label:s.label,route:route(m,i),ids:m.targets?.(s)||[]
    })))},
    add(m){
      if(!modules.length){
        document.getElementById('content').prepend(menu);
        document.body.append(book);
      }
      modules.push(m);
    }
  };
})();
