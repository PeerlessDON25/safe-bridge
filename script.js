(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
// All state lives in memory only. Nothing is stored or sent.
const S = { consent: false, qi: 0, ans: [], level: null, referrals: [], chatStarted: false, locked: false, checked: false };

/* ---------- Router ---------- */
const VIEWS = ['home', 'checkin', 'chat', 'support', 'followup'];
function route() {
  const id = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home';
  VIEWS.forEach(v => $('#' + v).hidden = v !== id);
  $$('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === id));
  const idx = VIEWS.indexOf(id);
  $$('.journey li').forEach((li, i) => { li.classList.toggle('on', i === idx); li.classList.toggle('done', i < idx); });
  if (id === 'chat') startChat();
  if (id === 'followup') renderRefs();
  window.scrollTo(0, 0);
  $('#main').focus({ preventScroll: true });
}
addEventListener('hashchange', route);

/* ---------- Dialogs ---------- */
$('#sosBtn').onclick = () => $('#sosDlg').showModal();
const go = h => { location.hash = h; };

/* ---------- Check-in ---------- */
const QS = [
  ['How have you been feeling lately?', ['Mostly okay', 'Up and down', 'Struggling most days']],
  ['How has your sleep been?', ['Fine', 'Some trouble', 'Hardly sleeping']],
  ['How heavy do study, work or money worries feel?', ['Manageable', 'Heavy at times', 'Overwhelming']],
  ['Do you have people you can talk to?', ['Yes', 'One or two', 'No one']],
  ['Are you having thoughts of harming yourself or someone else, or do you feel unsafe right now?', ['No', 'Not sure / prefer not to say', 'Yes']]
];
$('#consentForm').onsubmit = e => {
  e.preventDefault(); S.consent = true; S.qi = 0; S.ans = [];
  $('#consentBox').hidden = true; $('#resultBox').hidden = true; $('#quizBox').hidden = false; showQ();
};
function showQ() {
  const [q, opts] = QS[S.qi];
  $('#qProgress').textContent = `Question ${S.qi + 1} of ${QS.length}. You can skip nothing, but you can go back.`;
  $('#qText').textContent = q;
  $('#qOpts').innerHTML = opts.map((o, i) => `<label><input type="radio" name="q" value="${i}" ${S.ans[S.qi] === i ? 'checked' : ''} required> ${o}</label>`).join('');
  $('#qNext').textContent = S.qi === QS.length - 1 ? 'See my options' : 'Next';
  $('#qBack').hidden = S.qi === 0;
  $('#qOpts input').focus();
}
$('#qBack').onclick = () => { S.qi--; showQ(); };
$('#quizForm').onsubmit = e => {
  e.preventDefault();
  S.ans[S.qi] = +$('input[name=q]:checked').value;
  if (S.qi < QS.length - 1) { S.qi++; showQ(); } else result();
};
function result() {
  const score = S.ans.slice(0, 4).reduce((a, b) => a + b, 0), risk = S.ans[4];
  let r;
  if (risk === 2) r = { cls: 'emergency', t: 'Please get a human now', code: 'E', lvl: 'emergency',
    p: 'You told us you may be unsafe. The automated chat stops here. A human on-call responder should take over, and emergency services or the nearest hospital can help right away.' };
  else if (risk === 1 || score >= 7) r = { cls: 'urgent', t: 'A person should hear from you soon', code: 'B / D', lvl: 'urgent',
    p: 'Things sound heavy. A Peer Navigator would arrange a warm handoff to a counsellor or clinic, with a call-back target of 24 hours. Prompt human attention is the safest next step.' };
  else if (score >= 4) r = { cls: '', t: 'Talking to someone could help', code: 'B', lvl: 'early',
    p: 'Distress may be building but is not urgent. You could chat with a Peer Navigator and be linked to a counsellor or community programme.' };
  else r = { cls: '', t: 'Self-help is a good place to start', code: 'A', lvl: 'self',
    p: 'You seem to be coping. Browse tips and information, and re-enter any time. A Navigator is available on request.' };
  S.level = r.lvl;
  const b = $('#resultBox'); $('#quizBox').hidden = true; b.hidden = false;
  b.innerHTML = `<div class="result ${r.cls}"><h2>${r.t}</h2><p>${r.p}</p><p class="note">Suggested route: trajectory ${r.code}. This is a guide to the next step, not a diagnosis.</p></div>
  <div class="row">${r.lvl === 'emergency' ? '<button class="btn primary" id="rSos" type="button">Get a human now</button>' : '<a class="btn primary" href="#chat">Continue to guided support</a>'}
  <a class="btn ghost" href="#support">Find human support</a><button class="btn ghost" id="rAgain" type="button">Start over</button></div>`;
  $('#rAgain').onclick = () => { $('#resultBox').hidden = true; $('#quizBox').hidden = false; S.qi = 0; S.ans = []; showQ(); };
  if ($('#rSos')) { $('#rSos').onclick = () => $('#sosDlg').showModal(); $('#sosDlg').showModal(); lockChat(); }
}

/* ---------- Chat (scripted demo) ---------- */
const CRISIS = /suicide|kill myself|end my life|harm myself|hurt myself|want to die|being abused|hurting me|unsafe|help now|overdose/i;
const TIPS = {
  stress: ['That sounds like a lot to carry. Many young people feel this way, and it’s okay to say so.\n\nA few ideas people find helpful: write down what is in your control and what isn’t, take a short walk, or break one task into a 10-minute step.', ['Try a breathing exercise', 'Talk to a person', 'Find support near me']],
  sleep: ['Poor sleep is really common when life is stressful.\n\nSome general ideas: keep a regular wake-up time, put your phone away 30 minutes before bed, and write tomorrow’s worries on paper so your mind can rest.\n\nIf it keeps going, a clinic or GP can look at it properly.', ['Try a breathing exercise', 'Find support near me']],
  low: ['Thank you for sharing that. Feeling low is not a weakness, and you don’t have to handle it alone.\n\nSmall steps can help: message someone you trust, get some daylight, eat something. If it stays heavy, speaking to a person is a good next step.', ['Talk to a person', 'Try a grounding exercise', 'Find support near me']],
  breathe: ['Let’s slow down together:\n1. Breathe in through your nose.\n2. Hold for some time.\n3. Breathe out slowly after.\nRepeat five times. Stop if you feel dizzy.', ['I feel a bit calmer', 'Talk to a person']],
  ground: ['A grounding exercise: name 5 things you can see, 4 you can touch, 3 you can hear, 2 you can smell and 1 you can taste.', ['I feel a bit calmer', 'Talk to a person']],
  person: ['Of course. In the real service, a Peer Navigator would call you back within 24 hours and make a warm handoff so you never retell your story.\n\nIn this demo, you can try the referral step.', ['Find support near me', 'Back to start']],
  find: ['I can show you counsellors, community programmes, clinics and specialists. A Navigator helps match language and access needs.', ['Open Find support', 'Back to start']],
  calmer: ['I’m glad. Would you like a check-in later to see how you’re doing? It’s your choice.', ['Set up follow-up', 'Back to start']],
  start: ['Hi, I’m the Safe Bridge demo assistant. I use pre-written replies, can’t diagnose, and can’t replace a person. What’s on your mind?', ['I’m feeling stressed', 'I can’t sleep', 'I feel low', 'Talk to a person', 'Find support near me']]
};
const MAP = { 'I’m feeling stressed': 'stress', 'I can’t sleep': 'sleep', 'I feel low': 'low', 'Try a breathing exercise': 'breathe', 'Try a grounding exercise': 'ground', 'Talk to a person': 'person', 'Find support near me': 'find', 'I feel a bit calmer': 'calmer', 'Back to start': 'start' };
function add(text, cls) { const d = document.createElement('div'); d.className = 'msg ' + cls; d.textContent = text; $('#log').append(d); $('#log').scrollTop = 1e6; }
function quick(list) {
  $('#quick').replaceChildren(...(S.locked ? [] : list.map(t => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = t; b.onclick = () => handle(t); return b; })));
}
function reply(key) { const [t, q] = TIPS[key]; setTimeout(() => { add(t, 'bot'); quick(q); }, 450); }
function startChat() {
  if (S.chatStarted) return; S.chatStarted = true;
  add('You’re chatting with a scripted example, not a real AI or clinician.', 'sys');
  if (S.level === 'emergency') return lockChat();
  reply('start');
}
function lockChat() {
  S.locked = true; $('#msg').disabled = true; $('#chatForm button').disabled = true; quick([]);
  if (S.chatStarted && !$('.msg.sys.stop')) { add('Automated chat paused. A human responder should take over now. Use “Need help now?” above. (Demo: no one is actually contacted.)', 'sys stop'); $('#log').lastChild.className = 'msg sys stop'; }
}
function handle(text) {
  if (S.locked) return;
  add(text, 'me');
  if (CRISIS.test(text)) { $('#sosDlg').showModal(); return lockChat(); }
  if (text === 'Open Find support') return go('support');
  if (text === 'Set up follow-up') return go('followup');
  const k = MAP[text];
  if (k) return reply(k);
  const l = text.toLowerCase();
  const m = /stress|exam|money|work|anxiety|worry|pressure/.test(l) ? 'stress' : /sleep|tired|insomnia/.test(l) ? 'sleep' : /sad|low|down|lonely|alone|empty/.test(l) ? 'low' : /person|counsel|talk|human/.test(l) ? 'person' : null;
  if (m) return reply(m);
  setTimeout(() => { add('Thanks for telling me. I only have a few sample topics, so I can’t respond to that properly. A real person can.', 'bot'); quick(['I’m feeling stressed', 'I can’t sleep', 'I feel low', 'Talk to a person']); }, 450);
}
$('#chatForm').onsubmit = e => { e.preventDefault(); const v = $('#msg').value.trim(); if (v) { $('#msg').value = ''; handle(v); } };

/* ---------- Find support ---------- */
const PROV = [
  ['University Counselling Centre (sample)', 'Level One', 'university', 'Free, confidential counselling for students.', 'English, Shona'],
  ['Campus Peer Support Circle (sample)', 'Level One', 'community', 'Trained peers, group sessions and listening.', 'English, Shona, Ndebele'],
  ['Neighbourhood Wellbeing Programme (sample)', 'Level One', 'community', 'Community-based talk sessions near you.', 'Shona, Ndebele'],
  ['Suburb Health Clinic (sample)', 'Level Two', 'clinic', 'Primary care nurse review and medical questions.', 'English, Shona'],
  ['Family Practice (sample)', 'Level Two', 'General Practitioner', 'Appointments.', 'English'],
  ['Specialist Mental Health Service (sample)', 'Level Three', 'specialist', 'Psychologists and psychiatrists, by step-up referral.', 'English']
];
const FILT = [['all', 'All'], ['university', 'University counsellors'], ['community', 'Community programmes'], ['clinic', 'Clinics'], ['General Practitioner', 'General Practitioners'], ['specialist', 'Specialists']];
let filt = 'all';
function renderProv() {
  $('#chips').replaceChildren(...FILT.map(([k, n]) => { const b = document.createElement('button'); b.className = 'chip'; b.type = 'button'; b.textContent = n; b.setAttribute('aria-pressed', k === filt); b.onclick = () => { filt = k; renderProv(); }; return b; }));
  $('#providers').replaceChildren(...PROV.map((p, i) => ({ p, i })).filter(({ p }) => filt === 'all' || p[2] === filt).map(({ p, i }) => {
    const a = document.createElement('article'); a.className = 'card prov';
    a.innerHTML = `<span class="tag">${p[1]}</span><h3></h3><p></p><p class="note">Languages: ${p[4]}</p><button class="btn small" type="button">Request referral (simulated)</button>`;
    $('h3', a).textContent = p[0]; $('p', a).textContent = p[3];
    $('button', a).onclick = () => openRef(i); return a;
  }));
}
let refIdx = null;
function openRef(i) { refIdx = i; $('#refFor').textContent = 'Provider: ' + PROV[i][0]; $('#refDlg').showModal(); }
$('#refCancel').onclick = () => $('#refDlg').close();
$('#refForm').onsubmit = e => {
  e.preventDefault();
  S.referrals.push({ name: PROV[refIdx][0], level: PROV[refIdx][1], lang: $('#rLang').value, how: $('#rHow').value, step: 0 });
  $('#refDlg').close(); e.target.reset(); go('followup');
};

/* ---------- Follow-up ---------- */
const STEPS = ['Request sent', 'Navigator reviewing (24-hour call-back target)', 'Provider matched by language and access needs', 'Appointment confirmed', 'First contact complete, check-in due'];
function renderRefs() {
  const box = $('#refs');
  if (!S.referrals.length) { box.innerHTML = '<p>No referrals yet. <a href="#support">Find support</a> and send a simulated request to see it tracked here.</p>'; return; }
  box.replaceChildren(...S.referrals.map((r, i) => {
    const d = document.createElement('div'); d.className = 'track';
    d.innerHTML = `<h3></h3><p class="note">${r.level} · ${r.lang} · contact by ${r.how} · simulated</p><ol class="steps">${STEPS.map((s, j) => `<li class="${j < r.step ? 'done' : j === r.step ? 'now' : ''}">${s}</li>`).join('')}</ol>`;
    $('h3', d).textContent = r.name;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn small'; b.textContent = r.step >= STEPS.length - 1 ? 'Completed' : 'Advance demo status';
    b.disabled = r.step >= STEPS.length - 1; b.style.background = 'var(--turq)';
    b.onclick = () => { r.step++; renderRefs(); }; d.append(b); return d;
  }));
}
$('#previewCheck').onclick = () => {
  const on = $('#f72').checked || $('#f2w').checked, p = $('#checkPrev'); p.hidden = false;
  if (!on) { p.textContent = 'Follow-up is off. Turn on a check-in above if you’d like one. It’s always your choice.'; return; }
  p.innerHTML = '<p><b>Safe Bridge</b> (sample message)<br>Hi, checking in as you asked. How are you doing now? Reply 1 Better, 2 Same, 3 Worse, 4 Please call me.</p><div class="row"></div><p class="note" id="chkOut"></p>';
  ['Better', 'Same', 'Worse', 'Please call me'].forEach(t => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = t;
    b.onclick = () => { $('#chkOut').textContent = t === 'Better' ? 'Great. Your answer would shape service improvements with the Youth Design Council.' : 'A Navigator would reach out. Worse or call-me replies go to a human, never an automated reply.'; };
    $('.row', p).append(b);
  });
};
$('#resetDemo').onclick = () => { S.referrals = []; $('#f72').checked = $('#f2w').checked = false; $('#checkPrev').hidden = true; renderRefs(); };

