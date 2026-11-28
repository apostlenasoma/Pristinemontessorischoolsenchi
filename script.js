const API_URL = 'https://script.google.com/macros/s/AKfycbxYMLso9DhVEu82XR1iCTcgkZdeX4kOeUJlg_fo-MNHLak1jlXRmcNERUkP0q-GpixjGg/exec';
const PAYSTACK_KEY = 'pk_test_your_public_key_here';
const SESSION_KEY = 'pms_portal_session';

let T = '', CF = {}, R = [], L = {}, U = {}, RR = [], RL = {}, UL = [], ARM = '', DIRTY = false, SHOWN = false, MODE = '', SK = [], SKI = {};
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fill = (id, a) => { $(id).innerHTML = (a || []).map(x => '<option>' + esc(x) + '</option>').join(''); };
const SKN = ['Punctuality & Neatness', 'Politeness & Respect', 'Honesty & Truthfulness', 'Relationship with Peers', 'Sharing & Cooperation', 'Attitude to Learning', 'Handwriting & Neatness', 'Drawing & Colouring', 'Sports & Physical Games', 'Musical Skills'];
const RATS = [['', '- select -'], ['5', '5 - Excellent'], ['4', '4 - Good'], ['3', '3 - Satisfactory'], ['2', '2 - Needs Imp.'], ['1', '1 - Poor']];
const ROPTS = RATS.map(x => '<option value="' + x[0] + '">' + x[1] + '</option>').join('');

window.addEventListener('error', e => {
  if ($('lerr')) $('lerr').textContent = 'Page error: ' + e.message;
});

async function apiPost(payload) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload)
  });
  const json = await res.json();
  if (!json.ok) throw new Error(json.error || 'Request failed.');
  return json.data;
}

async function apiGet(params) {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(API_URL + '?' + qs);
  const json = await res.json();
  if (!json.ok) throw new Error(json.error || 'Request failed.');
  return json.data;
}

async function doLogin() {
  $('lerr').textContent = 'Please wait...';
  try {
    const r = await apiPost({ action: 'login', username: $('u').value, password: $('p').value });
    localStorage.setItem(SESSION_KEY, JSON.stringify(r));
    $('p').value = '';
    $('lerr').textContent = '';
    window.location.href = 'dashboard.html';
  } catch (e) {
    $('lerr').textContent = e.message;
  }
}

function initDashboard() {
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) {
    window.location.href = 'index.html';
    return;
  }
  const r = JSON.parse(raw);
  T = r.token;
  CF = r.cfg || {};
  U = r.user || {};

  $('who').textContent = (U.name || U.username) + ' (' + U.role + ') | ' + (CF.session || '');

  if (U.role === 'Student') {
    $('staffControls').style.display = 'none';
    $('studentControls').style.display = 'block';
    $('feeBox').style.display = 'block';
    if ($('fname')) $('fname').value = U.name || '';
    if ($('sterm') && CF.terms) {
      $('sterm').innerHTML = CF.terms.map(t => '<option>' + esc(t) + '</option>').join('');
    }
    viewMyCard();
    loadStudentFee();
    loadStudentCbtExams();
    return;
  }

  $('studentControls').style.display = 'none';
  $('feeBox').style.display = 'none';
  $('staffControls').style.display = 'block';
  if ($('adminBox')) {
    $('adminBox').style.display = U.role === 'Admin' ? 'block' : 'none';
  }

  const classes = Array.isArray(U.classes) && U.classes.length && U.role !== 'Admin'
    ? U.classes
    : (CF.classes || []);
  if ($('cls')) {
    $('cls').innerHTML = classes.map(c => '<option>' + esc(c) + '</option>').join('');
  }
  if ($('term') && CF.terms) {
    $('term').innerHTML = CF.terms.map(t => '<option>' + esc(t) + '</option>').join('');
  }
  if ($('ucls') && CF.classes) {
    $('ucls').innerHTML = CF.classes.map(c =>
      '<label><input type="checkbox" class="ucls_cb" value="' + esc(c) + '"> ' + esc(c) + '</label>'
    ).join(' ');
  }

  if (typeof loadSubjects === 'function' && $('cls') && $('cls').value) {
    loadSubjects(true);
  }
}

let STUDENT_FEE_CLASS = '';

async function loadStudentFee() {
  if (U.role !== 'Student') return;
  const term = $('sterm') ? $('sterm').value : (CF.terms && CF.terms[0]) || '';
  const cls = (U.classes && U.classes[0]) || '';
  STUDENT_FEE_CLASS = cls;
  if ($('ffeeInfo')) $('ffeeInfo').textContent = 'Loading fee for ' + (cls || 'your class') + '...';
  if ($('famt')) $('famt').value = '';
  try {
    const info = await apiGet({ action: 'getStudentFee', token: T, cls, term });
    STUDENT_FEE_CLASS = info.cls || cls;
    if ($('ffeeInfo')) {
      $('ffeeInfo').textContent = 'Class: ' + (STUDENT_FEE_CLASS || '-') + ' | Term: ' + term + ' | Fee: ' + info.displayFee;
    }
    if ($('famt')) {
      $('famt').value = info.amountNaira > 0 ? info.amountNaira : '';
    }
  } catch (e) {
    if ($('ffeeInfo')) $('ffeeInfo').textContent = 'Could not load fee: ' + e.message;
  }
}

