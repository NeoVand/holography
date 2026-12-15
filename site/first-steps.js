// All readings use the same normalization, including when we compare the
// two boundary conditions. The observations on the first page are synthetic.
export function readings(power) {
  if (![1, 2, 4].includes(power)) throw new RangeError('Choose a power of 1, 2 or 4');
  return [1, 2, 4].map(r => 16 / r ** power);
}

const pages = [
  {
    title: 'Can you predict the next reading?',
    text: 'Imagine a detector that reads 16 units. Move it twice as far from the source and it reads 4. Suppose each doubling multiplies the reading by the same number.',
    prompt: 'Double the distance again. What will it read?',
    attr: 'answer', options: [[0, '0'], [1, '1'], [2, '2']],
    next: 'See the rule',
  },
  {
    title: 'Why a square?',
    text: 'The first doubling leaves 4 ÷ 16 = ¼ of the signal. Why divide by 4 when the distance only doubles? Try squaring the distance factor. Since 2² = 2 × 2 = 4, the numbers fit. A rule that raises distance to a fixed power is called a power law.',
    prompt: 'Let r be 1 at the start. Try each rule. Which gives 4 at r = 2?',
    attr: 'power', options: [[1, '16 / r'], [2, '16 / r²']],
    next: 'Connect to holography',
    more: '<a href="practice.html#powers">Practice with powers →</a>'
  },
  {
    title: 'What can the boundary tell us?',
    text: 'Now put two detectors on the boundary of a space. Ask how strongly their readings vary together. In our model, doubling the distance divides that correlation by 2<sup>Δ</sup> once for each point. We call Δ (delta) the scaling dimension.',
    prompt: 'Try both values of Δ. How much survives one doubling?',
    attr: 'dimension', options: [[1, 'Δ = 1'], [2, 'Δ = 2']],
    more: `<a href="watch.html?part=1&amp;lesson=145&amp;guided=1">Follow the film’s 16 → 1 example in six lessons →</a>
    <details><summary>Where does gravity enter?</summary>
      <p>Measure the same quantity at two points at the same time in the vacuum of a conformal field theory on flat space. For a scalar primary (a quantity with no direction and a definite scaling rule), the correlation scales as 1/r<sup>2Δ</sup>. The exponent is Δ + Δ. Here r measures separation in units of the starting distance. We choose units so the correlation at r = 1 is 16.</p>
      <p>The gravity side describes a free scalar field in four-dimensional anti-de Sitter space. Its mass and the boundary scaling dimension obey Δ(Δ − 3) = m²L² in units where ℏ = c = 1. Here m² is the field’s mass parameter and L is the curvature radius. Both 1 × (1 − 3) and 2 × (2 − 3) give −2. Different boundary conditions select different theories at the same mass.</p>
      <a href="practice.html?mu=-2#dimensions">Explore both solutions →</a>
      <a href="https://arxiv.org/pdf/hep-th/9905104#page=4">Klebanov &amp; Witten, §2 ↗</a>
    </details>`
  }
];

function feedback(step, choice) {
  if (step === 0) {
    if (choice === null) return 'Hint — compare the second reading with the first by dividing.';
    const reply = ['The signal drops by a fraction of what remains.', 'Exactly.', 'Halving would take 16 to 8.'][choice];
    return reply + ' The multiplier is 4 ÷ 16 = ¼. Apply it again to get 4 × ¼ = 1.';
  }
  if (step === 1) return choice === 1
    ? '16 ÷ 2 = 8. That leaves twice the observed signal. Try squaring the distance.'
    : '16 ÷ (2 × 2) = 4. The inverse-square rule fits. Extending it to every distance is an assumption we can test with more readings.';
  return choice === 1
    ? 'Each point contributes ½. Together they give ½ × ½ = ¼. The same square appears again.'
    : 'Each point contributes ¼. Together they give ¼ × ¼ = 1/16. Our reading falls from 16 to 1 in a single doubling.';
}

