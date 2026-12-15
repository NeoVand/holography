// The two ordinary links in each page also work before scripts load.
(() => {
  'use strict';
  const bar = document.querySelector('.coursebar');
  const [home, experiments] = bar.querySelectorAll('a');
  const page = bar.dataset.page;
  const root = home.getAttribute('href');
  const node = (tag, label, cls) => {
    const el = document.createElement(tag);
    if (label) el.textContent = label;
    if (cls) el.className = cls;
    return el;
  };
  const link = (label, path) => {
    const el = node('a',label);
    el.href = root + path;
    return el;
  };
  const brand = link('','');
  brand.className = 'book-brand';
  brand.setAttribute('aria-label','Holography home');
  const mark = node('img');
  mark.src = root+'assets/mark.svg';
  mark.alt = '';
  mark.width = mark.height = 30;
  brand.append(mark,node('span','Holography'));

  const nav = node('nav',null,'book-nav');
  nav.setAttribute('aria-label','Course');
  const entries = {home,book:link('Book',page==='book'?'book.html#index':'book.html'),lessons:link('Lessons','#path'),experiments,practice:link('Practice','practice.html'),films:link('Films','#chapters')};
  for (const [key,a] of Object.entries(entries)) {
    a.dataset.section = key;
    nav.append(a);
  }
  const trigger = node('button','Contents','book-open');
  trigger.type = 'button';
  trigger.setAttribute('aria-haspopup','dialog');
  trigger.setAttribute('aria-label','Contents and search');
  const icon = node('span');
  icon.setAttribute('aria-hidden','true');
  trigger.prepend(icon);
  nav.append(trigger);
  const inner = node('div',null,'book-bar');
  inner.append(brand,nav);
  bar.replaceChildren(inner);
  // Guided lesson hashes route between steps. Skip past navigation without
  // changing the URL or invoking a page's hash router.
  const existingSkip = document.querySelector('.skip');
  if (existingSkip) {
    if (bar.nextElementSibling === existingSkip) bar.before(existingSkip);
  } else {
    const skip = node('button','Skip to content','book-skip');
    skip.type = 'button';
    skip.onclick = () => {
      const main = document.querySelector('main');
      main.tabIndex = -1;
      main.focus({preventScroll:true});
      main.scrollIntoView();
    };
    bar.prepend(skip);
  }
  bar.addEventListener('keydown',e=>e.stopPropagation());
  let current;
  function highlight(key) {
    if (current===key) return;
    entries[current]?.removeAttribute('aria-current');
    entries[key]?.setAttribute('aria-current',page==='home'?'location':'page');
    current=key;
  }
  if (page==='home') {
    home.href=brand.href='#top';
    experiments.href='#experiments';
    const sections = [...document.querySelectorAll('main > [data-section]')];
    const track = () => {
      const active = sections.filter(el=>el.getBoundingClientRect().top<=100).pop();
      highlight(active?.dataset.section || 'home');
    };
    window.addEventListener('scroll',track,{passive:true});
    window.addEventListener('resize',track);
    track();
  } else highlight(page);

  // Keep navigation independent of the large simulation and film modules.
  // Load the topic and chapter indexes only when a reader opens Contents.
  const guide = [
    ['First lesson','#start','first principles two readings ratio power scaling dimension'],
    ['Playable book','book.html#index','chapters printable questions review'],
    ['Learning path','#path','topics'],
    ['Guided lessons','#guided','puzzles'],
    ['Experiments','#experiments','labs'],
    ['Practice','practice.html','exercises'],
    ['Worked film lessons','#worked','two sensors steps guided questions'],
    ['Films and chapters','#chapters','videos'],
    ['Learning atlas','atlas.html','topics']
  ];
  const labs = [
    ['The orbit lab','orbits/','gravity energy signals masses orbiting binary'],
    ['Gravitational collapse','labs/?lab=collapse','black hole horizon BTZ light shell'],
    ['Entanglement geometry','labs/?lab=entanglement','Ryu Takayanagi RT wedge entropy'],
    ['Bulk reconstruction','labs/?lab=reconstruction','boundary waves HKLL solver'],
    ['Quantum error correction','labs/?lab=code','QEC qutrit decoder'],
    ['Black hole information','labs/?lab=information','Page curve islands evaporation entropy radiation'],
    ['Thermal interval','atlas.html#thermal-interval','BTZ geodesic'],
    ['Strings between branes','branes.html','D3 string endpoints matrices'],
    ['Counting black hole states','cardy.html','Cardy entropy']
  ];
  const puzzles = [
    ['Bell pairs and chance','guided.html#bell/1','coins correlations'],
    ['Black hole partners','guided.html#partners/1','AMPS monogamy'],
    ['Two masses','guided.html#masses/1','gravity entanglement'],
    ['Quantum clocks','guided.html#clock/1','stationary state time'],
    ['Causal diamonds','guided.html#diamond/1','events spacetime']
  ];
  const resources = [
    ['Textbook (PDF)','Holography-and-AdS-CFT.pdf','book'],
    ['Methods','methods.html','assumptions exact numerical toy model semiclassical'],
    ['Two sensors','orbits/#detectors','measurement'],
    ['Teaching paper (draft)','orbits/paper.pdf','research'],
    ['Downloads','#downloads','offline mp4 subtitles srt']
  ];
  const groups = [['Course',guide],['Experiments',labs],['Guided lessons',puzzles],['Resources',resources]];
  const normalize = s=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
    .replace(/[δ∆]/g,' delta ').replace(/μ/g,' mu ').replace(/[^a-z0-9]+/g,' ').trim();
  function makeContents() {
    const panel = node('dialog',null,'book-contents');
    panel.setAttribute('aria-label','Course contents');
    const head = node('div',null,'book-tools');
    const field = node('input');
    field.type='search';
    // A software keyboard would cover most of the menu on phones.
    field.autofocus=!matchMedia('(pointer: coarse)').matches;
    field.autocomplete='off';
    field.placeholder='Search the course';
    field.setAttribute('aria-label','Search the course');
    const close = node('button','×');
    close.type='button';
    close.autofocus=!field.autofocus;
    close.setAttribute('aria-label','Close contents');
    close.onclick=()=>panel.close();
    head.append(field,close);
    const count = node('p');
    count.setAttribute('role','status');
    const results = node('div',null,'book-results');
    panel.append(head,count,results);
    bar.append(panel);
    const index = [...groups];
    let loading = true, partial = false;
    function render() {
      const words=normalize(field.value).split(' ').filter(Boolean);
      let total = 0;
      results.replaceChildren();
      for (const [group,items] of (words.length ? index : groups)) {
        const block = node('section');
        block.append(node('h2',group));
        for (const [name,path,keywords=''] of items) {
          const text=normalize([group,name,keywords].join(' '));
          if (!words.every(w=>text.includes(w))) continue;
          block.append(link(name,path));
          total++;
        }
        if (block.childElementCount>1) results.append(block);
      }
      results.scrollTop=0;
      count.textContent=!words.length ? '' : loading ? 'Searching…' :
        (total ? total+' result'+(total===1?'':'s') : 'No matches. Try “gravity” or “waves”.')+
        (partial?' Some entries could not load.':'');
    }
    field.oninput=render;
    field.addEventListener('keydown',e=>{
      if(e.key==='Enter') {
        e.preventDefault();
        if (normalize(field.value) && !loading) results.querySelector('a')?.click();
      }
    });
    panel.addEventListener('click',e=>{
      if (e.target.closest('a') || e.target===panel) panel.close();
    });
    panel.addEventListener('close',()=>{field.value='';render()});
    render();
    Promise.allSettled([
      import('./film-checks.js').then(({filmChecks,guidedFilm})=>{
        index.push(['Worked film lessons',filmChecks.map(item=>[
          'Part '+item.part+' · '+item.title,guidedFilm(item),
          [item.lab || 'scalar correlation dictionary AdS4',item.action,...item.steps.map(pair=>pair[0])].join(' ')
        ])]);
      }),
      import('./book/trials.js').then(({trials})=>{
        const entries=Object.values(trials).map(({title,href,keywords})=>{
          const lab=labs.find(([,base])=>href.startsWith(base));
          return [title,href,lab[0]+' '+keywords];
        });
        index.push(['Try an experiment',entries]);
      }),
      import('./book/catalog.js').then(({chapters})=>{
        for (const chapter of chapters) {
          index.push(['Book · '+chapter.title,chapter.pages.map((item,i)=>[
            item.title,'book.html#'+chapter.id+'/'+(i+1),item.status+' '+item.quiz.ask+' '+item.text.replace(/<[^>]+>/g,' ')
          ])]);
        }
      }),
      import('./atlas-data.js').then(({experiments,routes})=>{
        index.push(['Practice',Object.values(experiments).filter(([,path])=>path.startsWith('practice.html#'))]);
        index.push(['Atlas',routes.map(r=>[r.title,'atlas.html#'+r.id,r.question+' '+r.description])]);
      }),
      (window.CATALOG ? Promise.resolve() : import('./assets/catalog.js')).then(()=>{
        for (const {part,title,chapters} of window.CATALOG) {
          index.push(['Film '+part+' · '+title,chapters.map(ch=>[
            (ch.id || 'Intro')+' · '+ch.title,'watch.html?part='+part+'&chapter='+ch.id,ch.question
          ])]);
        }
      })
    ]).then(status=>{
      partial=status.some(s=>s.status==='rejected');
      loading=false;
      if(field.value) render();
    });
    return panel;
  }
  let dialog;
  trigger.onclick=()=>{
    dialog ||= makeContents();
    dialog.showModal();
  };
})();