async function viewMyCard() {
  const term = $('sterm').value;
  const cls = (U.classes && U.classes[0]) || '';
  const adm = U.adm || U.username;
  $('msg').textContent = 'Loading report card...';
  try {
    const h = await apiGet({ action: 'viewReport', token: T, cls, term, adm });
    $('card').innerHTML = '<div class="noprint" style="display:flex;gap:8px;margin-bottom:8px"><button type="button" class="sm" onclick="window.print()">Print</button></div>' + h;
    $('msg').textContent = '';
  } catch (e) {
    $('card').innerHTML = '';
    $('msg').textContent = e.message;
  }
}

function payFees() {
  const payerName = $('fname').value.trim();
  const email = $('femail').value.trim();
  const feeClass = STUDENT_FEE_CLASS || (U.classes && U.classes[0]) || '';
  const amountNaira = Number($('famt').value);
  if (!payerName || !email || !amountNaira || amountNaira <= 0) {
    $('pmsg').textContent = 'Enter payer name, email, and a valid fee amount.';
    return;
  }
  if (typeof PaystackPop === 'undefined') {
    $('pmsg').textContent = 'Paystack script could not load. Check your connection.';
    return;
  }
  $('pmsg').textContent = 'Opening Paystack...';
  const popup = new PaystackPop();
  popup.newTransaction({
    key: PAYSTACK_KEY,
    email,
    amount: Math.round(amountNaira * 100),
    currency: 'NGN',
    metadata: {
      custom_fields: [
        { display_name: 'Student / Payer', variable_name: 'payer_name', value: payerName },
        { display_name: 'Admission No.', variable_name: 'adm_no', value: U.adm || U.username || '' },
        { display_name: 'Class Level', variable_name: 'class_level', value: feeClass }
      ]
    },
    onSuccess: async tx => {
      $('pmsg').textContent = 'Payment successful (' + tx.reference + '). Recording receipt...';
      try {
        const m = await apiPost({
          action: 'recordPayment',
          token: T,
          payment: { reference: tx.reference, adm: U.adm || U.username || '', payerName, email, feeClass, amountNaira }
        });
        $('pmsg').textContent = 'Paid ₦' + amountNaira.toLocaleString() + ' | Ref: ' + tx.reference + ' — ' + m;
      } catch (e) {
        $('pmsg').textContent = 'Paid (' + tx.reference + '), note: ' + e.message;
      }
    },
    onCancel: () => { $('pmsg').textContent = 'Payment cancelled.'; },
    onError: err => { $('pmsg').textContent = 'Payment error: ' + err.message; }
  });
}

async function loadSubjects(auto) {
  if (auto) clearAreas();
  $('sub').innerHTML = '<option>Loading subjects...</option>';
  try {
    const a = await apiGet({ action: 'getSubjects', token: T, cls: $('cls').value });
    fill('sub', a);
    if (auto) loadStudents();
  } catch (e) {
    $('msg').textContent = e.message;
  }
}

function guard() {
  if (DIRTY) { $('msg').textContent = 'You have unsaved changes. Click Save first.'; return true; }
  return false;
}

function changed(which) {
  if (DIRTY) {
    $('cls').value = L.cls; $('sub').value = L.sub; $('term').value = L.term;
    $('msg').textContent = 'You have unsaved changes. Click Save first, then change the selection.';
    return;
  }
  if (which === 'cls') {
    loadSubjects(SHOWN);
    if (MODE === 'skills') loadSkills();
  } else if (MODE === 'scores' && SHOWN) loadStudents();
  else if (MODE === 'skills' && which === 'term') loadSkills();
}

function arm(k, b) {
  if (ARM === k) { ARM = ''; return true; }
  ARM = k; b.textContent = 'Sure?';
  setTimeout(() => { if (ARM === k) { ARM = ''; b.textContent = b.dataset.t; } }, 4000);
  return false;
}

function toggleUsers() {
  const p = $('users'), show = p.style.display === 'none';
  p.style.display = show ? 'block' : 'none';
  if (show) loadUsers();
}

