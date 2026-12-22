(() => {
  const { $, calm } = window.pencil;
  const box = $('#splitter');
  const names = ['Usual settings', 'Usual settings, run again', 'Older CPU instructions', 'Smaller batches', 'Flash attention on', 'Four questions at once', 'Four at once, run again'];
  const topics = ['Windows', 'Pizzas', 'Running', 'Taxes', 'School exits'];
  let data;
  let q = 0;
  let r = 0;
  let timer = 0;

  const el = (tag, cls, ...kids) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    n.append(...kids);
    return n;
  };
  const radios = (name, legend, list, pick) =>
    el(
      'fieldset',
      'pick',
      el('legend', '', legend),
      ...list.map((t, i) => {
        const input = el('input');
        input.type = 'radio';
        input.name = name;
        input.checked = !i;
        input.onchange = () => pick(i);
        return el('label', '', input, el('span', `o m${(i * 3 + 1) % 8}`, el('i', '', name === 'pq' ? String(i + 1) : 'ABCDEFG'[i])), t);
      }),
    );

  const story = el('p', 'story');
  const lines = el('p', 'lines');
  const answer = el('p', 'answer');
  const why = el('p', 'why');
  why.setAttribute('aria-live', 'polite');

  const show = () => {
    clearTimeout(timer);
    const item = data.questions[q];
    const run = item.runs[r];
    const base = item.runs[0].text;
    story.textContent = item.q;
    let at = 0;
    if (run.text === base) at = base.length;
    else {
      while (run.text[at] === base[at]) at++;
      while (at > 0 && /[\w,.']/.test(run.text[at - 1]) && /[\w,.']/.test(run.text[at] || ' ')) at--;
    }
    const same = document.createTextNode(run.text.slice(0, at));
    const rest = run.text.slice(at);
    const fresh = el('span', 'new');
    lines.replaceChildren(same, fresh);
    const grade = () => {
      answer.replaceChildren(
        el('span', '', el('span', `o m2${run.ok ? ' on' : ''}`, el('i', '', 'R')), `Final answer ${run.n}`),
        document.createTextNode(run.ok ? 'Right.' : `Wrong. The key says ${item.key}.`),
      );
      const f = run.fork;
      why.textContent = !r ? 'This is the answer the others are compared with.' : !f ? 'Word for word the same as the first answer.' : `At the split it wrote “${f[0]}”, which it gave a ${f[1]}% chance. Under the usual settings it wrote “${f[2]}” there, with ${f[3] === f[1] ? 'the same chance' : `${f[3]}%`}.`;
    };
    answer.replaceChildren();
    why.textContent = '';
    if (!rest || calm.matches) {
      fresh.textContent = rest;
      return grade();
    }
    const words = rest.match(/\s*\S+/g);
    let i = 0;
    const step = () => {
      fresh.append(words[i++]);
      if (i < words.length) timer = setTimeout(step, Math.max(18, 1400 / words.length));
      else grade();
    };
    timer = setTimeout(step, 260);
  };

  const start = async () => {
    data = await fetch('/data/split.json').then((x) => x.json());
    const left = el('div', '', radios('pq', 'Question', topics, (i) => ((q = i), show())), radios('ps', 'Settings', names, (i) => ((r = i), show())));
    const note = el('p', 'fine', `I picked these five because they split in a way that is easy to follow. Over all ${data.of} math problems and nine runs, ${data.varied} ended with a different number at least once. The model is Qwen3-0.6B in Q4_K_M. The questions are from GSM8K, by OpenAI, under the MIT license. I removed the model's calculator marks.`);
    box.replaceChildren(el('div', 'toy splits', left, el('div', '', story, lines, answer, why)), note);
    show();
  };
  start();
})();
