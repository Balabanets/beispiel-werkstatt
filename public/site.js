// Ohne dieses Skript funktioniert die Seite auch: die Teile des Autos sind gewöhnliche Links.
const drawing = document.querySelector('.drawing');
const parts = [...document.querySelectorAll('.parts a')];

async function choose(link, focus) {
  document.body.classList.add('busy');
  try {
    const r = await fetch(`/auftrag?leistung=${link.dataset.id}`);
    if (!r.ok) throw new Error(r.status);
    document.querySelector('#auftrag').outerHTML = await r.text();
    parts.forEach((a) => a === link ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    drawing.dataset.active = link.dataset.part;
    history.replaceState(null, '', `/?leistung=${link.dataset.id}`);
    const order = document.querySelector('#auftrag');
    if (focus) order.querySelector('h2').focus({ preventScroll: true });
    if (order.getBoundingClientRect().top > innerHeight - 200) order.scrollIntoView({ block: 'end' });
  } catch {
    location.href = link.href;
  } finally {
    document.body.classList.remove('busy');
  }
}
drawing?.addEventListener('click', (e) => {
  const link = e.target.closest('.parts a') ?? parts.find((a) => a.dataset.part === e.target.closest('[data-teil]')?.dataset.teil);
  if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  choose(link, e.detail === 0); // Tastatur: weiter zum Ergebnis
});

const chat = document.querySelector('#chat');
if (chat) {
  const [open, panel, log, form] = ['.open', '.panel', '.log', 'form'].map((s) => chat.querySelector(s));
  const text = form.querySelector('textarea');
  const messages = [];
  const show = (on) => {
    chat.classList.toggle('on', on);
    panel.hidden = !on;
    open.setAttribute('aria-expanded', on);
    (on ? text : open).focus();
  };
  const say = (who, content) => {
    const box = document.createElement('div');
    box.className = who;
    const p = document.createElement('p');
    p.textContent = content;
    box.append(p);
    log.append(box);
    log.scrollTop = log.scrollHeight;
    return box;
  };
  async function send(question) {
    log.querySelector('.ideas')?.remove();
    say('me', question);
    messages.push({ role: 'user', content: question });
    const box = say('bot', 'Einen Moment …');
    form.querySelector('button').disabled = true;
    try {
      const r = await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: messages.slice(-8) }) });
      if (!r.ok) throw r.status;
      const { text: answer, slots } = await r.json();
      messages.push({ role: 'assistant', content: answer });
      box.firstChild.textContent = answer;
      if (slots.length) {
        const list = document.createElement('ul');
        for (const s of slots) {
          const a = Object.assign(document.createElement('a'), { className: 'btn', href: s.href, textContent: s.label });
          list.append(document.createElement('li'));
          list.lastChild.append(a);
        }
        box.append(list);
      }
    } catch (status) {
      messages.pop();
      box.firstChild.textContent = `${status === 429 ? 'Das waren viele Fragen auf einmal.' : 'Das hat nicht geklappt.'} Rufen Sie uns bitte an: ${document.querySelector('.call a').textContent}.`;
    }
    form.querySelector('button').disabled = false;
    log.scrollTop = box.offsetTop - log.offsetTop - 60;
  }
  open.addEventListener('click', () => show(true));
  panel.querySelector('.close').addEventListener('click', () => show(false));
  panel.addEventListener('keydown', (e) => e.key === 'Escape' && show(false));
  log.addEventListener('click', (e) => e.target.closest('.ideas button') && send(e.target.textContent));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!text.value.trim() || form.querySelector('button').disabled) return;
    send(text.value.trim());
    text.value = '';
  });
  text.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      form.requestSubmit();
    }
  });
}