async function loadUsers() {
  try {
    const r = await apiPost({ action: 'listUsers', token: T });
    UL = r;
    $('ulist').innerHTML = '<table><tr><th>Name</th><th>Username</th><th>Classes</th><th></th></tr>' +
      r.map((x, i) => '<tr><td>' + esc(x.name) + '<br><small>' + esc(x.role) + '</small></td><td>' + esc(x.username) +
        '</td><td>' + esc(x.classes) + '</td><td><button type="button" class="sm" data-t="Reset" onclick="resetUser(' + i + ',this)">Reset</button>' +
        '<button type="button" class="sm" style="background:#c0392b" data-t="Delete" onclick="delUser(' + i + ',this)">Delete</button></td></tr>').join('') + '</table>';
  } catch (e) {
    $('umsg').textContent = e.message;
  }
}

function showCred(r, title) {
  $('umsg').innerHTML = '<b>' + esc(title) + '</b><br>Username: <b>' + esc(r.username) + '</b><br>Password: <b>' + esc(r.password) +
    '</b><br><small>Write these down now. The password cannot be shown again.</small>';
}

async function addUserUI() {
  const role = $('urole').value;
  let classes = Array.from(document.querySelectorAll('#ucls input:checked')).map(x => x.value);
  if (role === 'Student' && !classes.length && $('cls').value) classes = [$('cls').value];
  $('umsg').textContent = 'Creating...';
  try {
    const r = await apiPost({
      action: 'createUser',
      token: T,
      name: $('uname').value,
      role,
      classes,
      password: $('upass').value,
      adm: $('uadm').value
    });
    showCred(r, 'Account created');
    $('uname').value = ''; $('uadm').value = ''; $('upass').value = '';
    document.querySelectorAll('#ucls input').forEach(x => { x.checked = false; });
    loadUsers();
  } catch (e) {
    $('umsg').textContent = e.message;
  }
}

async function resetUser(i, b) {
  if (!arm('r' + i, b)) return;
  $('umsg').textContent = 'Resetting...';
  try {
    const r = await apiPost({ action: 'resetPassword', token: T, username: UL[i].username, password: $('rpass').value });
    showCred(r, 'New password for ' + UL[i].name);
    $('rpass').value = '';
    loadUsers();
  } catch (e) {
    $('umsg').textContent = e.message;
  }
}

async function delUser(i, b) {
  if (!arm('d' + i, b)) return;
  try {
    const m = await apiPost({ action: 'removeUser', token: T, username: UL[i].username });
    $('umsg').textContent = m;
    loadUsers();
  } catch (e) {
    $('umsg').textContent = e.message;
  }
}

function clearAreas() {
  $('list').innerHTML = ''; $('saveBox').style.display = 'none';
  $('sk').innerHTML = ''; $('skSave').style.display = 'none';
  $('rep').innerHTML = ''; $('card').innerHTML = '';
  SHOWN = false; DIRTY = false;
}

// =========================================================
// STRICT SCORE ENTRY (1st CA /20, 2nd CA /20, EOB LOCKED /40, ETH /20)
// =========================================================

function enforceMax20_(el, label) {
  if (!el) return true;
  const raw = String(el.value).trim();
  if (raw === '') {
    el.dataset.last = '';
    return true;
  }
  const num = Number(raw);
  if (isNaN(num) || num < 0 || num > 20) {
    const prev = (el.dataset.last !== undefined && el.dataset.last !== '' && Number(el.dataset.last) >= 0 && Number(el.dataset.last) <= 20)
      ? el.dataset.last
      : '';
    el.value = prev;
    el.style.backgroundColor = '#ffd6d6';
    setTimeout(() => { el.style.backgroundColor = ''; }, 700);
    if ($('msg')) {
      $('msg').textContent = 'Rejected: ' + label + ' maximum score is 20 (0–20 only).';
    }
    return false;
  }
  el.dataset.last = raw;
  if ($('msg') && $('msg').textContent.indexOf('Rejected:') === 0) {
    $('msg').textContent = '';
  }
  return true;
}

