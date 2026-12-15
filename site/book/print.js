// Print the same equations, quiz and computed figures as the interactive pages.
// Fixed examples make every reader's answer key refer to the same settings.
import {chapters, leaves} from './catalog.js';

const url = 'https://neovand.github.io/holography/book.html';
const num = n => String(n).padStart(2,'0');
function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function rich(markup, cls) {
  const box = el('div', '', cls);
  box.innerHTML = markup;
  return box;
}
function anchor(text, href) {
  const a = el('a',text);
  a.href = href;
  return a;
}
function diagram(page, w=355, h=236) {
  const canvas = el('canvas');
  const d = 2.5;
  canvas.width = w*d;
  canvas.height = h*d;
  const c = canvas.getContext('2d');
  c.scale(d,d);
  c.fillStyle='#08121e';
  c.fillRect(0,0,w,h);
  page.draw(c,w,h,{yaw:-.53,pitch:.47,...page.camera},page.control.initial);
  return canvas;
}
function sheet(book, label, dest) {
  const section = el('section');
  const header = el('header');
  header.append(el('b','Holography   /   AdS–CFT'),el('span',label));
  const footer = el('footer');
  footer.append(anchor(dest ? 'Explore this model online ↗' : 'Open the playable book ↗',url+(dest || '#index')),
    el('span','Quantum gravity from first principles'),el('b',num(book.childElementCount+1)));
  const body = el('div','','paper-body');
  section.append(header,body,footer);
  book.append(section);
  return body;
}

export function printBook() {
  const book = el('div');
  book.id='paperbook';
  const cover = sheet(book,'The illustrated companion');
  cover.parentNode.className='paper-cover';
  cover.append(el('h1','Quantum gravity from first principles'),
    el('p','Start with a lamp. Follow a photon to the edge of a universe. Ask how much a black hole can hide.'),
    diagram(chapters[2].pages[2],650,330));
  const index = el('div','','paper-list');
  for (const [i, chapter] of chapters.entries()) {
    const a = anchor('',url+'#'+chapter.id+'/1');
    a.append(el('b',num(i+1)),el('span',chapter.title),el('small','p. '+(2+i*4)));
    index.append(a);
  }
  cover.append(index,el('p','Each figure shows one setting of a live model. Use the link on its page to try another. Answers and primary sources begin on page 26.','print-hint'));
  for (const {id, chapter, page, i} of leaves) {
    const body = sheet(book,num(i+1)+'  /  '+chapter.title,id);
    const {control,quiz} = page;
    const intro = el('div','','paper-intro');
    const copy = rich(page.text,'paper-text');
    copy.append(rich(page.equation,'paper-formula'));
    const figure = el('figure');
    figure.append(diagram(page),el('figcaption',page.legend),
      el('p',control.label+' · '+control.format(control.initial),'print-setting'),
      el('p',page.readout(control.initial)));
    intro.append(copy,figure);
    const question=el('aside');
    question.append(el('h3','Your turn   /   Answers on p. '+(26+Math.floor(i/2))),
      el('b',quiz.ask),el('p',quiz.options.map((o,k)=>String.fromCharCode(65+k)+'   '+o).join('      ')));
    body.append(el('h1',page.title),intro,el('h3','The calculation   /   '+page.status),
      rich(page.proof,'paper-proof'),question);
    if (page.proof.length>1100 || page.text.length>730) body.classList.add('long');
  }
  for (let i=0;i<chapters.length;i+=2) {
    const body=sheet(book,'Answers and primary sources');
    body.classList.add('paper-key');
    for (const [j,chapter] of chapters.slice(i,i+2).entries()) {
      const n=i+j;
      const part=el('div');
      part.append(el('h2',num(n+1)+'  /  '+chapter.title));
      for (const [k,{quiz}] of chapter.pages.entries()) {
        const answer=el('p');
        answer.append(el('b','p. '+(2+n*4+k)+'   ·   '+String.fromCharCode(65+quiz.correct)+'  '),
          quiz.why[quiz.correct]);
        part.append(answer);
      }
      part.append(el('h3','Read further'));
      for (const [title,href] of chapter.sources) part.append(anchor(title+'\u00a0↗',href));
      body.append(part);
    }
  }
  return book;
}
