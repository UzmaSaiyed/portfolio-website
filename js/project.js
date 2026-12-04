/* Fills project.html from SITE.projects using ?id=… (runs before main.js). */
(function () {
  const $ = (s) => document.querySelector(s);
  const P = SITE.projects;
  const id = new URLSearchParams(location.search).get('id');
  let i = P.findIndex((p) => p.id === id);
  if (i < 0) i = 0;
  const p = P[i];
  const next = P[(i + 1) % P.length];
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

  document.title = p.name + ' | Uzma Saiyed';
  $('#cNum').textContent = String(i + 1).padStart(2, '0') + ' / ' + String(P.length).padStart(2, '0');
  $('#cDate').textContent = p.date;
  $('#cTitle').innerHTML = '';
  $('#cTitle').append(p.headline[0], document.createElement('br'), el('em', '', p.headline[1]));
  $('#cLede').textContent = p.summary;
  $('#cGithub').href = p.github;
  [p.name, p.kind, p.status].forEach((t) => $('#cMeta').append(el('span', '', t)));

  Px.renderScreen($('#cScreen'), p);

  p.stats.forEach((s) => {
    const card = el('article', 'stat reveal');
    const num = el('p', 'stat__num');
    const n = el('span', '', '0');
    n.dataset.count = s.value;
    num.append(s.prefix || '', n, s.suffix || '');
    card.append(num, el('p', 'stat__label', s.label), el('p', 'stat__note', s.note));
    $('#cStats').append(card);
  });

  $('#cProblem').textContent = p.problem;
  p.steps.forEach((s) => {
    const li = el('li', 'reveal');
    li.append(el('h3', '', s.t), el('p', '', s.d));
    $('#cSteps').append(li);
  });
  $('#cDecisionT').textContent = p.decision.title;
  $('#cDecisionB').textContent = p.decision.body;
  p.stack.forEach((t) => $('#cStack').append(el('span', '', t)));

  const nx = $('#cNext');
  nx.href = 'project.html?id=' + next.id;
  nx.dataset.project = next.id;
  $('#cNextName').textContent = next.short;
})();