async function loadStudents() {
  if (typeof guard === 'function' && guard()) return;
  if (typeof clearAreas === 'function') clearAreas();
  MODE = 'scores';

  const selectedCls = $('cls') ? $('cls').value : '';
  const selectedSub = $('sub') ? $('sub').value : '';
  const selectedTerm = $('term') ? $('term').value : '';
  L = { cls: selectedCls, sub: selectedSub, term: selectedTerm };

  if ($('msg')) $('msg').textContent = 'Loading ' + selectedCls + ' (' + selectedSub + ')...';
  try {
    const r = await apiGet({
      action: 'loadClass',
      token: T,
      cls: selectedCls,
      subject: selectedSub,
      term: selectedTerm
    });

    R = Array.isArray(r) ? r : [];
    if (!R.length) {
      if ($('list')) $('list').innerHTML = '<p>No students found for <b>' + esc(selectedCls) + '</b>.</p>';
      if ($('saveBox')) $('saveBox').style.display = 'none';
      SHOWN = true;
      DIRTY = false;
      if ($('msg')) $('msg').textContent = '0 student(s) in ' + selectedCls + ' | ' + selectedSub + ' | ' + selectedTerm;
      return;
    }

    $('list').innerHTML = '<table><tr>' +
      '<th>Student</th>' +
      '<th>1st CA<br>/20</th>' +
      '<th>2nd CA<br>/20</th>' +
      '<th>EOB (CBT)<br>/40</th>' +
      '<th>ETH<br>/20</th>' +
      '<th>Total</th>' +
      '</tr>' +
      R.map((s, i) => {
        const ca1Val = (s.ca1 === undefined || s.ca1 === null) ? '' : s.ca1;
        const ca2Val = (s.ca2 === undefined || s.ca2 === null) ? '' : s.ca2;
        const eobVal = (s.eob === undefined || s.eob === null) ? '' : s.eob;
        const ethVal = (s.eth === undefined || s.eth === null) ? '' : s.eth;
        return '<tr>' +
          '<td>' + esc(s.name || s.adm || '') + '</td>' +
          '<td><input type="number" inputmode="decimal" min="0" max="20" step="any" id="ca1' + i +
            '" value="' + esc(ca1Val) + '" data-last="' + esc(ca1Val) +
            '" oninput="edited(' + i + ',\'ca1\',this)" onchange="edited(' + i + ',\'ca1\',this)" onkeydown="if(event.key===\'-\'||event.key===\'+\'||event.key===\'e\'||event.key===\'E\')event.preventDefault();"></td>' +
          '<td><input type="number" inputmode="decimal" min="0" max="20" step="any" id="ca2' + i +
            '" value="' + esc(ca2Val) + '" data-last="' + esc(ca2Val) +
            '" oninput="edited(' + i + ',\'ca2\',this)" onchange="edited(' + i + ',\'ca2\',this)" onkeydown="if(event.key===\'-\'||event.key===\'+\'||event.key===\'e\'||event.key===\'E\')event.preventDefault();"></td>' +
          '<td><input type="text" id="eob' + i + '" value="' + esc(eobVal) +
            '" placeholder="CBT" readonly disabled tabindex="-1" ' +
            'style="background:#eef2f7;color:#1b365d;font-weight:bold;text-align:center;cursor:not-allowed;border:1px solid #cbd5e1;" ' +
            'title="Locked: Auto-filled from CBT exam (out of 40)"></td>' +
          '<td><input type="number" inputmode="decimal" min="0" max="20" step="any" id="eth' + i +
            '" value="' + esc(ethVal) + '" data-last="' + esc(ethVal) +
            '" oninput="edited(' + i + ',\'eth\',this)" onchange="edited(' + i + ',\'eth\',this)" onkeydown="if(event.key===\'-\'||event.key===\'+\'||event.key===\'e\'||event.key===\'E\')event.preventDefault();"></td>' +
          '<td id="t' + i + '" style="font-weight:bold;"></td>' +
          '</tr>';
      }).join('') + '</table>';

    R.forEach((_, i) => calc(i));
    SHOWN = true;
    DIRTY = false;
    if ($('saveBox')) $('saveBox').style.display = 'block';
    if ($('msg')) $('msg').textContent = R.length + ' student(s) loaded: ' + L.cls + ' | ' + L.sub + ' | ' + L.term;
  } catch (e) {
    if ($('msg')) $('msg').textContent = e.message;
  }
}

function edited(i, k, el) {
  const labels = { ca1: '1st CA', ca2: '2nd CA', eth: 'ETH' };
  const ok = enforceMax20_(el, labels[k] || k);
  if (ok) {
    DIRTY = true;
  }
  calc(i);
}

function calc(i) {
  let total = 0;
  let hasAny = false;

  ['ca1', 'ca2', 'eth'].forEach(k => {
    const el = $(k + i);
    if (!el) return;
    const v = String(el.value).trim();
    if (v !== '' && !isNaN(+v)) {
      total += +v;
      hasAny = true;
    }
  });

  const eobEl = $('eob' + i);
  const eobRaw = eobEl ? String(eobEl.value || '').trim() : '';
  if (eobRaw !== '' && !isNaN(+eobRaw)) {
    total += +eobRaw;
    hasAny = true;
  }

  if ($('t' + i)) $('t' + i).textContent = hasAny ? total : '';
}