/* ---------- USSD simulation ---------- */
const U = { main: ['Safe Bridge\n1. Tips for stress\n2. Talk to someone\n3. Find a service\n4. Emergency help', { 1: 'tips', 2: 'talk', 3: 'find', 4: 'sos' }],
  tips: ['Tip: breathe in, hold, breathe out. Repeat 5 times.\n0. Back', { 0: 'main' }],
  talk: ['A Peer Navigator will call you within 24 hours (demo).\n0. Back', { 0: 'main' }],
  find: ['1. Counselling\n2. Clinic\n0. Back', { 0: 'main', 1: 'cnsl', 2: 'clin' }],
  cnsl: ['Sample counselling options near you would be listed here.\n0. Back', { 0: 'find' }],
  clin: ['Sample clinic options near you would be listed here.\n0. Back', { 0: 'find' }],
  sos: ['If in danger, call your local emergency services. A human responder would be alerted.\n0. Back', { 0: 'main' }] };
function ussd(k) {
  $('#ussd').textContent = U[k][0];
  $('#ussdKeys').replaceChildren(...Object.keys(U[k][1]).map(n => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = n; b.onclick = () => ussd(U[k][1][n]); return b; }));
}
$$('[data-modal=ussd]').forEach(b => b.onclick = () => { ussd('main'); $('#ussdDlg').showModal(); });

renderProv(); route();
})();
