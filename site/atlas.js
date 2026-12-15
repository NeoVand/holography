import {mountInterval} from './thermal.js';
import {pages,routes,experiments,chapterKey} from './atlas-data.js';

const make = (tag,text,cls) => {
  const el=document.createElement(tag);
  if(text)el.textContent=text;
  if(cls)el.className=cls;
  return el;
};
const link=(text,href,cls)=>{const a=make('a',text,cls);a.href=href;return a};
const chapters=new Map(window.CATALOG.flatMap(part=>part.chapters.map(ch=>[chapterKey(part.part,ch.id),ch])));
const nav=document.getElementById('routeNav'), root=document.getElementById('routes');
for(const route of routes){
  const a=link(route.title,'#'+route.id,'route-link');
  a.dataset.color=route.color;nav.append(a);
  const section=make('section',null,'route');section.id=route.id;section.dataset.color=route.color;
  const overview=make('div',null,'route-overview');
  overview.append(make('h2',route.title),make('p',route.question,'route-question'),make('p',route.description,'route-description'),
    link('Open playable chapter →','book.html#'+route.id+'/1','back'));
  const list=make('ol',null,'route-list');
  for(const [part,id,demos,note] of route.rows){
    const ch=chapters.get(chapterKey(part,id));
    if(!ch)throw new Error('Unknown atlas chapter: '+chapterKey(part,id));
    const row=make('li',null,'chapter-row');
    const film=make('div',null,'chapter-film');
    film.append(make('span',`Part ${part===1?'I':'II'} · ${String(id).padStart(2,'0')}`,'chapter-kicker'),link(ch.title,`watch.html?part=${part}&chapter=${id}`,'chapter-title'),make('p',ch.question,'chapter-question'));
    const page=pages[part][id];
    film.append(link('Read p. '+page,'Holography-and-AdS-CFT.pdf#page='+page,'reading-link'));
    const hands=make('div',null,'chapter-hands');
    if(demos.length){
      hands.append(make('span','Try it','chapter-kicker'));
      const links=make('div',null,'demo-links');
      for(const demo of demos){const [label,href]=experiments[demo];links.append(link(label+(demo==='btz'?' ↑':' ↗'),href));}
      hands.append(links);
    }else hands.append(make('span','Film and textbook','missing'));
    hands.append(make('p',note,'chapter-note'));
    row.append(film,hands);list.append(row);
  }
  section.append(overview,list);root.append(section);
}
mountInterval();
document.getElementById('thermal-interval').hidden=false;