async function save() {
  const rows = [];
  for (let i = 0; i < R.length; i++) {
    const s = R[i];
    const ca1El = $('ca1' + i);
    const ca2El = $('ca2' + i);
    const ethEl = $('eth' + i);
    const eobEl = $('eob' + i);

    if (!enforceMax20_(ca1El, '1st CA') || !enforceMax20_(ca2El, '2nd CA') || !enforceMax20_(ethEl, 'ETH')) {
      return;
    }

    rows.push({
      adm: s.adm,
      ca1: ca1El ? String(ca1El.value).trim() : '',
      ca2: ca2El ? String(ca2El.value).trim() : '',
      eob: eobEl ? String(eobEl.value).trim() : '',
      eth: ethEl ? String(ethEl.value).trim() : ''
    });
  }

  if ($('msg')) $('msg').textContent = 'Saving...';
  try {
    const m = await apiPost({
      action: 'saveScores',
      token: T,
      cls: L.cls,
      subject: L.sub,
      term: L.term,
      rows
    });
    DIRTY = false;
    if ($('msg')) $('msg').textContent = m + ' You can now choose the next subject.';
  } catch (e) {
    if ($('msg')) $('msg').textContent = e.message;
  }
}

async function loadSkills() {
  if (guard()) return;
  clearAreas();
  MODE = 'skills';
  L = { cls: $('cls').value, sub: $('sub').value, term: $('term').value };
  $('msg').textContent = 'Loading...';
  try {
    const r = await apiGet({ action: 'loadReportInfo', token: T, cls: L.cls, term: L.term });
    SK = r.rows; SKI = r;
    $('sk').innerHTML = r.rows.map((s, i) =>
      '<div class="card sk" style="padding:10px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;cursor:pointer" onclick="tgl(' + i + ')"><b>' + esc(s.name) + '</b><span class="pill" id="sks' + i + '"></span></div>' +
      '<div id="skb' + i + '" style="display:none">' +
      '<label>Times present' + (r.opened !== '' ? ' (out of ' + r.opened + ')' : '') + '</label>' +
      '<input type="number" inputmode="numeric" min="0" step="1"' + (r.opened !== '' ? ' max="' + r.opened + '"' : '') + ' id="pr' + i + '" oninput="skPresent(' + i + ',this)">' +
      '<label>Set all 10 ratings at once</label><select onchange="setAll(' + i + ',this)">' + ROPTS + '</select>' +
      '<div class="skg">' + SKN.map((n, k) => '<div><label>' + esc(n) + '</label><select id="r' + i + '_' + k + '" onchange="skEdit(' + i + ')">' + ROPTS + '</select></div>').join('') + '</div>' +
      '<label>Class teacher\'s comment (leave empty for an automatic comment)</label><textarea id="ct' + i + '" rows="2" maxlength="300" oninput="skEdit(' + i + ')"></textarea>' +
      '<label>Head teacher\'s comment' + (r.isAdmin ? ' (leave empty for an automatic comment)' : ' (admin only)') + '</label><textarea id="ht' + i + '" rows="2" maxlength="300"' + (r.isAdmin ? '' : ' disabled') + ' oninput="skEdit(' + i + ')"></textarea>' +
      '</div></div>').join('');
    r.rows.forEach((s, i) => {
      $('pr' + i).value = s.present; $('pr' + i).dataset.last = String(s.present);
      s.r.forEach((v, k) => { $('r' + i + '_' + k).value = String(v); });
      $('ct' + i).value = s.ct; $('ht' + i).value = s.ht;
      skStatus(i);
    });
    DIRTY = false;
    $('skSave').style.display = r.rows.length ? 'block' : 'none';
    $('msg').textContent = r.rows.length + ' pupil(s): ' + L.cls + ' | ' + L.term + (r.opened !== '' ? ' | school opened ' + r.opened + ' times' : '') + '. Tap a name to open it.';
  } catch (e) {
    $('msg').textContent = e.message;
  }
}

function tgl(i) { const b = $('skb' + i); b.style.display = b.style.display === 'none' ? 'block' : 'none'; }

function skStatus(i) {
  let n = 0;
  for (let k = 0; k < 10; k++) if ($('r' + i + '_' + k).value !== '') n++;
  const hasP = $('pr' + i).value !== '', done = n === 10 && hasP, p = $('sks' + i);
  p.textContent = done ? 'Complete' : n + '/10 ratings' + (hasP ? '' : ', attendance missing');
  p.className = 'pill' + (done ? ' ok' : '');
}

function skEdit(i) { DIRTY = true; skStatus(i); $('msg').textContent = ''; }

function setAll(i, el) {
  if (el.value === '') return;
  for (let k = 0; k < 10; k++) $('r' + i + '_' + k).value = el.value;
  el.value = '';
  skEdit(i);
}

function skPresent(i, el) {
  const v = el.value, max = SKI.opened;
  if (v !== '' && (isNaN(+v) || +v < 0 || +v !== Math.floor(+v) || (max !== '' && +v > max))) {
    el.value = el.dataset.last || '';
    el.style.background = '#ffd6d6';
    setTimeout(() => { el.style.background = ''; }, 700);
    $('msg').textContent = 'Times present must be a whole number' + (max !== '' ? ' from 0 to ' + max : '') + '.';
  } else {
    el.dataset.last = v;
    skEdit(i);
  }
}

