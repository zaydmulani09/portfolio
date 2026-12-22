(() => {
  const { $ } = window.pencil;
  const box = $('#plug');
  const steps = ['Write to a second file, then swap it in', 'Flush the file to the disk', 'Flush the folder to the disk'];
  const states = [
    ['new', 'The new draft', ''],
    ['old', 'The old draft', 'your edits are gone'],
    ['empty', 'An empty file', 'both drafts are gone'],
    ['zero', 'A file full of zeros', 'both drafts are gone'],
  ];
  const all = 'new old empty zero';
  const table = {
    '000': [all, all],
    '001': [all, all],
    '010': [all, 'new'],
    '011': [all, 'new'],
    100: [all, all],
    101: [all, 'new empty zero'],
    110: ['new old', 'new old'],
    111: ['new old', 'new'],
  };
  const el = (tag, cls, ...kids) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    n.append(...kids);
    return n;
  };
  const on = [false, false, false];
  const disk = el('div', 'disk');
  const verdict = el('p', 'why');
  verdict.setAttribute('aria-live', 'polite');

  const show = () => {
    const [before, after] = table[on.map(Number).join('')].map((s) => s.split(' '));
    const list = (title, can, saved) =>
      el(
        'div',
        '',
        el('h3', '', title),
        el(
          'ul',
          '',
          ...states.map(([id, name, bad], i) => {
            const yes = can.includes(id);
            const note = bad && yes && (saved || id !== 'old') ? el('span', 'bad', bad) : '';
            return el('li', yes ? '' : 'no', el('span', `o m${i + 1}${yes ? ' on' : ''}`, el('i', '', 'NOEZ'[i])), el('span', 'vh', yes ? 'Possible: ' : 'Not possible: '), name, note);
          }),
        ),
      );
    disk.replaceChildren(list('Power dies while it saves', before, false), list('Power dies after it says Saved', after, true));
    const broken = before.length > 2;
    const lost = after.length > 1;
    verdict.textContent = broken && lost ? 'The app can say Saved and you can still lose the essay.' : broken ? 'Once it says Saved you are safe, but a power cut a moment earlier can wreck the old draft too.' : lost ? 'You always get a whole draft back. It might be the old one, even though the app said Saved.' : 'This is the safe way. You always have a whole draft, and Saved means saved.';
  };
  const pick = el(
    'fieldset',
    'pick',
    el('legend', '', 'The app will'),
    ...steps.map((t, i) => {
      const input = el('input');
      input.type = 'checkbox';
      input.onchange = () => {
        on[i] = input.checked;
        show();
      };
      return el('label', '', input, el('span', `o m${i * 2}`, el('i', '', String(i + 1))), t);
    }),
  );
  const how = el('a', '', 'unsynced');
  how.href = '/projects/unsynced/';
  box.replaceChildren(el('div', 'toy', pick, el('div', '', disk, verdict)), el('p', 'fine', 'I got these lists by running ', how, ' on all eight ways to save. They show the least that the POSIX rules promise. A real disk often does better.'));
  show();
})();
