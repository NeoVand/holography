// Test the exact staged site, including real decoded video frames. This
// browser runs only against a temporary loopback HTTP server.
import {strict as assert} from 'node:assert';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';

const labsOnly=process.argv.includes('--labs-only');
const root=fileURLToPath(new URL('../../', import.meta.url));
const preview=spawn('python3',['-u','-c',
  'import sys;sys.path.insert(0,"tools");from preview import serve;serve(sys.argv[1],0)',
  labsOnly?'site':'_site'],{cwd:root,stdio:['ignore','pipe','ignore']});
let browser;
try{
  const started=await Promise.race([
    once(preview.stdout,'data').then(([chunk])=>String(chunk)),
    once(preview,'exit').then(()=>{throw Error('Preview failed to start')})
  ]);
  const base=started.match(/http:\/\/127\.0\.0\.1:\d+\/holography\//)?.[0];
  assert.ok(base,started);
  browser=await chromium.launch(process.env.CHROME_PATH ?
    {executablePath:process.env.CHROME_PATH} : {channel:'chrome'});
  const page=await browser.newPage({viewport:{width:1380,height:960},reducedMotion:'reduce'});
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{
    configurable:true,value:{writeText:async value=>window.__practiceShare=value}
  }));
  page.setDefaultTimeout(15000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
  const get=sel=>page.locator(sel);
  const go=async path=>{
    await page.goto(new URL(path,base).href,{waitUntil:'load'});
    await page.evaluate(()=>document.fonts.ready);
  };
  const change=async(sel,v)=>get(sel).evaluate((e,x)=>{
    e.value=x;e.dispatchEvent(new Event('input',{bubbles:true}));
  },v);
  const textDownload=async sel=>{
    const pending=page.waitForEvent('download');
    await get(sel).click();
    const download=await pending,stream=await download.createReadStream(),chunks=[];
    for await(const chunk of stream)chunks.push(chunk);
    return {name:download.suggestedFilename(),text:Buffer.concat(chunks).toString('utf8')};
  };
  const layout=async width=>{
    await page.setViewportSize({width,height:940});
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
    const metrics=await page.evaluate(()=>{
      const ids=Array.from(document.querySelectorAll('[id]'),e=>e.id);
      return {overflow:document.documentElement.scrollWidth-window.innerWidth,
        duplicate:ids.filter((x,i)=>ids.indexOf(x)!==i)};
    });
    assert.deepEqual(metrics,{overflow:0,duplicate:[]},page.url()+' at '+width+'px '+JSON.stringify(metrics));
    assert.deepEqual(errors,[]);
  };
  const frame=async(sel,minTime,height)=>{
    await page.waitForFunction(({sel,minTime})=>{
      const v=document.querySelector(sel);
      return v.error||(!v.seeking && v.currentTime>minTime && v.readyState>=2);
    },{sel,minTime},{timeout:30000});
    const info=await get(sel).evaluate(v=>{
      v.pause();
      return {height:v.videoHeight,time:v.currentTime,error:v.error?.message??null};
    });
    assert.equal(info.error,null);
    if(height)assert.equal(info.height,height);
    else assert.ok(info.height>0);
    console.log('Decoded '+info.height+'p at '+info.time.toFixed(1)+'s', page.url());
  };

  // Walk the playable book in reading order, with real keyboard input.
  await go('book.html#index');
  await get('#resume').waitFor();
  await layout(320);
  const bookPages=await get('#chapter-list li a').evaluateAll(links=>links.map(a=>a.hash));
  assert.equal(bookPages.length,24);
  const printInfo=await page.evaluate(()=>{
    window.dispatchEvent(new Event('beforeprint'));
    const sheets=document.querySelectorAll('#paperbook section');
    const info=[sheets.length,document.querySelectorAll('#paperbook aside').length,
      document.querySelectorAll('#paperbook canvas').length];
    window.dispatchEvent(new Event('afterprint'));
    return info;
  });
  assert.deepEqual(printInfo,[28,24,25]);
  assert.equal(await get('#paperbook').count(),0);
  await get('#resume').click();
  for (const hash of bookPages) {
    await page.waitForURL(base+'book.html'+hash);
    await get('#model canvas').waitFor();
    await layout(320);
    assert.equal(await get('#pages [aria-current]').getAttribute('href'),hash);
    assert.ok(await get('#model canvas').evaluate(el=>{
      const pixels=el.getContext('2d').getImageData(0,0,el.width,el.height).data;
      return pixels.some((v,i)=>i%4===3 && v>0);
    }),hash+' has an empty model');
    if(hash==='#math/1'){
      const camera=get('#model canvas');
      const before=await camera.evaluate(el=>el.toDataURL());
      await camera.press('ArrowRight');
      await layout(320);
      assert.notEqual(await camera.evaluate(el=>el.toDataURL()),before);
      await camera.press('Home');
    }
    await get('#dial').press('Home');
    const initial=await get('#value').innerText();
    await get('#dial').press('End');
    assert.notEqual(await get('#value').innerText(),initial);
    assert.ok((await get('#reading').innerText()).length>10);
    await get('#derive summary').click();
    await get('#proof').waitFor();
    await layout(320);
    await get('#answers button').first().click();
    await get('#response strong').waitFor();
    await layout(1366);
    await get('#next').click();
  }
  await get('#retry').waitFor();
  assert.match(await get('#report').innerText(),/of 24 correct.*to revisit/);
  assert.equal(await get('#chapter-list [data-result=""]').count(),0);
  await get('#retry').click();
  await page.waitForURL(base+'book.html#math/1');
  await get('#answers button').nth(1).click();
  await get('#response[data-result="right"]').waitFor();
  await get('#sweep').click();
  await get('#sweep[aria-label="Pause sweep"]').click();
  await change('#dial',3.25);
  await get('#copy').click();
  const shared=await page.evaluate(()=>window.__practiceShare);
  assert.equal(shared,base+'book.html#math/1?x=3.25');
  await change('#dial',2);
  await go(shared);
  await page.waitForFunction(()=>document.querySelector('#dial')?.value==='3.25');
  await get('.book-nav [data-section="home"]').click();
  await get('#book-entry').waitFor();
  assert.match(await get('#book-entry').innerText(),/Resume/);
  await get('#book-entry').click();
  await get('#response[data-result="right"]').waitFor();
  assert.equal(await get('#dial').inputValue(),'3.25');
  await get('.index-link').click();
  await get('#forget summary').click();
  await get('#erase').click();
  assert.equal(await get('#report').innerText(),'6 chapters · 24 questions');
  await get('.book-open').click();
  await get('.book-contents input').fill('missing light');
  await get('.book-results a[href$="book.html#math/1"]').click();
  await get('#dial').waitFor();
  assert.equal(await get('#dial').inputValue(),'2');
  assert.equal(await get('#response').textContent(),'');
  if (!labsOnly) {
    await go('watch.html?part=2&chapter=6');
    await get('#playable[href="book.html#dictionary/3"]').click();
    await get('#lab[href^="labs/?lab=reconstruction&wave=ground"]').waitFor();
    await layout(320);
  }

  // Resolve two modes while keeping the book's different spacetime dimension explicit.
  await go('book.html#dictionary/3');
  await get('#dial').waitFor();
  await change('#dial',3.25);
  await get('#lab').click();
  await get('#rec-pair').waitFor();
  await layout(320);
  assert.match(await get('#question').innerText(),/Δ\(Δ − 2\) = 0/);
  assert.ok(await get('#bookCompare').isHidden());
  assert.deepEqual(await get('#rec-pair [data-next]').allTextContents(),['?','?']);
  // At phone width the original and fit are stacked. With just one frame
  // the top surface changes but the entire lower plot must stay identical.
  const surfaces=()=>get('.space-board').evaluate(c=>{
    const half=document.createElement('canvas');
    half.width=c.width;half.height=Math.floor(c.height/2);
    return [0,half.height].map(y=>{
      const g=half.getContext('2d');
      g.clearRect(0,0,half.width,half.height);
      g.drawImage(c,0,-y);
      return half.toDataURL();
    });
  });
  const [ground,firstFit]=await surfaces();
  await get('[data-mode="overtone"]').click();
  await layout(320);
  assert.match(await get('.space-note').innerText(),/1\/√3/);
  const [overtone,secondFit]=await surfaces();
  assert.ok(overtone!==ground,'3D surface did not change');
  assert.ok(firstFit===secondFit,'Identical readings should display identical fits');
  assert.equal(await get('#rec-wave').inputValue(),'overtone');
  await get('[data-count="2"]').click();
  assert.deepEqual(await get('#rec-pair [data-next]').allTextContents(),['0.866','0.500']);
  assert.match(await get('#rec-reason').innerText(),/28 free choices/);
  await change('#rec-noise',2);
  assert.match(await get('#rec-reason').innerText(),/omits sensor noise/);
  await change('#rec-noise',0);
  await get('[data-count="6"]').click();
  assert.match(await get('#rec-forecast-error').innerText(),/≈ 0%/);
  await get('#rec-pair a[href="#timing"]').click();
  await layout(320);
  const rows=()=>get('#timing .samples').evaluateAll(rows=>rows.map(row=>Array.from(row.children,s=>s.textContent)));
  const [slow,fast]=await rows();
  assert.deepEqual(slow,['1','−0.5','−0.5','1','−0.5','−0.5']);
  assert.deepEqual(slow,fast);
  assert.ok(await get('#timing svg').first().isHidden());
  await get('#timing input').check();
  assert.ok(await get('#timing svg').first().isVisible());
  for(const [d,rank] of [[6,27],[12,42],[1,7],[3,21]]){
    await get('[data-spacing="'+d+'"]').click();
    assert.ok((await get('#timing [data-result]').innerText()).startsWith(rank+' independent'));
    const [a,b]=await rows();
    assert.equal(a[1]===b[1],d<=3);
    assert.equal(await get('#rec-frames').inputValue(),'6');
  }
  await get('#timing a[href="#workbench"]').click();
  await get('#share').click();
  await go(await page.evaluate(()=>window.__practiceShare));
  await get('#rec-pair').waitFor();
  assert.equal(await get('#rec-wave').inputValue(),'overtone');
  assert.equal(await get('#rec-frames').inputValue(),'6');
  await layout(1280);
  await get('#reset').click();
  assert.ok(await get('#rec-pair').isHidden());
  await get('#bookReturn').click();
  await get('#dial').waitFor();
  assert.equal(await get('#dial').inputValue(),'3.25');

  // Compare digit matching with entanglement fidelity on the book pair.
  await go('book.html#quantum/4?x=50');
  await get('#lab[href^="labs/?lab=code&"]').click();
  await get('#q-joint').waitFor();
  await layout(320);
  assert.match(await get('#q-entropy').innerText(),/1\.000 bit$/);
  assert.equal(await get('#q-joint').innerText(),'100%');
  await get('[data-fault="A"]').click();
  assert.equal(await get('#q-match').innerText(),'100%');
  assert.equal(await get('#q-joint').innerText(),'25%');
  const partnerReport=await textDownload('#record');
  assert.match(partnerReport.text,/Digit agreement = 1\.000000\. Entanglement fidelity = 0\.250000/);
  assert.match(partnerReport.text,/quant-ph\/9604023/);
  await get('[data-preset="1"]').click();
  assert.equal(await get('#q-joint').innerText(),'0%');
  await get('[data-k="0"]').click();
  assert.equal(await get('#q-joint').innerText(),'11.1%');
  await get('[data-k="2"]').click();
  assert.equal(await get('#q-joint').innerText(),'100%');
  await get('#share').click();
  await go(await page.evaluate(()=>window.__practiceShare));
  await get('#q-joint').waitFor();
  assert.match(await get('#bookResult').innerText(),/third digit/);
  await get('#bookRestore').click();
  assert.equal(await get('#q-p0').inputValue(),'150');
  assert.equal(await get('#q-p1').inputValue(),'150');
  assert.equal(await get('#bookRestore').isDisabled(),true);
  await layout(1280);
  await get('#bookReturn').click();
  await get('#dial').waitFor();
  assert.equal(await get('#dial').inputValue(),'50');

  // Transfer a changed book setting into the lab, retain it as a reference
  // after sharing another configuration, then return to the original page.
  for (const [lesson,tick,reading] of [
    ['emergence/4',90,/both cuts tie/],
    ['blackholes/1',4,/0\.718 bits lower/],
    ['blackholes/3',7,/1 bit\. The exact/],
    ['blackholes/4',10,/33\.3% area lost at 45\.6%/]
  ]) {
    await go('book.html#'+lesson);
    await get('#dial').waitFor();
    await change('#dial',tick);
    await layout(320);
    await get('#lab').click();
    await get('#bookResult').waitFor();
    assert.match(await get('#bookResult').innerText(),reading);
    assert.ok(await get('#bookRestore').isDisabled());
    await layout(320);
    if(lesson==='emergence/4'){
      await get('#ent-unequal').click();
      assert.match(await get('#ent-note').innerText(),/same two chord lengths/);
      assert.match(await get('#readout').innerText(),/Two equal minima/);
      await get('#ent-a').press('ArrowRight');
      assert.match(await get('#bookResult').innerText(),/connected cut wins/);
    }else if(lesson==='blackholes/4'){
      assert.match(await get('#readout').innerText(),/Two equal costs/);
      await change('#info-start',20);
      assert.match(await get('#bookResult').innerText(),/Late collection/);
    }else{
      assert.equal(await get('#info-qubits').inputValue(),'8');
      assert.equal(await get('#info-emitted').inputValue(),String(tick));
      await get('[data-model="islands"]').click();
      assert.match(await get('#bookResult').innerText(),/changed models/);
    }
    const changed=await get('#bookResult').innerText();
    await get('#share').click();
    await go(await page.evaluate(()=>window.__practiceShare));
    await get('#bookResult').waitFor();
    assert.equal(await get('#bookResult').innerText(),changed);
    await get('#bookRestore').click();
    assert.match(await get('#bookResult').innerText(),reading);
    await layout(1280);
    await get('#bookReturn').click();
    await page.waitForURL(base+'book.html#'+lesson+'?x='+tick);
    await get('#dial').waitFor();
    assert.equal(await get('#dial').inputValue(),String(tick));
  }
  await go('labs/?lab=information');
  await get('#info-at').waitFor();
  assert.ok(await get('#bookReturn').isHidden());
  assert.ok(await get('#bookCompare').isHidden());

  // Gallery trials should open at the promised physical state. Search from
  // a nested page must resolve to the very same setup, including book ticks.
  await go('#experiments');
  await get('.gallery .trial').first().waitFor();
  const trials=await get('.gallery .trial').evaluateAll(links=>links.map(a=>a.href));
  assert.equal(new Set(trials).size,6);
  for(const width of [320,550,768,1024,1366]){
    await layout(width);
    assert.ok(await get('.gallery .trial').evaluateAll(links=>links.every(a=>{
      const rect=a.getBoundingClientRect();
      return rect.height>=44 && rect.width>0 && rect.top>=a.previousElementSibling.getBoundingClientRect().bottom-1;
    })));
  }
  await layout(320);
  await get('.gallery .trial').first().click();
  await get('#preset').waitFor();
  assert.equal(await get('#preset').inputValue(),'Radial');
  assert.match(await get('#phase').innerText(),/0\.50π/);
  assert.equal(await get('#toggle').getAttribute('aria-label'),'Play');
  const totalEnergy=await get('#energySum').innerText();
  const peakValue=Number(await get('#value').innerText());
  await get('#peakTime').click();
  assert.equal(await get('#peakTime').innerText(),'See two peaks');
  assert.match(await get('#phase').innerText(),/1\.00π/);
  assert.ok(Number(await get('#value').innerText())>peakValue);
  assert.equal(await get('#energySum').innerText(),totalEnergy);
  await get('#next').click();
  assert.match(await get('#phase').innerText(),/0\.50π/);
  assert.equal(Number(await get('#value').innerText()),peakValue);
  for(const [i,query,selector,expected] of [
    [1,'critical flash','#readout',/rides the horizon/],
    [2,'wedge tie','#bookResult',/both cuts tie/],
    [3,'AdS₃ overtone','#rec-reason',/both rim signals start at 1/],
    [4,'partner fidelity','#q-entropy',/1\.000 bit/],
    [5,'page time islands','#bookResult',/33\.3% area lost at 45\.6%/]
  ]){
    await get('.book-open').click();
    await get('.book-contents input').fill(query);
    const trial=get('.book-results a').filter({hasText:[
      '', 'critical flash','tie between cuts','Two waves','entangled pair','Page time'
    ][i]});
    await trial.waitFor();
    assert.equal(await trial.evaluate(el=>el.href),trials[i]);
    await trial.click();
    await get(selector).waitFor();
    assert.match(await get(selector).innerText(),expected);
    await layout(320);
  }

  // Check the way back even when a reader lands deep inside a lab.
  const courseLink=key=>get('.book-nav a[data-section="'+key+'"]');
  const checkReturn=async()=>{
    for(const key of ['home','experiments']){
      const a=courseLink(key),box=await a.boundingBox();
      assert.ok(box && box.y>=0 && box.y+box.height<=70,key+' must stay in reach on '+page.url());
      assert.equal(await a.evaluate(el=>el.href),base+(key==='experiments'?'#experiments':''));
    }
  };
  await go('');
  await layout(320);
  await get('.begin').click();
  await get('#start [data-answer="1"]').click();
  assert.match(await get('#first-feedback').innerText(),/4 ÷ 16/);
  await get('#first-next').click();
  await get('[data-power="1"]').click();
  assert.match(await get('#first-feedback').innerText(),/16 ÷ 2 = 8/);
  await get('[data-power="2"]').click();
  assert.match(await get('#first-feedback').innerText(),/= 4/);
  await get('#first-next').click();
  await get('[data-dimension="2"]').click();
  assert.match(await get('#first-feedback').innerText(),/1\/16/);
  await get('#start details summary').click();
  await layout(320);
  await get('#start a[href*="lesson=145&guided=1"]').waitFor();
  await get('#start a[href="#path"]').click();
  await page.waitForURL(base+'#path');
  await courseLink('experiments').click();
  assert.equal(await get('#experiments .lab').count(),6);
  await get('#experiments .lab').first().click();
  await get('#authorityCard').waitFor();
  await page.evaluate(()=>scrollTo(0,800));
  await layout(320);
  await checkReturn();
  await get('.book-open').click();
  await get('.book-contents input').fill('error correction');
  await get('.book-results a[href$="labs/?lab=code"]').waitFor();
  await layout(320);
  await get('.book-tools button').click();
  await get('.book-open').click();
  await page.keyboard.press('Escape');
  assert.ok(await get('.book-open').evaluate(e=>e===document.activeElement));
  await courseLink('experiments').click();
  await get('#experiments .lab').first().waitFor();
  await layout(320);
  const top=(await get('#experiments').boundingBox()).y;
  assert.ok(top>=64 && top<130,'The gallery heading must clear the sticky bar');
  if(!labsOnly){
    await get('.book-open').click();
    await get('.book-contents input').fill('powers and logs');
    await get('.book-results a[href$="practice.html#powers"]').click();
    await get('#exercise-film').waitFor();
    await checkReturn();
    await courseLink('home').click();
    await get('.begin').waitFor();
    assert.equal(page.url(),base);
  }

  // Exercise the real canvas and keyboard path, including the narrowest layout.
  const dragCamera=async(board,dx,dy,offset=0)=>{
    await board.scrollIntoViewIfNeeded();
    const b=await board.boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2+offset;
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x+dx,y+dy,{steps:4});
    await page.mouse.up();
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  };
  const viewAngles=async()=>{
    await get('#share').click();
    const params=new URL(await page.evaluate(()=>window.__practiceShare)).searchParams;
    return ['yaw','pitch','tilt'].map(key=>Number(params.get(key)));
  };
  const spatial=async()=>{
    const board=get('.space-board');
    await board.waitFor();
    await page.waitForFunction(()=>document.querySelector('.space-note')?.textContent.length>30);
    const pixels=()=>board.evaluate(el=>el.toDataURL());
    const first=await pixels();
    await board.press('ArrowRight');
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
    assert.notEqual(await pixels(),first,'Camera did not turn on '+page.url());
    await board.press('Home');
    await layout(320);
  };
  if(!labsOnly){
    await go('practice.html#powers');
    await layout(360);
    const ids=await get('#chooser option').evaluateAll(els=>els.map(el=>el.value).filter(Boolean));
    assert.equal(ids.length,20);
    for(const id of ids){
      await get('#chooser').selectOption(id);
      await page.waitForURL(url=>url.hash==='#'+id);
      await layout(360);
      assert.equal(await get('.space-guide').count(),1);
      assert.match(await get('.space-guide summary').innerText(),/What this 3D means/);
      assert.deepEqual(await get('.space-guide dt').allTextContents(),['Axes','Calculated here','Display convention']);
      assert.ok((await get('.space-kind').innerText()).length>5,id);
      assert.ok((await get('.space-guide').textContent()).length>140,id);
      assert.equal(await get('.space-share').count(),1);
      await spatial();
      await get('.space-bar button').nth(1).click();
      assert.ok(await get('#plot svg').first().isVisible());
      await get('.space-bar button').first().click();
    }
    await get('#chooser').selectOption('powers');
    await change('#range-dist',3.25);
    await get('.space-board').press('ArrowRight');
    await get('.space-share').click();
    const shared=await page.evaluate(()=>window.__practiceShare);
    const sharedURL=new URL(shared);
    assert.equal(sharedURL.hash,'#powers');
    assert.equal(sharedURL.searchParams.get('dist'),'3.25');
    assert.ok(Number.isFinite(Number(sharedURL.searchParams.get('yaw'))));
    assert.ok(Number.isFinite(Number(sharedURL.searchParams.get('pitch'))));
    await page.goto(shared,{waitUntil:'load'});
    assert.equal(await get('#range-dist').inputValue(),'3.25');
    await get('.space-bar button').nth(1).click();
    await get('.space-share').click();
    const diagram=await page.evaluate(()=>window.__practiceShare);
    assert.equal(new URL(diagram).searchParams.get('view'),'diagram');
    await page.goto(diagram,{waitUntil:'load'});
    assert.ok(await get('#plot svg').first().isVisible());
    assert.equal(await get('.space-bar button').nth(1).getAttribute('aria-pressed'),'true');
    await layout(320);
    await get('#chooser').selectOption('gravity');
    await page.waitForFunction(()=>location.hash==='#gravity'&&!location.search);
  }
  await go('');
  await layout(1380);
  assert.equal(await get('.parts ol li a').count(),39);
  assert.equal(await get('a[href="methods.html"]').count(),1);
  await go('methods.html');
  assert.equal(await get('.method-card').count(),6);
  assert.equal(await get('.method-card .sources a').count(),7);
  assert.equal(await get('#caseNav button').count(),6);
  for(let i=0;i<6;i++){
    await get('#caseNav button').nth(i).click();
    assert.equal(await get('#caseNav button').nth(i).getAttribute('aria-pressed'),'true');
    assert.equal(await get('#caseOptions button').count(),3);
    await get('#caseOptions button').nth(i===0?1:0).click();
    assert.match(await get('#caseFeedback').innerText(),/^(Earned|Check the boundary)\./);
    assert.match(await get('#caseLab').getAttribute('href'),i?/^labs\/\?lab=/:/^orbits\//);
  }
  assert.deepEqual(await get('.method-card').evaluateAll(cards=>cards.map(card=>card.dataset.kinds)),
    ['exact numerical','exact','exact semiclassical','exact numerical','exact toy','exact semiclassical']);
  await get('#methodFilters button[data-kind="semiclassical"]').click();
  assert.equal(await get('.method-card').evaluateAll(cards=>cards.filter(card=>!card.hidden).length),2);
  assert.match(await get('#methodCount').innerText(),/2 experiments/);
  await layout(320);
  await get('#methodFilters button[data-kind="all"]').click();
  assert.equal(await get('.method-card').evaluateAll(cards=>cards.filter(card=>!card.hidden).length),6);
  await go('');
  await get('.solid[href="atlas.html"]').click();
  await get('#width').waitFor();
  assert.equal(await get('#routeNav a').count(),6);
  assert.equal(await get('.chapter-title').count(),39);
  assert.equal(await get('.reading-link').count(),39);
  await spatial();
  await layout(1380);
  await change('#width',1.47);
  assert.match(await get('#hint').innerText(),/Below/);
  await get('#width').press('ArrowRight');
  assert.match(await get('#hint').innerText(),/First crossing/);
  await get('#width').press('End');
  assert.equal(await get('#depth').innerText(),'98.66%');
  await get('#width').press('Home');
  assert.equal(await get('#entropy').innerText(),'0.0006');
  await get('#routeNav a[href="#emergence"]').click();
  await get('a[href="#thermal-interval"]').click();
  assert.ok(page.url().endsWith('#thermal-interval'));
  assert.ok(await get('.missing').count()>0);
  assert.equal(await get('.demo-links a[href="orbits/"]').count(),5);
  await layout(1380);
  await layout(360);
  await layout(320);
  await get('#blackholes a[href="cardy.html"]').click();
  await spatial();
  await get('#solve').click();
  assert.match(await get('#verdict').innerText(),/hot regime/);
  assert.equal(await get('#sum').innerText(),'1.00000');
  await get('#trial').press('ArrowRight');
  assert.match(await get('#verdict').innerText(),/Move left/);
  await get('input[name=radius][value="0.5"]').check();
  await get('#solve').click();
  assert.equal(await get('#temperature').innerText(),'2.000');
  assert.match(await get('#feedback').innerText(),/dashed/);
  await layout(320);
  await get('input[name=radius][value="1"]').check();
  await get('#solve').click();
  assert.match(await get('#verdict').innerText(),/transition/);
  await layout(1380);
  await go('atlas.html#dictionary');
  assert.equal(await get('a[href="branes.html"]').count(),2);
  await get('a[href="branes.html"]').first().click();
  await get('#pin').click();
  await get('#pairs button[aria-label^="From 2 to 3,"]').click();
  assert.match(await get('#product').innerText(),/E₁₂ × E₂₃ = E₁₃/);
  await get('#pairs button[aria-label^="From 3 to 2,"]').click();
  assert.match(await get('#product').innerText(),/= 0/);
  await get('[name=size][value="0.5"]').check();
  await change('#gap',8);
  assert.equal(await get('#mass').innerText(),'Mass = 2');
  await change('#gap',4);
  assert.match(await get('#feedback').innerText(),/recovered/);
  await layout(320);
  await spatial();
  await get('.space-bar button').nth(1).click();
  await get('#gap').press('Home');
  assert.match(await get('#caption').innerText(),/coincide/);
  assert.equal(await get('#arrow').isVisible(),false);
  await get('#gap').press('ArrowRight');
  assert.equal(await get('#arrow').isVisible(),true);
  await layout(360);
  await layout(1380);
  await go('');
  await change('#mass',35);
  const route=await get('.launch').getAttribute('href');
  assert.equal(new URL(route,base).searchParams.get('d'),'0.35');
  assert.equal(new URL(route,base).searchParams.get('t'),'0.41');
  assert.equal(await get('#art>a').getAttribute('href'),route);
  await get('#motion').click();
  assert.ok(!new URL(await get('.launch').getAttribute('href'),base).searchParams.has('t'));
  await get('#motion').click();
  await layout(360);
  await go(route);
  assert.equal(await get('#toggle').getAttribute('aria-label'),'Play');
  assert.match(await get('#phase').innerText(),/0\.13π/);
  assert.equal(await get('#authorityCard summary').isVisible(),true);
  const [yaw,,tilt]=await viewAngles();
  await dragCamera(get('#bulk'),22,14);
  const [turned,,raised]=await viewAngles();
  assert.ok(turned<yaw && raised>tilt,'Near rim of orbit cylinder follows a right and down drag');
  await get('[data-view=disk]').click();
  await dragCamera(get('#bulk'),30,-10,65);
  const [slice,,fixedTilt]=await viewAngles();
  assert.ok(slice<turned && fixedTilt===raised,'Grab the lower part of the slice without changing tilt');
  await dragCamera(get('#bulk'),30,10,-65);
  assert.ok((await viewAngles())[0]>slice,'Top of slice must turn the other way');
  await get('[data-view=tube]').click();
  await get('#authorityCard summary').click();
  assert.equal(await get('#authorityCard dd').count(),4);
  assert.equal(await get('#authoritySources a').count(),2);
  assert.equal(await get('#method').innerText(),'Numerical boundary-value solve');
  await get('[data-mode=single]').click();
  assert.equal(await get('#method').innerText(),'Closed-form solution');
  await get('[data-mode=binary]').click();
  assert.equal(await get('#method').innerText(),'Exact holonomy family');
  await get('[data-mode=pair]').click();
  assert.equal(await get('#missing').textContent(),'126.0°');
  assert.equal(await get('#change').textContent(),'5.48×');
  await get('#pin').click();
  await change('#set-d',.05);
  assert.equal(await get('#missing').textContent(),'18.0°');
  assert.equal(await get('#scaling').textContent(),'Fixed scale');
  await layout(360);
  const orbitRecord=await textDownload('#record');
  assert.equal(orbitRecord.name,'orbit-pair-lab-record.md');
  assert.match(orbitRecord.text,/^# The orbit lab · Orbiting pair — lab record/m);
  assert.match(orbitRecord.text,/\| `d` \| `0\.05` \|/);
  assert.match(orbitRecord.text,/Numerical boundary-value solve/);
  assert.equal((orbitRecord.text.match(/doi\.org/g)||[]).length,2);
  if(!labsOnly){
    await get('#tour').click();
    await frame('#cinema video',0);
    await page.keyboard.press('Escape');
  }
  await go('orbits/#detectors');
  await get('[data-guess=A]').click();
  assert.match(await get('#feedback').innerText(),/Correct/);
  await get('#transfer').click();
  assert.match(await get('#reliable').innerText(),/0.02273/);
  await change('#atau',100);
  assert.match(await get('#reliable').innerText(),/vanish/);
  await get('#resetTrial').click();
  await get('#guess').waitFor();
  await layout(320);

  const checkpointAnswers={collapse:1,entanglement:2,reconstruction:1,code:2,information:1};
  for(const slug of ['collapse','entanglement','reconstruction','code','information']){
    await go('labs/?lab='+slug);
    await spatial();
    const [startYaw,startPitch]=await viewAngles();
    await dragCamera(get('.space-board'),24,18);
    const [endYaw,endPitch]=await viewAngles();
    assert.ok(endYaw>startYaw && endPitch>startPitch,slug+' drag direction');
    await get('.space-board').press('Home');
    await checkReturn();
    await get('.space-bar button').nth(1).click();
    assert.ok(await get('#board').isVisible());
    await get('.space-bar button').first().click();
    assert.ok(await get('.space-board').isVisible());
    assert.equal(await get('#statusCard summary').isVisible(),true);
    await get('#statusCard summary').click();
    assert.equal(await get('#statusCard dd').count(),4);
    assert.match(await get('#statusSource').getAttribute('href'),/^https:\/\/doi\.org\//);
    assert.ok((await get('#statusTag').innerText()).length>4);
    assert.ok((await get('#liveClaimTag').innerText()).length>4);
    assert.ok((await get('#liveClaimText').innerText()).length>30);
    assert.ok(['exact','numerical','semiclassical','toy','caution','neutral'].includes(await get('#liveClaim').getAttribute('data-tone')));
    if(slug==='entanglement'){
      assert.match(await get('.space-note').innerText(),/embedding coordinate.not an extra physical direction/i);
      await get('#ent-tie').click();
      assert.match(await get('#liveClaimTag').innerText(),/Degenerate leading saddles/i);
      await get('[data-workings] summary').click();
      let work=await get('[data-work-body]').innerText();
      assert.match(work,/P = sin\(a\/2\) sin\(b\/2\) = 0\.500000/);
      assert.match(work,/Q = sin\(g\/2\) sin\(h\/2\) = 0\.500000/);
      assert.match(work,/x = P\/\(P \+ Q\) = 0\.500000/);
      assert.match(work,/equal leading saddles/i);
      await get('#ent-joined').click();
      assert.match(await get('#liveClaimText').innerText(),/connected RT pairing/);
      work=await get('[data-work-body]').innerText();
      assert.match(work,/P = sin\(a\/2\) sin\(b\/2\) = 0\.750000/);
      assert.match(work,/Q = sin\(g\/2\) sin\(h\/2\) = 0\.250000/);
      assert.match(work,/ln\(P\/Q\)\/3 = \+0\.366204/);
      assert.match(work,/IRT\/c = max\(0, Δ\/c\) = 0\.366204 nats/i);
    }
    if(slug==='reconstruction'){
      assert.match(await get('.space-note').innerText(),/field graph.not curved spacetime/i);
      await change('#rec-frames',1);
      assert.match(await get('#liveClaimText').innerText(),/35 independent coefficient choices/);
      assert.match(await get('#rec-fit-error').innerText(),/≈ 0%/);
      assert.doesNotMatch(await get('#rec-forecast-error').innerText(),/≈ 0%/);
      await get('[data-workings] summary').click();
      let solve=await get('[data-work-body]').innerText();
      assert.match(solve,/16 sensors × 1 times = 16/);
      assert.match(solve,/7 harmonics × 1 times = 7 equations/);
      assert.match(solve,/1 × 6 matrix · minimum-norm/);
      assert.match(solve,/rank 7 of 42 · nullity 35/);
      await get('[data-count="6"]').click();
      assert.match(await get('#liveClaimTag').innerText(),/Exact within the finite basis/i);
      assert.match(await get('#rec-forecast-error').innerText(),/≈ 0%/);
      solve=await get('[data-work-body]').innerText();
      assert.match(solve,/6 × 6 matrix · square QR/);
      assert.match(solve,/rank 42 of 42 · nullity 0/);
      await change('#rec-noise',1);
      assert.match(await get('#liveClaimTag').innerText(),/Numerical least squares/i);
      await get('[data-count="12"]').click();
      solve=await get('[data-work-body]').innerText();
      assert.match(solve,/12 × 6 matrix · least-squares QR/);
      assert.match(solve,/overdetermined/i);
    }
    if(slug==='code'){
      await get('[data-preset="1"]').click();
      await get('[data-fault="A"]').click();
      assert.match(await get('#liveClaimTag').innerText(),/Outside the erasure guarantee/i);
      assert.match(await get('#readout').innerText(),/Fidelity 0\.000/);
      await get('[data-workings] summary').click();
      let channel=await get('[data-work-body]').innerText();
      assert.match(channel,/No recovery theorem; the matrix below evaluates only this input/i);
      assert.match(channel,/dim 3 code ⊂ dim 27 physical · 9 support slots/i);
      assert.match(channel,/DAB ∘ TrC ∘ ZA ∘ V ≠ id₃ in general/);
      assert.match(channel,/Tr ρ² = 1\.000 · F = 0\.000/);
      await get('[data-k="0"]').click();
      await get('[data-k="2"]').click();
      assert.match(await get('#liveClaimTag').innerText(),/Fault discarded with erasure/i);
      assert.match(await get('#readout').innerText(),/Fidelity 1\.000/);
      channel=await get('[data-work-body]').innerText();
      assert.match(channel,/Exact channel identity for every logical density matrix/i);
      assert.match(channel,/DBC ∘ TrA ∘ ZA ∘ V = id₃/);
      assert.match(channel,/max \|ρout − \|ψ⟩⟨ψ\|\| = 5\.55e-17/);
      await get('[data-k="0"]').click();
      await get('[data-fault="C"]').click();
      assert.match(await get('#liveClaimTag').innerText(),/Fault outside the decoder/i);
      assert.match(await get('#readout').innerText(),/Share C is left unused[\s\S]*Faulty C is outside the decoder/i);
      assert.doesNotMatch(await get('#readout').innerText(),/erased/i);
    }
    assert.equal(await get('#checkOptions button').count(),3);
    await get('#checkOptions button').nth(checkpointAnswers[slug]).click();
    assert.match(await get('#checkFeedback').innerText(),/^Correct\./);
    if(slug==='information'){
      assert.match(await get('.space-note').innerText(),/parameter-space graph.not a picture of a black hole/i);
      await get('[data-workings] summary').click();
      const saddleWork=await get('[data-work-body]').innerText();
      assert.match(saddleWork,/Leading semiclassical saddle comparison/i);
      assert.match(saddleWork,/2\(fₐ − fᵦ\)[\s\S]*fᵦ \+ 2\(1 − fₐ\)[\s\S]*fᵦ \+ fₐ/);
      assert.match(saddleWork,/Take the least stationary cost/i);
      await change('#info-at',100);
      assert.match(await get('#liveClaimTag').innerText(),/extrapolation/i);
      await get('[data-model=qubits]').click();
      assert.match(await get('#liveClaimTag').innerText(),/Exact finite Haar mean/i);
      await change('#info-qubits',2);await change('#info-emitted',1);
      const accounting=await get('#readout').innerText();
      assert.match(accounting,/Entropy deficit[\s\S]*0\.519 bits/i);
      assert.match(accounting,/R–hole mutual information[\s\S]*0\.962 bits/i);
      assert.match(await get('[data-tip]').innerText(),/estimate 0\.279 bits; exact minus leading \+0\.202 bits/);
      const exactWork=await get('[data-work-body]').innerText();
      assert.match(exactWork,/Exact Haar-ensemble average/i);
      assert.match(exactWork,/m = 2\^1 = 2, n = 2\^1 = 2/i);
      assert.match(exactWork,/E\[SR\] = \[Hmn − Hn − \(m − 1\)\s*\/\s*\(2n\)\] \/ ln 2/i);
      assert.match(exactWork,/0\.481 bits/);
      assert.match(exactWork,/comparison, not the value used above/i);
    }
    const labRecord=await textDownload('#record');
    assert.equal(labRecord.name,slug+'-lab-record.md');
    assert.match(labRecord.text,new RegExp('^# .+ — lab record','m'));
    assert.match(labRecord.text,new RegExp('\\| `lab` \\| `'+slug+'` \\|'));
    assert.match(labRecord.text,/## Claim at this state/);
    assert.match(labRecord.text,/## Scientific status/);
    assert.match(labRecord.text,/https:\/\/doi\.org\//);
    await layout(1366);
    await layout(360);
    await get('#watch').click();
    await get('#shots button').nth(4).click();
    await frame('#clip',27,720);
    await get('#tryScene').click();
    await page.waitForURL(url=>url.searchParams.has('clock'));
    await get('#readout').waitFor();
    assert.equal(await get('#play').getAttribute('aria-label'),'Play');
    assert.equal(await get('#problem').isVisible(),false);
    await layout(360);
  }
  // Follow the guided course using the actual next links, including lesson boundaries.
  await go('guided.html#bell/1');
  const practiceLinks=new Set();
  for(const [lesson,count] of [['bell',6],['partners',6],['masses',6],['clock',5],['diamond',5]]){
    for(let step=1;step<=count;step++){
      const id=lesson+'/'+step;
      await get('#timeline [aria-current="step"][href="#'+id+'"]').waitFor();
      assert.equal(new URL(page.url()).hash,'#'+id);
      await get('#body details').evaluateAll(rows=>rows.forEach(row=>row.open=true));
      await layout(320);
      assert.ok(await get('#bench canvas').getAttribute('aria-label'),id);
      assert.ok(await get('#bench canvas').evaluate(c=>
        c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v>0)),id);
      if(id==='bell/1'){
        await get('.answers button').first().click();
        assert.match(await get('#feedback').innerText(),/^Try again/);
        await get('.answers button').nth(1).click();
        assert.match(await get('#feedback').innerText(),/^Correct/);
      }
      if(id==='bell/6'){
        await change('#bell-v',0);
        assert.match(await get('#caption').innerText(),/50%.*by 0 bits/);
      }
      if(id==='bell/3'){
        await change('#bell-a',90);
        await get('#many').click();
        assert.match(await get('#caption').innerText(),/Bell .*50\/50 matches/);
        assert.match(await get('#bench canvas').getAttribute('aria-label'),/Bell 100% · Lottery 50%/);
      }
      if(id==='bell/4'){
        await get('[data-outcome="++"]').click();
        assert.match(await get('#caption').innerText(),/Bell gives ½/);
      }
      if(id==='partners/4'){
        await get('[data-coherence="0"]').click();
        assert.match(await get('#caption').innerText(),/1\.377 bits/);
      }
      if(id==='masses/4'){
        assert.match(await get('#caption').innerText(),/C = 1\.000/);
        await change('#mass-hold',200);
        assert.match(await get('#caption').innerText(),/C = 0\.000/);
      }
      if(id==='clock/1'){
        await get('[data-clock-advance="4"]').click();
        assert.equal(await get('#clock-plus').innerText(),'0%');
      }
      if(id==='diamond/2'){
        await change('#diamond-gap',1);
        assert.match(await get('#caption').innerText(),/just in time/);
      }
      if(step===count){
        await layout(1380);
        for(const href of await get('#links a[href^="practice.html#"]').evaluateAll(links=>links.map(a=>a.href))){
          practiceLinks.add(href);
        }
      }
      await get('#continue').click();
    }
  }
  await get('#finish').waitFor();
  assert.equal(await get('#recall details').count(),5);
  await page.reload();
  await get('#outline').click();
  await get('#topics [href="#partners/6"]').click();
  await get('[data-angle="90"]').click();
  assert.match(await get('#caption').innerText(),/−1\.000 bits/);
  await layout(360);
  if(!labsOnly){
    assert.ok(practiceLinks.size>=4);
    for(const href of practiceLinks){
      await go(href);
      await page.waitForFunction(id=>document.querySelector('#chooser')?.value===id,new URL(href).hash.slice(1));
    }
  }

  if(!labsOnly){
    for(const [part,chapter,href] of [[1,17,'branes.html'],[2,5,'branes.html'],[2,10,'cardy.html'],[2,17,'atlas.html#thermal-interval']]){
      await go('watch.html?part='+part+'&chapter='+chapter);
      await get('#experiments a[href="'+href+'"]').waitFor();
    }
    for(const part of [1,2]){
      await go('watch.html?part='+part+'&chapter=12');
      await get('#sceneTitle').waitFor();
      await layout(360);
      await get('#toc').click();
      await get('.return-film').click();
      await page.waitForFunction(()=>{
        const top=document.querySelector('#main').getBoundingClientRect().top;
        return top>=document.querySelector('.coursebar').getBoundingClientRect().bottom && top<130;
      });
      await checkReturn();
      await layout(1400);
      assert.equal(await get('#steps img').count(),3);
      assert.match(await get('#study').innerText(),/^Study (in steps|from \d)/);
      assert.match(await get('#choose').innerText(),/^Watch (continuously|from \d)/);
      await get('#steps img').evaluateAll(nodes=>Promise.all(nodes.map(e=>e.decode())));
      await get('#choose').click();
      assert.equal(await get('#guided').getAttribute('aria-pressed'),'false');
      await frame('#video',120,1080);
      const state=await get('#cc').getAttribute('aria-pressed');
      await get('#cc').click();
      assert.notEqual(await get('#cc').getAttribute('aria-pressed'),state);
      const film=await get('#video').evaluate(v=>v.currentSrc);
      assert.equal(film,await get('#downloadFilm').evaluate(a=>a.href));
      await get('#cc').evaluate(button=>{if(button.getAttribute('aria-pressed')!=='true')button.click()});
      assert.equal(await get('#video').evaluate(v=>v.textTracks[0].cues.length),part===1?1359:1467);
      const was=await get('#video').evaluate(v=>v.currentTime);
      await get('#steps button').last().click();
      await frame('#video',was,1080);
      await layout(1366);
    }
    // Follow an actual lab link and open an answer while the original film plays.
    await go('labs/?lab=entanglement');
    await get('#filmReview a').click();
    await get('#guideCheck summary').waitFor();
    await layout(320);
    assert.match(await get('#guidePrompt').innerText(),/gap of 1/);
    await get('#study').click();
    await page.waitForFunction(()=>{
      const v=document.querySelector('#video');
      return !v.paused && !v.seeking && v.readyState>=2 && v.currentTime>120;
    });
    await get('#guideCheck summary').click();
    await page.waitForFunction(()=>document.querySelector('#video').paused);
    assert.match(await get('#guideAnswer').innerText(),/2 \+ 1 \+ 2 = 5/);
    await layout(320);
    await get('#steps button').nth(1).click();
    assert.ok(await get('#guideAnswer').isHidden());
    await get('#guideCheck summary').click();
    assert.match(await get('#guideAnswer').innerText(),/2 × 2 = 4/);
    await get('#steps button').nth(2).click();
    await get('#guideCheck summary').click();
    assert.match(await get('#guideAnswer').innerText(),/√2 − 1/);
    assert.match(await get('#guideTrial').getAttribute('href'),/lab=entanglement/);
    await page.keyboard.press(']');
    assert.ok(await get('#guideCheck').isHidden());
    await layout(1366);
    // Exercise the pause against actual speech boundaries in the assembled film.
    await go('watch.html?part=1&lesson=0&guided=1');
    await get('#guided[aria-pressed="true"]').waitFor();
    await get('#study').click();
    await page.waitForFunction(()=>document.querySelector('#video').currentTime>=6);
    await get('#video').evaluate(v=>{v.currentTime=16});
    await get('#guidePanel[data-paused="true"]').waitFor();
    assert.ok(await get('#video').evaluate(v=>v.paused && v.currentTime>=16.92 && v.currentTime<418/24));
    assert.match(await get('#guideWords').innerText(),/Put two sensors/);
    assert.match(await get('#guidePrompt').innerText(),/^Prediction · What would you measure or hold fixed/);
    await get('#guideReplay').click();
    await page.waitForFunction(()=>{
      const v=document.querySelector('#video');
      return !v.paused && !v.seeking && v.currentTime>=6 && v.currentTime<10;
    });
    await get('#guideNext').click();
    await page.waitForFunction(()=>document.querySelector('#guideTitleText').textContent==='A clue in the readings');
    assert.match(await get('#guidePrompt').innerText(),/^Change check · Name what changes across the arrow/);
    await get('#video').evaluate(v=>v.pause());
    await layout(320);
    await go('watch.html?part=1&lesson=72&guided=1');
    await get('#deepDive[href="guided.html#bell/1"]').waitFor();
    await layout(1366);
  }

  await go('#worked');
  await get('#worked[open]').waitFor();
  await layout(320);
  assert.equal(await get('#worked a').count(),14);
  await get('#search').fill('triple separation');
  assert.equal(await get('#worked a:visible').count(),1);
  assert.match(await get('#worked a:visible').getAttribute('href'),/lesson=150&/);
  await get('#search').fill('');
  assert.equal(await get('#worked a:visible').count(),14);
  if(!labsOnly){
    // Reading through a worked passage should never start a movie download.
    await get('#worked a').first().click();
    await get('#guideCheck summary').waitFor();
    for(let i=0;i<18;i++){
      assert.ok(await get('#guideAnswer').isHidden());
      await get('#guideCheck summary').click();
      if(i<17)await get('#readStep').click();
    }
    assert.ok(await get('#readStep').isHidden());
    assert.equal(await get('#video').getAttribute('src'),null);
    await layout(320);
    const prediction=await get('#guideTrial').getAttribute('href');
    assert.equal(prediction,'book.html#dictionary/4?x=3');
    await go(prediction);
    await get('#dial').waitFor();
    assert.equal(await get('#dial').inputValue(),'3');
  }
  assert.deepEqual(errors,[]);
  console.log(labsOnly?'Experiment browser checks passed.':'Course browser checks passed.');
}finally{
  preview.kill();
  await browser?.close();
}