async function saveSkills() {
  const rows = SK.map((s, i) => ({
    adm: s.adm, present: $('pr' + i).value,
    r: Array.from({ length: 10 }, (_, k) => $('r' + i + '_' + k).value),
    ct: $('ct' + i).value, ht: $('ht' + i).value
  }));
  $('msg').textContent = 'Saving...';
  try {
    const m = await apiPost({ action: 'saveReportInfo', token: T, cls: L.cls, term: L.term, rows });
    DIRTY = false;
    $('msg').textContent = m;
  } catch (e) {
    $('msg').textContent = e.message;
  }
}

async function listReports() {
  if (guard()) return;
  clearAreas();
  MODE = 'reports';
  RL = { cls: $('cls').value, term: $('term').value };
  $('msg').textContent = 'Loading report cards...';
  try {
    const r = await apiGet({ action: 'listReports', token: T, cls: RL.cls, term: RL.term });
    RR = r;
    let h = '';
    if (U.role === 'Admin' && r.length) h += '<button type="button" class="green noprint" onclick="pdf(\'\')">Create PDF for whole class</button>';
    h += '<table><tr><th>Student</th><th>Subjects</th><th>Avg</th><th>Pos</th><th></th></tr>' +
      r.map((s, i) => '<tr><td>' + esc(s.name) + '</td><td>' + s.n + '</td><td>' + s.avg + '</td><td>' + (s.pos || '-') +
        '</td><td><button type="button" class="sm" onclick="viewCard(' + i + ')">View</button></td></tr>').join('') + '</table>';
    $('rep').innerHTML = h;
    $('msg').textContent = r.length + ' student(s): ' + RL.cls + ' | ' + RL.term;
  } catch (e) {
    $('msg').textContent = e.message;
  }
}