function mount(root) {
  let step = 0;
  const choices = [null, 2, 1];
  root.innerHTML = `
    <div class="first-copy">
      <p class="first-brow">First lesson <span id="first-count"></span></p>
      <h2 id="first-title" tabindex="-1" aria-describedby="first-count"></h2>
      <p id="first-text"></p>
    </div>
    <figure aria-label="Signal readings" class="first-figure">
      <div class="first-columns"><span>Distance</span><span>Signal in units</span></div>
      <div id="first-bars"></div>
      <figcaption id="first-law"></figcaption>
    </figure>
    <div class="first-task">
      <p id="first-prompt"></p>
      <div role="group" aria-labelledby="first-prompt" id="first-choices"></div>
      <p id="first-feedback" role="status"></p>
      <div class="first-turns"></div>
      <div class="first-more"></div>
    </div>`;
  const get = selector => root.querySelector(selector);
  function update() {
    const choice = choices[step];
    const power = step === 0 ? 2 : step === 1 ? choice : 2 * choice;
    const hidden = step === 0 && choice === null;
    const values = readings(power);
    get('#first-bars').innerHTML = values.map((value, i) => {
      const unknown = hidden && i === 2;
      const text = unknown ? '?' : value < 1 ? '1/' + (1 / value) : value;
      return `<div class="first-meter">
        <span>${2 ** i}×</span>
        <span aria-hidden="true" class="first-scale" style="--level:${unknown ? 0 : value / 16 * 100}%"></span>
        <strong>${text}</strong>
      </div>`;
    }).join('');
    get('#first-law').textContent = step === 0
      ? hidden ? 'Two sample readings and your prediction' : 'Each doubling leaves a quarter of the signal.'
      : step === 1 ? choice === 1 ? '16 / r' : '16 / r²'
      : choice === 1 ? '2Δ = 2   ·   16 / r²' : '2Δ = 4   ·   16 / r⁴';
    get('#first-feedback').textContent = feedback(step, choice);
    for (const button of get('#first-choices').children) {
      button.setAttribute('aria-pressed', String(Number(button.value) === choice));
    }
  }
  function show(index) {
    step = index;
    const page = pages[step];
    get('#first-count').textContent = 'Step ' + (step + 1) + ' of ' + pages.length;
    get('#first-title').textContent = page.title;
    get('#first-text').innerHTML = page.text;
    get('#first-prompt').textContent = page.prompt;
    const buttons = get('#first-choices');
    buttons.replaceChildren();
    for (const [value, label] of page.options) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset[page.attr] = button.value = String(value);
      button.textContent = label;
      button.onclick = () => { choices[step] = value; update(); };
      buttons.append(button);
    }
    get('.first-more').innerHTML = page.more || '';
    get('.first-turns').innerHTML =
      (step ? '<button type="button" id="first-back">← Back</button>' : '') +
      (page.next ? `<button type="button" id="first-next">${page.next} →</button>` :
        '<a href="book.html#math/1">Read chapter one →</a><a href="#path">All chapters ↓</a>');
    if (step) get('#first-back').onclick = () => move(step - 1);
    if (page.next) get('#first-next').onclick = () => move(step + 1);
    update();
  }
  function move(index) {
    show(index);
    get('#first-title').focus({preventScroll: true});
    root.scrollIntoView({block: 'start'});
  }
  show(step);
}

if (typeof document !== 'undefined') {
  const start = document.getElementById('start');
  if (start) mount(start);
  const entry = document.getElementById('book-entry');
  if (entry) {
    const updateEntry = () => {
      try {
        const last = localStorage.getItem('holography-book-v1/last');
        entry.textContent = last ? 'Resume the book →' : 'Open the book →';
      } catch { /* Keep the ordinary link if storage is disabled. */ }
    };
    updateEntry();
    window.addEventListener('pageshow', updateEntry);
    window.addEventListener('storage', updateEntry);
  }
}