async function viewCard(i) {
  $('msg').textContent = 'Opening report card...';
  try {
    const h = await apiGet({ action: 'viewReport', token: T, cls: RL.cls, term: RL.term, adm: RR[i].adm });
    let b = '<div class="noprint" style="display:flex;gap:8px;margin-bottom:8px">' +
      '<button type="button" class="sm" onclick="window.print()">Print</button>';
    if (U.role === 'Admin') b += '<button type="button" class="sm green" onclick="pdf(\'' + RR[i].adm.replace(/'/g, "\\'") + '\')">Save PDF</button>';
    b += '</div>';
    $('card').innerHTML = b + h;
    $('msg').textContent = '';
    $('card').scrollIntoView();
  } catch (e) {
    $('msg').textContent = e.message;
  }
}

async function pdf(adm) {
  $('msg').textContent = 'Creating PDF, please wait...';
  try {
    const url = await apiPost({ action: 'makePdf', token: T, cls: RL.cls, term: RL.term, adm });
    $('msg').innerHTML = 'PDF ready: <a href="' + esc(url) + '" target="_blank">Open PDF</a>';
  } catch (e) {
    $('msg').textContent = e.message;
  }
}

async function logout() {
  try {
    if (T) await apiPost({ action: 'logout', token: T });
  } catch (_) {}
  localStorage.removeItem(SESSION_KEY);
  T = ''; R = []; RR = []; UL = []; SK = []; MODE = '';
  window.location.href = 'index.html';
}

document.addEventListener('DOMContentLoaded', () => {
  if ($('who')) initDashboard();
});

// ---------- CBT CLIENT STATE, LIVE COUNTDOWN & AUTO-SUBMIT ----------
let CBT = {
  exams: [],
  attemptId: '',
  subject: '',
  term: '',
  questions: [],
  answers: {},
  idx: 0,
  expiresAtMs: 0,
  timerHandle: null,
  submitting: false
};

function onStudentTermChange() {
  viewMyCard();
  loadStudentFee();
  loadStudentCbtExams();
}

async function loadStudentCbtExams() {
  if (!$('cbtStudentBox')) return;
  const term = $('sterm') ? $('sterm').value : '1st Term';
  try {
    const res = await apiGet({ action: 'listCbtExams', token: T, term: term });
    if (!res.eligible) {
      $('cbtStudentBox').style.display = 'none';
      return;
    }
    $('cbtStudentBox').style.display = 'block';
    CBT.exams = res.exams || [];
    const sel = $('cbtExamSelect');
    if (!CBT.exams.length) {
      sel.innerHTML = '<option value="">No active CBT exams for ' + esc(res.cls) + ' (' + esc(term) + ')</option>';
      $('cbtExamInfo').textContent = 'No active CBT exams right now.';
      $('cbtStartBtn').disabled = true;
      return;
    }
    sel.innerHTML = CBT.exams.map((ex, i) =>
      '<option value="' + i + '">' + esc(ex.subject) + ' (' + ex.question_count + ' Qs • ' + ex.duration_minutes + ' mins) — ' + esc(ex.status) + '</option>'
    ).join('');
    sel.onchange = updateCbtExamInfo_;
    updateCbtExamInfo_();
  } catch (e) {
    $('cbtStudentBox').style.display = 'block';
    $('cbtExamInfo').textContent = e.message;
  }
}

function updateCbtExamInfo_() {
  const i = Number($('cbtExamSelect').value);
  const ex = CBT.exams[i];
  if (!ex) return;
  if (ex.status === 'SUBMITTED') {
    $('cbtExamInfo').textContent = 'Submitted! Score: ' + ex.correct_count + '/60 | EOB: ' + ex.eob_score + '/40';
    $('cbtStartBtn').disabled = true;
    $('cbtStartBtn').textContent = 'Already Submitted';
  } else {
    $('cbtExamInfo').textContent = 'Duration: ' + ex.duration_minutes + ' minutes | 60 Objective Questions (40 Marks EOB)';
    $('cbtStartBtn').disabled = false;
    $('cbtStartBtn').textContent = ex.status === 'IN_PROGRESS' ? 'Resume CBT Exam' : 'Start CBT Exam';
  }
}

async function startCbtUI() {
  const i = Number($('cbtExamSelect').value);
  const ex = CBT.exams[i];
  if (!ex) return;
  $('cbtStartBtn').disabled = true;
  $('cbtExamInfo').textContent = 'Starting exam, please wait...';
  try {
    const data = await apiPost({
      action: 'startCbtExam',
      token: T,
      subject: ex.subject,
      term: ex.term
    });
    CBT.attemptId = data.attempt_id;
    CBT.subject = data.subject;
    CBT.term = data.term;
    CBT.questions = data.questions || [];
    CBT.answers = data.saved_answers || {};
    CBT.idx = 0;
    CBT.expiresAtMs = new Date(data.expires_at).getTime();
    CBT.submitting = false;

    $('cbtLobby').style.display = 'none';
    $('cbtResultBox').style.display = 'none';
    $('cbtRunner').style.display = 'block';
    $('cbtHeaderTitle').textContent = data.class + ' • ' + data.subject + ' (' + data.term + ')';

    renderCbtQuestion_();
    renderCbtPalette_();
    startCbtTimer_();
  } catch (e) {
    $('cbtStartBtn').disabled = false;
    $('cbtExamInfo').textContent = e.message;
  }
}

function startCbtTimer_() {
  if (CBT.timerHandle) clearInterval(CBT.timerHandle);
  const tick = () => {
    const rem = Math.max(0, Math.floor((CBT.expiresAtMs - Date.now()) / 1000));
    const mins = Math.floor(rem / 60);
    const secs = rem % 60;
    $('cbtTimer').textContent = String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
    if (rem <= 0) {
      clearInterval(CBT.timerHandle);
      CBT.timerHandle = null;
      submitCbtNow_(true);
    }
  };
  tick();
  CBT.timerHandle = setInterval(tick, 1000);
}

function renderCbtQuestion_() {
  const q = CBT.questions[CBT.idx];
  if (!q) return;
  const answeredCount = Object.keys(CBT.answers).length;
  $('cbtProgress').textContent = 'Question ' + (CBT.idx + 1) + ' of ' + CBT.questions.length + '  |  Answered: ' + answeredCount + '/' + CBT.questions.length;
  const chosen = CBT.answers[q.question_id] || '';
  const opts = [
    ['A', q.option_a],
    ['B', q.option_b],
    ['C', q.option_c],
    ['D', q.option_d]
  ];
  $('cbtQuestionStage').innerHTML =
    '<p style="font-size:15px;font-weight:bold;margin:0 0 10px;">' + (CBT.idx + 1) + '. ' + esc(q.question_text) + '</p>' +
    opts.map(([letter, text]) =>
      '<label style="display:block;padding:8px;margin:5px 0;border:1px solid #cbd5e1;border-radius:5px;background:' +
      (chosen === letter ? '#dbeafe' : '#fff') + ';cursor:pointer;">' +
      '<input type="radio" name="cbt_opt" value="' + letter + '"' + (chosen === letter ? ' checked' : '') +
      ' onchange="selectCbtOption_(\'' + esc(q.question_id) + '\', \'' + letter + '\')"> ' +
      '<b>' + letter + '.</b> ' + esc(text) + '</label>'
    ).join('');
}

function selectCbtOption_(qid, letter) {
  CBT.answers[qid] = letter;
  renderCbtQuestion_();
  renderCbtPalette_();
}

function cbtNav(delta) {
  const next = CBT.idx + delta;
  if (next >= 0 && next < CBT.questions.length) {
    CBT.idx = next;
    renderCbtQuestion_();
    renderCbtPalette_();
  }
}

function jumpCbt(i) {
  CBT.idx = i;
  renderCbtQuestion_();
  renderCbtPalette_();
}

function renderCbtPalette_() {
  $('cbtPalette').innerHTML = CBT.questions.map((q, i) => {
    const isCurrent = i === CBT.idx;
    const isAnswered = !!CBT.answers[q.question_id];
    const bg = isCurrent ? '#1b365d' : (isAnswered ? '#16a34a' : '#e2e8f0');
    const fg = (isCurrent || isAnswered) ? '#fff' : '#1e293b';
    return '<button type="button" onclick="jumpCbt(' + i + ')" style="padding:5px 0;font-size:12px;background:' + bg + ';color:' + fg + ';border:none;border-radius:4px;">' + (i + 1) + '</button>';
  }).join('');
}

function confirmSubmitCbt() {
  const answered = Object.keys(CBT.answers).length;
  const total = CBT.questions.length;
  if (!confirm('You have answered ' + answered + ' out of ' + total + ' questions. Submit your CBT exam now?')) return;
  submitCbtNow_(false);
}

async function submitCbtNow_(isAutoTimeout) {
  if (CBT.submitting) return;
  CBT.submitting = true;
  if (CBT.timerHandle) {
    clearInterval(CBT.timerHandle);
    CBT.timerHandle = null;
  }
  $('cbtProgress').textContent = isAutoTimeout
    ? 'Time is up! Automatically submitting and grading your CBT exam...'
    : 'Submitting and grading your CBT exam...';

  try {
    const res = await apiPost({
      action: 'submitCbtExam',
      token: T,
      attemptId: CBT.attemptId,
      answers: CBT.answers
    });
    $('cbtRunner').style.display = 'none';
    $('cbtLobby').style.display = 'block';
    $('cbtResultBox').style.display = 'block';
    $('cbtResultBox').innerHTML =
      '<h4 style="margin:0 0 6px;color:#15803d;">' +
      (isAutoTimeout ? 'Time Elapsed — CBT Exam Auto-Submitted!' : 'CBT Exam Submitted Successfully!') + '</h4>' +
      '<p style="margin:4px 0;"><b>Subject:</b> ' + esc(res.subject) + ' (' + esc(res.term) + ')</p>' +
      '<p style="margin:4px 0;"><b>Objective Score:</b> ' + res.correct_count + ' / ' + res.total_questions + ' correct</p>' +
      '<p style="margin:4px 0;"><b>EOB Score (40 Marks, Rounded Up):</b> ' + res.eob_score + ' / 40</p>' +
      '<p style="margin:4px 0;"><b>Updated Result Sheet Total:</b> ' + res.total + ' (1st CA: ' + res.ca1 + ', 2nd CA: ' + res.ca2 + ', EOB: ' + res.eob_score + ', ETH: ' + res.eth + ')</p>';

    await loadStudentCbtExams();
    viewMyCard();
  } catch (e) {
    CBT.submitting = false;
    $('cbtProgress').textContent = 'Submission error: ' + e.message;
  }
}

// ---------- STAFF / ADMIN CBT SETUP HELPERS ----------
function toggleCbtStaff() {
  const box = $('cbtStaffBox');
  box.style.display = box.style.display === 'none' ? 'block' : 'none';
}

async function saveCbtConfigUI() {
  $('cbtStaffMsg').textContent = 'Saving CBT exam settings...';
  try {
    const msg = await apiPost({
      action: 'saveCbtExamConfig',
      token: T,
      cls: $('cls').value,
      subject: $('sub').value,
      term: $('term').value,
      durationMinutes: Number($('cbtDur').value) || 45,
      isActive: $('cbtActive').value === 'TRUE'
    });
    $('cbtStaffMsg').textContent = msg;
  } catch (e) {
    $('cbtStaffMsg').textContent = e.message;
  }
}

async function uploadCbtQuestionsUI() {
  $('cbtStaffMsg').textContent = 'Parsing and uploading questions...';
  try {
    const raw = $('cbtBulk').value.trim();
    if (!raw) throw new Error('Paste your questions first.');
    let questions = [];
    if (raw.startsWith('[')) {
      questions = JSON.parse(raw);
    } else {
      questions = raw.split(/\r?\n/).map(line => line.trim()).filter(Boolean).map((line, i) => {
        const parts = line.split('|').map(p => p.trim());
        if (parts.length < 6) {
          throw new Error('Line ' + (i + 1) + ' must have 6 parts separated by | : Question | A | B | C | D | Correct');
        }
        return {
          question_text: parts[0],
          option_a: parts[1],
          option_b: parts[2],
          option_c: parts[3],
          option_d: parts[4],
          correct_option: parts[5].toUpperCase()
        };
      });
    }
    const msg = await apiPost({
      action: 'saveCbtQuestions',
      token: T,
      cls: $('cls').value,
      subject: $('sub').value,
      term: $('term').value,
      questions: questions
    });
    $('cbtStaffMsg').textContent = msg;
  } catch (e) {
    $('cbtStaffMsg').textContent = e.message;
  }
}