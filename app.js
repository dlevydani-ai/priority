// ─── TRANSLATIONS ─────────────────────────────────────
const T = {
  en: {
    'app-title': 'Priority Desk',
    'current-time': '',
    'hours': '', 'minutes': '', 'seconds': '',
    'new-task': 'New Task',
    'task-title-ph': 'Task title…',
    'notes-ph': 'Notes (optional)…',
    'priority': 'Priority',
    'critical': 'Critical', 'high': 'High', 'medium': 'Medium', 'low': 'Low',
    'due-date': 'Due Date',
    'category': 'Category',
    'none': 'None', 'work': 'Work', 'personal': 'Personal',
    'finance': 'Finance', 'health': 'Health', 'follow-up': 'Follow-up', 'admin': 'Admin',
    'add-task': 'Add Task',
    'all': 'All', 'done': 'Done',
    'sort-priority': 'Priority', 'sort-due': 'Due Date', 'sort-added': 'Date Added',
    'critical-label': 'critical', 'open-label': 'open',
    'delete-title': 'Delete Task?',
    'delete-body': 'This will permanently remove the task. This action cannot be undone.',
    'cancel': 'Cancel', 'delete': 'Delete',
    'added-label': 'Added',
    'due-today': 'Due today', 'due-tomorrow': 'Due tomorrow',
    'days-overdue': 'd overdue', 'due-on': 'Due',
    'empty-clear': 'All clear', 'empty-clear-sub': 'Add a task using the sidebar',
    'empty-done': 'Nothing completed yet', 'empty-done-sub': 'Complete tasks to see them here',
    'confirm-delete': 'Remove all {n} completed task{s}? This cannot be undone.'
  },
  he: {
    'app-title': 'שולחן עדיפויות',
    'current-time': '',
    'hours': '', 'minutes': '', 'seconds': 'שניות',
    'new-task': 'משימה חדשה',
    'task-title-ph': 'כותרת משימה…',
    'notes-ph': 'הערות (אופציונלי)…',
    'priority': 'עדיפות',
    'critical': 'קריטי', 'high': 'גבוה', 'medium': 'בינוני', 'low': 'נמוך',
    'due-date': 'תאריך יעד',
    'category': 'קטגוריה',
    'none': 'ללא', 'work': 'עבודה', 'personal': 'אישי',
    'finance': 'כספים', 'health': 'בריאות', 'follow-up': 'מעקב', 'admin': 'ניהול',
    'add-task': 'הוסף משימה',
    'all': 'הכל', 'done': 'הושלם',
    'sort-priority': 'עדיפות', 'sort-due': 'תאריך יעד', 'sort-added': 'תאריך הוספה',
    'critical-label': 'קריטי', 'open-label': 'פתוח',
    'delete-title': 'למחוק משימה?',
    'delete-body': 'פעולה זו תמחק את המשימה לצמיתות ולא ניתן לבטלה.',
    'cancel': 'ביטול', 'delete': 'מחק',
    'added-label': 'נוסף',
    'due-today': 'היום', 'due-tomorrow': 'מחר',
    'days-overdue': 'ימים באיחור', 'due-on': 'יעד',
    'empty-clear': 'הכל נקי', 'empty-clear-sub': 'הוסף משימה מהתפריט הצדדי',
    'empty-done': 'אין משימות שהושלמו', 'empty-done-sub': 'השלם משימות כדי לראות אותן כאן',
    'confirm-delete': 'למחוק {n} משימות שהושלמו? לא ניתן לבטל פעולה זו.'
  }
};

let lang = localStorage.getItem('pd-lang') || 'en';

function t(key) { return (T[lang] && T[lang][key]) || T['en'][key] || key; }

function applyLang() {
  const isHe = lang === 'he';
  document.documentElement.lang = lang;
  document.documentElement.dir = isHe ? 'rtl' : 'ltr';

  // Toggle button states
  document.getElementById('btn-en').classList.toggle('active', !isHe);
  document.getElementById('btn-he').classList.toggle('active', isHe);

  // Translate all data-i18n elements
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n;
    el.textContent = t(key);
  });

  // Translate placeholders
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });

  // App title
  const appTitleEl = document.getElementById('app-title');
  if (appTitleEl) appTitleEl.textContent = t('app-title');
  document.title = t('app-title');

  // Re-render to update dynamic content (due labels, tags, entry times)
  render();
  updateDate();
}

function setLang(l) {
  lang = l;
  localStorage.setItem('pd-lang', l);
  applyLang();
}

// ─── DATA ────────────────────────────────────────────
let tasks = JSON.parse(localStorage.getItem('pd2') || '[]');
let lastDeleted = null;
let selPriority = 'medium';
let curFilter = 'all';
let curSearch = '';
let curSort = 'added';
let delId = null;

const PO = { critical: 0, high: 1, medium: 2, low: 3 };

function save() {
  localStorage.setItem('pd2', JSON.stringify(tasks));
  // auto-backup every save
  localStorage.setItem('pd2-backup', JSON.stringify({ ts: Date.now(), tasks }));
}
function exportData() {
  const blob = new Blob([JSON.stringify({ version:1, ts: Date.now(), tasks }, null, 2)], { type:'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `priority-desk-backup-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
}
function importData() {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = '.json';
  inp.onchange = e => {
    const file = e.target.files[0]; if (!file) return;
    const r = new FileReader();
    r.onload = ev => {
      try {
        const data = JSON.parse(ev.target.result);
        const imported = data.tasks || data;
        if (!Array.isArray(imported)) throw new Error();
        if (confirm(`ייבוא ${imported.length} משימות — זה ידרוס את הנתונים הקיימים. להמשיך?`)) {
          tasks = imported; save(); render();
        }
      } catch { alert(lang==='he' ? 'קובץ לא תקין' : 'Invalid file'); }
    };
    r.readAsText(file);
  };
  inp.click();
}

// ─── PRIORITY SELECT ──────────────────────────────────
function selP(p) {
  selPriority = p;
  document.querySelectorAll('.pri-btn').forEach(b => {
    b.className = 'pri-btn';
    if (b.dataset.p === p) b.classList.add(`sel-${p}`);
  });
}
selP('medium');

// ─── ADD ──────────────────────────────────────────────
function addTask() {
  // flush any pending email input
  const pendingEmail = document.getElementById('email-raw-input').value.trim();
  if (pendingEmail) { addEmailFromInput(pendingEmail); document.getElementById('email-raw-input').value = ''; }
  const title = document.getElementById('inp-title').value.trim();
  if (!title) { document.getElementById('inp-title').focus(); return; }
  if (!emailList.length) {
    const wrap = document.getElementById('email-input-wrap');
    wrap.style.borderColor = 'var(--orange)';
    wrap.style.boxShadow = '0 0 0 3px rgba(255,159,10,0.2)';
    setTimeout(() => { wrap.style.borderColor = ''; wrap.style.boxShadow = ''; }, 2000);
    const proceed = confirm(lang === 'he' ? 'חסר מייל של הנמען — להמשיך בכל זאת?' : 'No recipient email — continue anyway?');
    if (!proceed) { document.getElementById('email-raw-input').focus(); return; }
  }
  const now = new Date();
  const entryTime = now.toLocaleString(lang === 'he' ? 'he-IL' : 'en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: lang !== 'he'
  });
  tasks.unshift({
    id: Date.now(),
    title,
    note: document.getElementById('inp-note').value.trim(),
    ref: document.getElementById('inp-ref') ? document.getElementById('inp-ref').value.trim() : '',
    client: document.getElementById('inp-client').value.trim(),
    docnum: document.getElementById('inp-docnum').value.trim(),
    priority: selPriority,
    due: document.getElementById('inp-due').value,
    category: document.getElementById('inp-cat').value,
    emailTo: [...emailList],
    includePriority: document.getElementById('chk-include-priority').checked,
    remindAt: null,
    remindBeforeVal: null,
    remindBeforeUnit: 'hours',
    remindFired: false,
    done: false,
    added: Date.now(),
    entryTime
  });
  save();
  document.getElementById('inp-title').value = '';
  document.getElementById('inp-note').value = '';
  if (document.getElementById('inp-ref')) document.getElementById('inp-ref').value = '';
  document.getElementById('inp-client').value = '';
  document.getElementById('inp-docnum').value = '';
  document.getElementById('inp-due').value = '';
  document.getElementById('inp-cat').value = '';
  emailList = [];
  document.getElementById('chk-include-priority').checked = false;
  renderEmailBadges();
  selP('medium');
  render();
}

// ─── TOGGLE ───────────────────────────────────────────
function toggleDone(id) {
  const t2 = tasks.find(t2 => t2.id === id);
  if (!t2) return;
  t2.done = !t2.done;
  if (t2.done) {
    t2.remindDismissed = true;
    if (t2.emailTo && t2.emailTo.length) {
      if (confirm(lang==='he' ? 'לשלוח עדכון מייל על השלמת המשימה?' : 'Send email update for completed task?')) mailTask(id);
    }
  }
  save();
  render();
}

// ─── DELETE ───────────────────────────────────────────
// ─── EMAIL BADGES ─────────────────────────────────────
let emailList = [];
let editEmailList = [];
let savedEmails = JSON.parse(localStorage.getItem('pd-saved-emails') || '[]');

function saveEmailToHistory(em) {
  if (!savedEmails.includes(em)) {
    savedEmails.unshift(em);
    if (savedEmails.length > 30) savedEmails.pop();
    localStorage.setItem('pd-saved-emails', JSON.stringify(savedEmails));
  }
}

// ─── UNIFIED EMAIL SYSTEM ─────────────────────────────
// ctx = 'new' | 'edit'
function emailCtx(ctx) {
  return ctx === 'edit'
    ? { list: editEmailList, badgesId: 'edit-email-badges', inputId: 'edit-email-raw-input', suggestId: 'edit-email-suggestions' }
    : { list: emailList,     badgesId: 'email-badges',      inputId: 'email-raw-input',      suggestId: 'email-suggestions' };
}

function renderEmailBadgesFor(ctx) {
  const { list, badgesId } = emailCtx(ctx);
  const wrap = document.getElementById(badgesId);
  if (!wrap) return;
  wrap.innerHTML = list.map((em, i) => `
    <span class="email-badge" title="${esc(em)}">
      ${esc(em)}
      <span class="email-badge-x" onclick="removeEmailFor('${ctx}',${i})">×</span>
    </span>`).join('');
}

function removeEmailFor(ctx, i) {
  emailCtx(ctx).list.splice(i, 1);
  renderEmailBadgesFor(ctx);
}

function addEmailFromInputFor(ctx, val) {
  const { list } = emailCtx(ctx);
  val = val.trim().replace(/,$/, '');
  if (val && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) && !list.includes(val)) {
    list.push(val);
    saveEmailToHistory(val);
    renderEmailBadgesFor(ctx);
  }
}

function renderEmailSuggestionsFor(ctx, query) {
  const { list, suggestId } = emailCtx(ctx);
  const box = document.getElementById(suggestId);
  if (!box) return;
  const matches = savedEmails.filter(em =>
    em.toLowerCase().includes(query.toLowerCase()) && !list.includes(em)
  );
  if (!matches.length || !query) { box.classList.remove('open'); return; }
  box.innerHTML = matches.map(em =>
    `<div class="email-suggestion-item" onmousedown="pickEmailSuggestionFor('${ctx}','${esc(em)}')">${esc(em)}</div>`
  ).join('');
  box.classList.add('open');
}

function pickEmailSuggestionFor(ctx, em) {
  const { list, inputId, suggestId } = emailCtx(ctx);
  if (!list.includes(em)) list.push(em);
  renderEmailBadgesFor(ctx);
  document.getElementById(inputId).value = '';
  document.getElementById(suggestId).classList.remove('open');
}

// Shim legacy function names used in HTML attributes
function renderEmailBadges()     { renderEmailBadgesFor('new'); }
function renderEditEmailBadges() { renderEmailBadgesFor('edit'); }
function removeEmail(i)          { removeEmailFor('new', i); }
function removeEditEmail(i)      { removeEmailFor('edit', i); }
function addEmailFromInput(val)  { addEmailFromInputFor('new', val); }
function addEditEmailFromInput(v){ addEmailFromInputFor('edit', v); }
function pickEmailSuggestion(em) { pickEmailSuggestionFor('new', em); }
function pickEditEmailSuggestion(em){ pickEmailSuggestionFor('edit', em); }

// ── Email input listeners ──
['new', 'edit'].forEach(ctx => {
  const { inputId, suggestId } = emailCtx(ctx);
  const inp = document.getElementById(inputId);
  if (!inp) return;
  inp.addEventListener('input', function() {
    renderEmailSuggestionsFor(ctx, this.value);
  });
  inp.addEventListener('keydown', function(e) {
    const { list } = emailCtx(ctx);
    if (e.key === 'Enter' || e.key === ',' || e.key === 'Tab') {
      e.preventDefault();
      addEmailFromInputFor(ctx, this.value);
      this.value = '';
      document.getElementById(suggestId).classList.remove('open');
    } else if (e.key === 'Backspace' && this.value === '' && list.length) {
      list.pop();
      renderEmailBadgesFor(ctx);
    }
  });
  inp.addEventListener('blur', function() {
    setTimeout(() => {
      addEmailFromInputFor(ctx, this.value);
      this.value = '';
      document.getElementById(suggestId).classList.remove('open');
    }, 150);
  });
});

// ─── NOTE CHIPS ───────────────────────────────────────
function appendChip(text) {
  const ta = document.getElementById('inp-note');
  const cur = ta.value.trim();
  ta.value = cur ? cur + '\n' + text : text;
  ta.focus();
  ta.scrollTop = ta.scrollHeight;
}

// ─── NOTE SUGGESTIONS ─────────────────────────────────
function showNoteSuggestions() {
  document.getElementById('note-suggestions').classList.add('open');
}
function hideNoteSuggestions() {
  setTimeout(() => document.getElementById('note-suggestions').classList.remove('open'), 150);
}
function pickNote(text) {
  const ta = document.getElementById('inp-note');
  const cur = ta.value.trim();
  ta.value = cur ? cur + '\n' + text : text;
  ta.focus();
}

// ─── PRESET TITLE DROPDOWN ────────────────────────────
let suppressPreset = false;
function setPreset(title) {
  suppressPreset = true;
  document.getElementById('inp-title').value = title;
  document.getElementById('preset-dropdown').classList.remove('open');
  setTimeout(() => { suppressPreset = false; }, 200);
}

const titleInput = document.getElementById('inp-title');
const presetDropdown = document.getElementById('preset-dropdown');

titleInput.addEventListener('focus', () => { if (!suppressPreset) presetDropdown.classList.add('open'); });
titleInput.addEventListener('input', () => {
  // Show dropdown only when field is empty or user types (filter presets)
  const q = titleInput.value.toLowerCase();
  let anyVisible = false;
  document.querySelectorAll('.preset-item').forEach(item => {
    const matches = !q || item.textContent.includes(q);
    item.style.display = matches ? '' : 'none';
    if (matches) anyVisible = true;
  });
  presetDropdown.classList.toggle('open', anyVisible);
});
document.addEventListener('click', e => {
  if (!e.target.closest('.title-input-wrap')) {
    presetDropdown.classList.remove('open');
  }
});

// ─── DELETE ───────────────────────────────────────────
function buildMailBody(task, isReminder) {
  const priorityMap = { critical:'[ ! ] קריטי', high:'[ ^ ] גבוה', medium:'[ ~ ] בינוני', low:'[ v ] נמוך' };
  const statusMap   = { critical:'CRITICAL', high:'HIGH', medium:'MEDIUM', low:'LOW' };
  const now = new Date().toLocaleString('he-IL', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' });
  const isReminderFlag = isReminder;
  const isHe = lang === 'he';
  const headerText = isReminderFlag
    ? (isHe ? 'תזכורת למשימה' : 'TASK REMINDER')
    : task.done
      ? (isHe ? 'משימה הושלמה' : 'TASK COMPLETED')
      : (isHe ? 'עדכון משימה' : 'TASK UPDATE');

  const sep2 = '- - - - - - - - - - - - - - - - - - -';

  let lines = [];

  // Header block
  lines.push(`  ${headerText}`);
  lines.push('');

  // Title
  lines.push(`  ${task.title.toUpperCase()}`);
  lines.push('');

  // Details block
  lines.push(sep2);

  if (task.client)  lines.push(`  לקוח        :  ${task.client}`);
  if (task.docnum)  lines.push(`  חשבונית     :  ${task.docnum}`);
  if (!task.client && !task.docnum && task.ref)
                    lines.push(`  מ.ז          :  ${task.ref}`);
  if (task.includePriority)
                    lines.push(`  עדיפות      :  ${priorityMap[task.priority] || task.priority}`);
  if (task.category) lines.push(`  קטגוריה     :  ${task.category}`);
  if (task.due) {
    const d = new Date(task.due + 'T00:00:00');
    const fmt = d.toLocaleDateString('he-IL', { weekday:'long', day:'numeric', month:'long', year:'numeric' });
    lines.push(`  תאריך יעד   :  ${fmt}`);
  }
  if (isReminderFlag) {
    lines.push(`  סטטוס        :  ${task.done ? 'הושלם' : 'פתוח'}`);
  }

  lines.push(sep2);

  // Notes
  if (task.note) {
    lines.push('');
    lines.push('  הערות:');
    task.note.split('\n').forEach(l => lines.push(`    ${l}`));
  }

  // Footer
  lines.push('');
  // Signature
  lines.push('');
  lines.push('- - - - - - - - - - - - - - - - - - -');
  lines.push(isHe ? '  דניאל לוי  |  מנהל מחסן' : '  Daniel Levy  |  Warehouse Manager');
  lines.push(isHe ? '  החטיבה לפתרונות מיחשוב  |  י.א.מיטווך ובניו' : '  Computing Solutions Division  |  Y.A.Mitwoch & Sons');
  lines.push('  רחוב הירקון 35  |  בני-ברק  5120423');
  lines.push('  טל: 073-2574112  |  נייד: 050-6705757');
  lines.push('  daniel@ncr.co.il');
  lines.push('- - - - - - - - - - - - - - - - - - -');
  lines.push(`  נשלח: ${now}`);
  lines.push('  נשלח משולחן עדיפויות — PRIORITY DESK');

  return lines.join('\n');
}

function mailTask(id) {
  const task = tasks.find(t2 => t2.id === id);
  if (!task) return;
  const statusWord = task.done ? 'הושלם' : 'משימה פתוחה';
  const clientPart = task.client ? ` | ${task.client}` : '';
  const subject = encodeURIComponent(`${statusWord} - ${task.title}${clientPart}`);
  const body = encodeURIComponent(buildMailBody(task, false));
  const to = (task.emailTo && task.emailTo.length) ? task.emailTo.join(',') : '';
  window.location.href = `mailto:${to}?subject=${subject}&body=${body}`;
  // Mark as sent
  const now = new Date();
  task.lastSent = now.toLocaleDateString('he-IL') + ' ' + now.toLocaleTimeString('he-IL', {hour:'2-digit', minute:'2-digit'});
  save(); render();
}

// ─── EDIT ─────────────────────────────────────────────
let editId = null;
let editPriority = 'medium';

function editSelP(p) {
  editPriority = p;
  document.querySelectorAll('#edit-priority-row .pri-btn').forEach(b => {
    b.className = 'pri-btn';
    if (b.dataset.ep === p) b.classList.add('sel-' + p);
  });
}

function openEdit(id) {
  const task = tasks.find(t2 => t2.id === id);
  if (!task) return;
  editId = id;
  document.getElementById('edit-title').value = task.title || '';
  document.getElementById('edit-note').value = task.note || '';
  document.getElementById('edit-ref').value = task.ref || '';
  document.getElementById('edit-client').value = task.client || '';
  document.getElementById('edit-docnum').value = task.docnum || '';
  document.getElementById('edit-due').value = task.due || '';
  document.getElementById('edit-cat').value = task.category || '';
  editSelP(task.priority || 'medium');
  editEmailList = task.emailTo ? [...task.emailTo] : [];
  renderEditEmailBadges();
  document.getElementById('edit-modal').classList.add('show');
}

function closeEdit() {
  editId = null;
  document.getElementById('edit-modal').classList.remove('show');
}

function saveEdit() {
  // flush any pending email input
  const pendingEditEmail = document.getElementById('edit-email-raw-input').value.trim();
  if (pendingEditEmail) { addEditEmailFromInput(pendingEditEmail); document.getElementById('edit-email-raw-input').value = ''; }
  const task = tasks.find(t2 => t2.id === editId);
  if (!task) return;
  const title = document.getElementById('edit-title').value.trim();
  if (!title) { document.getElementById('edit-title').focus(); return; }
  task.title = title;
  task.note = document.getElementById('edit-note').value.trim();
  task.ref = document.getElementById('edit-ref').value.trim();
  task.client = document.getElementById('edit-client').value.trim();
  task.docnum = document.getElementById('edit-docnum').value.trim();
  task.due = document.getElementById('edit-due').value;
  task.category = document.getElementById('edit-cat').value;
  task.priority = editPriority;
  task.emailTo = [...editEmailList];
  editEmailList = [];
  save(); closeEdit(); render();
}

function duplicateTask(id) {
  const task = tasks.find(t2 => t2.id === id);
  if (!task) return;
  const copy = { ...task, id: Date.now(), added: Date.now(), remindFired: false, remindDismissed: false, done: false, title: task.title + ' (עותק)' };
  const idx = tasks.findIndex(t2 => t2.id === id);
  tasks.splice(idx + 1, 0, copy);
  save(); render();
}

function openDel(id) {
  delId = id;
  document.getElementById('modal').classList.add('show');
}
function closeModal() {
  delId = null;
  document.getElementById('modal').classList.remove('show');
}
function confirmDel() {
  const idx = tasks.findIndex(t2 => t2.id === delId);
  if (idx !== -1) { lastDeleted = { task: {...tasks[idx]}, idx }; tasks.splice(idx, 1); }
  save(); closeModal(); render();
  showUndo();
}
function showUndo() {
  let bar = document.getElementById('undo-bar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'undo-bar';
    bar.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#2a2a30;border:1px solid rgba(255,255,255,0.12);color:var(--text);font-family:inherit;font-size:13px;padding:10px 18px;border-radius:12px;display:flex;align-items:center;gap:12px;z-index:9999;box-shadow:0 4px 20px rgba(0,0,0,0.5);';
    bar.innerHTML = '<span>🗑 ' + (lang==='he' ? 'המשימה נמחקה' : 'Task deleted') + '</span><button onclick="undoDel()" style="background:var(--blue);color:#fff;border:none;border-radius:7px;padding:4px 12px;font-family:inherit;font-size:12px;cursor:pointer;">' + (lang==='he' ? 'בטל' : 'Undo') + '</button>';
    document.body.appendChild(bar);
  }
  bar.style.display = 'flex';
  clearTimeout(bar._t);
  bar._t = setTimeout(() => { bar.style.display = 'none'; lastDeleted = null; }, 5000);
}
function undoDel() {
  if (!lastDeleted) return;
  tasks.splice(lastDeleted.idx, 0, lastDeleted.task);
  lastDeleted = null;
  document.getElementById('undo-bar').style.display = 'none';
  save(); render();
}

// ─── FILTER / SORT ────────────────────────────────────
function setSearch(val) {
  curSearch = val.trim().toLowerCase();
  render();
}

function setFilter(f, btn) {
  curFilter = f;
  document.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  render();
}

function setSort(s) { curSort = s; render(); }

// ─── DUE HELPERS ─────────────────────────────────────
function dueClass(due) {
  if (!due) return '';
  const d = new Date(due + 'T00:00:00');
  const now = new Date(); now.setHours(0,0,0,0);
  const diff = (d - now) / 86400000;
  return diff < 0 ? 'overdue' : diff <= 2 ? 'soon' : '';
}
function dueLabel(due) {
  if (!due) return '';
  const d = new Date(due + 'T00:00:00');
  const now = new Date(); now.setHours(0,0,0,0);
  const diff = Math.round((d - now) / 86400000);
  if (diff < 0) return `${Math.abs(diff)} ${t('days-overdue')}`;
  if (diff === 0) return t('due-today');
  if (diff === 1) return t('due-tomorrow');
  return `${t('due-on')} ${d.toLocaleDateString(lang === 'he' ? 'he-IL' : 'en-US', {month:'short',day:'numeric'})}`;
}

function priorityLabel(p) {
  return t(p);
}

function categoryLabel(cat) {
  const map = {
    'Work': 'work', 'Personal': 'personal', 'Finance': 'finance',
    'Health': 'health', 'Follow-up': 'follow-up', 'Admin': 'admin'
  };
  return map[cat] ? t(map[cat]) : cat;
}

// ─── RENDER ───────────────────────────────────────────
function render() {
  let list = tasks.filter(t2 => {
    // priority/done filter — when searching, show all tasks regardless of done state
    if (curSearch) {
      if (curFilter !== 'all' && curFilter !== 'done') {
        if (t2.priority !== curFilter) return false;
      }
    } else {
      if (curFilter === 'done') { if (!t2.done) return false; }
      else if (curFilter === 'all') { if (t2.done) return false; }
      else { if (t2.done || t2.priority !== curFilter) return false; }
    }
    // free text search
    if (curSearch) {
      const q = curSearch;
      const fields = [t2.title, t2.note, t2.client, t2.docnum, t2.ref, t2.category, t2.priority]
        .filter(Boolean).join(' ').toLowerCase();
      return fields.includes(q);
    }
    return true;
  });

  list.sort((a, b) => {
    if (curSort === 'priority') return PO[a.priority] - PO[b.priority];
    if (curSort === 'due') {
      if (!a.due && !b.due) return 0;
      if (!a.due) return 1; if (!b.due) return -1;
      return a.due.localeCompare(b.due);
    }
    return b.added - a.added;
  });

  const el = document.getElementById('task-list');

  if (list.length === 0) {
    el.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">${curSearch ? '🔍' : '✓'}</div>
        <div class="empty-title">${curSearch ? 'לא נמצאו תוצאות' : curFilter === 'done' ? t('empty-done') : t('empty-clear')}</div>
        <div class="empty-sub">${curSearch ? `אין משימות התואמות לחיפוש "<strong>${curSearch}</strong>"` : curFilter === 'done' ? t('empty-done-sub') : t('empty-clear-sub')}</div>
      </div>`;
  } else {
    el.innerHTML = list.map(t2 => {
      const isAlert = isRemindAlert(t2);
      const titleDisplay = isAlert ? `⏰ תזכורת — ${highlight(t2.title, curSearch)}` : highlight(t2.title, curSearch);
      return `
      <div class="task-card ${t2.priority} ${t2.done ? 'done' : ''} ${isAlert ? 'remind-alert' : ''}" ${isAlert ? `onclick="dismissAlert(${t2.id})"` : ''} ${!t2.done ? `draggable="true" ondragstart="dragStart(event,${t2.id})" ondragover="dragOver(event)" ondrop="dragDrop(event,${t2.id})" ondragleave="dragLeave(event)" ondragend="dragEnd(event)"` : ''}>
        <div class="check-wrap">
          <button class="check-btn ${t2.done ? 'checked' : ''}" onclick="event.stopPropagation();toggleDone(${t2.id})"></button>
        </div>
        <div class="task-body">
          <div class="task-title" style="${isAlert ? 'color:var(--orange);' : ''}" ondblclick="event.stopPropagation();startInlineEdit(${t2.id},'title',this)">${titleDisplay}</div>
          ${t2.note ? `<div class="task-note" ondblclick="event.stopPropagation();startInlineEdit(${t2.id},'note',this)">${esc(t2.note)}</div>` : `<div class="task-note task-note-empty" ondblclick="event.stopPropagation();startInlineEdit(${t2.id},'note',this)" style="opacity:0;min-height:10px;"> </div>`}
          ${(t2.client || t2.docnum || t2.ref) ? `<div class="task-ref">${t2.client ? `👤 ${esc(t2.client)}` : ''}${t2.client && t2.docnum ? '<span style="opacity:0.3;margin:0 5px">|</span>' : ''}${t2.docnum ? `📋 ${esc(t2.docnum)}` : ''}${!t2.client && !t2.docnum && t2.ref ? `📋 ${esc(t2.ref)}` : ''}</div>` : ''}
          <div class="task-tags">
            <span class="tag ${t2.priority}">${priorityLabel(t2.priority)}</span>
            ${t2.category ? `<span class="tag cat">${esc(categoryLabel(t2.category))}</span>` : ''}
            ${t2.due ? `<span class="due-tag ${dueClass(t2.due)}" ondblclick="openDatePicker(${t2.id}, this)" title="Double-click to change date">${dueLabel(t2.due)}</span>` : `<span class="due-tag add-date-tag" ondblclick="openDatePicker(${t2.id}, this)" title="Double-click to set date">＋ date</span>`}
          </div>
          ${t2.emailTo && t2.emailTo.length ? `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:5px;">${t2.emailTo.map(em=>`<span style="display:inline-flex;align-items:center;gap:4px;background:rgba(10,132,255,0.15);border:1px solid rgba(10,132,255,0.3);color:#58b5ff;border-radius:5px;padding:2px 7px;font-size:10px;font-weight:500;">📧 ${esc(em)}</span>`).join('')}</div>` : ''}
          <div class="entry-time">⏱ ${t('added-label')} ${esc(t2.entryTime || '')}</div>
          ${reminderLabel(t2)}
          <button class="mail-btn" id="mail-btn-${t2.id}" onclick="event.stopPropagation();mailTask(${t2.id})" title="${lang==='he' ? 'שלח עדכון' : 'Send Update'}" style="${t2.lastSent ? 'background:rgba(48,209,88,0.12);border-color:rgba(48,209,88,0.35);color:var(--green);' : ''}">${t2.lastSent ? (lang==='he' ? '✅ נשלח עדכון · ' : '✅ Sent · ') + esc(t2.lastSent) : (lang==='he' ? '✉ שלח עדכון' : '✉ Send Update')}</button>
          <button class="mail-btn" onclick="event.stopPropagation();openRemindModalWithPicker(${t2.id})" title="${resolvedRemindTime(t2) ? (lang==='he' ? 'קיים תזכורת' : 'Reminder Set') : (lang==='he' ? 'קבע תזכורת' : 'Set Reminder')}" style="background:${resolvedRemindTime(t2) ? 'rgba(48,209,88,0.1)' : 'rgba(255,159,10,0.1)'};border-color:${resolvedRemindTime(t2) ? 'rgba(48,209,88,0.3)' : 'rgba(255,159,10,0.3)'};color:${resolvedRemindTime(t2) ? 'var(--green)' : 'var(--orange)'};margin-top:4px;">${resolvedRemindTime(t2) ? (lang==='he' ? '✅ קיים תזכורת' : '✅ Reminder Set') : (lang==='he' ? '⏰ קבע תזכורת' : '⏰ Set Reminder')}</button>
        </div>
        <div class="task-actions">
          <button class="edit-btn" onclick="event.stopPropagation();openEdit(${t2.id})" title="ערוך">✏️</button>
          <button class="edit-btn" onclick="event.stopPropagation();duplicateTask(${t2.id})" title="שכפל" style="font-size:14px;">⧉</button>
          <button class="del-btn" onclick="event.stopPropagation();openDel(${t2.id})" title="מחק">⌫</button>
        </div>
      </div>
    `}).join('');
  }

  // Stats
  const open = tasks.filter(t2 => !t2.done);
  const done = tasks.filter(t2 => t2.done);
  const crit = open.filter(t2 => t2.priority === 'critical');

  document.getElementById('st-critical').textContent = crit.length;
  document.getElementById('st-open').textContent = open.length;
}

function esc(s) { return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function highlight(s, q) {
  if (!q) return esc(s);
  const escaped = esc(s);
  const escapedQ = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return escaped.replace(new RegExp('(' + escapedQ + ')', 'gi'), '<mark style="background:rgba(255,204,0,0.35);color:inherit;border-radius:3px;padding:0 2px;">$1</mark>');
}

// ─── INLINE DATE PICKER ───────────────────────────────
function openDatePicker(id, anchorEl) {
  const task = tasks.find(t2 => t2.id === id);
  if (!task) return;
  const inp = document.getElementById('hidden-date-input');
  inp.value = task.due || '';
  const rect = anchorEl.getBoundingClientRect();
  inp.style.position = 'fixed';
  inp.style.top = (rect.bottom + 4) + 'px';
  inp.style.left = rect.left + 'px';
  inp.style.opacity = '0';
  inp.style.pointerEvents = 'auto';
  inp.style.width = '1px';
  inp.style.height = '1px';
  inp.onchange = function() {
    task.due = inp.value;
    save(); render();
    inp.style.pointerEvents = 'none';
  };
  inp.focus();
  inp.showPicker && inp.showPicker();
}

// Enter to add
document.getElementById('inp-title').addEventListener('keydown', e => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    presetDropdown.classList.remove('open');
    addTask();
  }
  if (e.key === 'Escape') {
    presetDropdown.classList.remove('open');
  }
});

// ─── FLIP CLOCK ───────────────────────────────────────
let prevTime = { h1:'', h2:'', m1:'', m2:'' };

function updateDate() {
  const now = new Date();
  const locale = lang === 'he' ? 'he-IL' : 'en-US';
  const tbDateStr = document.getElementById('titlebar-date-str');
  if (tbDateStr) tbDateStr.textContent = now.toLocaleDateString(locale, {
    weekday: 'short', month: 'short', day: 'numeric'
  });
  const weekday = document.getElementById('sidebar-weekday');
  const daynum  = document.getElementById('sidebar-daynum');
  const monthyr = document.getElementById('sidebar-monthyear');
  if (weekday) weekday.textContent = now.toLocaleDateString(locale, { weekday: 'long' });
  if (daynum)  daynum.textContent  = now.getDate();
  if (monthyr) monthyr.textContent = now.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
}

function updateClock() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2,'0');
  const m = String(now.getMinutes()).padStart(2,'0');
  const cur = { h1: h[0], h2: h[1], m1: m[0], m2: m[1] };
  // sidebar clock (legacy ids, may not exist)
  for (const key of Object.keys(cur)) {
    const el = document.getElementById(key);
    if (!el) continue;
    if (cur[key] !== prevTime[key]) {
      el.classList.remove('flip-anim');
      void el.offsetWidth;
      el.classList.add('flip-anim');
      el.textContent = cur[key];
      setTimeout(() => el.classList.remove('flip-anim'), 300);
    }
  }
  // titlebar clock
  const tbMap = { h1: 'tbh1', h2: 'tbh2', m1: 'tbm1', m2: 'tbm2' };
  for (const key of Object.keys(cur)) {
    const el = document.getElementById(tbMap[key]);
    if (!el) continue;
    if (cur[key] !== prevTime[key]) {
      el.classList.remove('flip-anim');
      void el.offsetWidth;
      el.classList.add('flip-anim');
      el.textContent = cur[key];
      setTimeout(() => el.classList.remove('flip-anim'), 300);
    }
  }
  prevTime = { ...cur };
}

applyLang();
updateDate();
updateClock();
setInterval(updateClock, 1000);
setInterval(updateDate, 60000);

function isRemindAlert(task) {
  if (!task.remindFired || task.remindDismissed) return false;
  return true;
}

function dismissAlert(id) {
  const task = tasks.find(t2 => t2.id === id);
  if (!task) return;
  task.remindDismissed = true;
  save(); render();
}


// ─── SORTABLE PRESETS & NOTES ──────────────────────────
const DEFAULT_PRESETS = [
  {icon:'🚨', text:'כשל באספקה ללקוח'},
  {icon:'🚨', text:'כשל באספקה לספק'},
  {icon:'📦', text:'איסוף הזמנה מהמחסן'},
  {icon:'🔍', text:'בדיקת מלאי'},
  {icon:'🚚', text:'קליטת סחורה חדשה'},
  {icon:'📋', text:'הכנת תעודת משלוח'},
  {icon:'↩️', text:'טיפול בהחזרת סחורה'},
  {icon:'💻', text:'עדכון מלאי במערכת'},
  {icon:'📞', text:'תיאום עם ספק'},
  {icon:'🧾', text:'בדיקת הזמנת רכש'},
  {icon:'📤', text:'אריזה ומשלוח'},
  {icon:'📊', text:'ספירת מלאי תקופתית'},
  {icon:'🤝', text:'פגישה עם לקוח'},
  {icon:'⚠️', text:'טיפול בתלונת לקוח'},
];
const DEFAULT_NOTES = [
  '✅ משימה הושלמה','🔄 משימה בתהליך','⏳ ממתין לאישור לקוח',
  '📞 לטלפן ללקוח','📧 לשלוח מייל ללקוח','🚚 לתאם משלוח',
  '💳 ממתין לתשלום','📦 לאסוף מהמחסן','⚠️ דחוף — לטפל מיידית',
  '🔁 לחזור בסוף יום','🖨️ להדפיס מסמך','📝 לעדכן במערכת',
  '🏠 כתובת ו/או מס׳ טלפון לא נכונים','📋 בקשה לעדכון פרטי מען/כתובת',
  '📦 איסוף הזמנה לקוח מהמחסן','🪵 איסוף משטח יורו 120/80',
];

let presetList = JSON.parse(localStorage.getItem('pd-presets') || 'null') || DEFAULT_PRESETS;
let noteList   = JSON.parse(localStorage.getItem('pd-notes')   || 'null') || DEFAULT_NOTES;

function savePresets() { localStorage.setItem('pd-presets', JSON.stringify(presetList)); }
function saveNotes()   { localStorage.setItem('pd-notes',   JSON.stringify(noteList)); }

function renderPresetDropdown() {
  const el = document.getElementById('preset-dropdown');
  if (!el) return;
  let html = presetList.map((p, i) => {
    const safe = p.text.replace(/'/g,"\\'");
    return `<div class="preset-item" id="pdi-${i}" style="display:flex;align-items:center;gap:4px;">
      <span style="flex:1" onclick="setPreset('${safe}')"><span class="preset-icon">${p.icon}</span>${p.text}</span>
      <span class="sort-edit-btn" onmousedown="event.stopPropagation()" onclick="editPresetInline(${i})" title="${lang==='he'?'ערוך':'Edit'}">✎</span>
      <span class="sort-delete-btn" onmousedown="event.stopPropagation()" onclick="deletePresetInline(${i})" title="מחק">✕</span>
    </div>`;
  }).join('');
  html += `<div style="display:flex;gap:5px;padding:6px 8px;border-top:1px solid rgba(255,255,255,0.05);">
    <input id="preset-add-input" class="input-field" type="text" placeholder="' + (lang==='he' ? 'הוסף כותרת חדשה…' : 'Add new title…') + '" style="flex:1;font-size:12px;padding:5px 8px;" onkeydown="if(event.key==='Enter'){event.preventDefault();addPresetInline()}" autocomplete="off"/>
    <button onmousedown="event.preventDefault();addPresetInline()" style="background:rgba(10,132,255,0.15);border:1px solid rgba(10,132,255,0.3);color:var(--blue);border-radius:6px;padding:5px 10px;font-size:13px;cursor:pointer;">＋</button>
  </div>`;
  el.innerHTML = html;
}

function editPresetInline(i) {
  const row = document.getElementById('pdi-' + i);
  if (!row) return;
  const cur = (presetList[i].icon + ' ' + presetList[i].text).replace(/"/g,'&quot;');
  row.innerHTML = `<input id="pi-edit-${i}" value="${cur}"
    style="flex:1;background:rgba(255,255,255,0.07);border:1px solid rgba(10,132,255,0.4);border-radius:6px;padding:3px 8px;color:var(--text);font-size:12.5px;outline:none;"
    onkeydown="if(event.key==='Enter'){event.preventDefault();savePresetInline(${i})}if(event.key==='Escape')renderPresetDropdown()"
    onblur="savePresetInline(${i})" />
    <span class="sort-edit-btn" onmousedown="event.stopPropagation();savePresetInline(${i})" title="${lang==='he'?'שמור':'Save'}">✔</span>`;
  const inp = document.getElementById('pi-edit-' + i);
  if (inp) { inp.focus(); inp.select(); }
}

function savePresetInline(i) {
  const inp = document.getElementById('pi-edit-' + i);
  if (!inp) return;
  const raw = inp.value.trim();
  if (raw) {
    const match = raw.match(/^([\u{1F300}-\u{1FFFF}]|[\u2600-\u27BF])\s*/u);
    presetList[i] = match
      ? { icon: match[0].trim(), text: raw.slice(match[0].length).trim() }
      : { icon: presetList[i].icon, text: raw };
    savePresets();
  }
  renderPresetDropdown();
}

function deletePresetInline(i) {
  presetList.splice(i,1);
  savePresets(); renderPresetDropdown();
}

function addPresetInline() {
  const inp = document.getElementById('preset-add-input');
  const raw = inp ? inp.value.trim() : '';
  if (!raw) return;
  const match = raw.match(/^([\u{1F300}-\u{1FFFF}]|[\u2600-\u27BF])\s*/u);
  const icon = match ? match[0].trim() : '📌';
  const text = match ? raw.slice(match[0].length).trim() : raw;
  presetList.push({ icon, text });
  if (inp) inp.value = '';
  savePresets(); renderPresetDropdown();
}

function renderNoteSuggestions() {
  const el = document.getElementById('note-suggestions');
  if (!el) return;
  let html = noteList.map((n, i) => {
    const safe = n.replace(/'/g,"\\'");
    return `<div class="note-sugg-item" id="nsi-${i}" style="display:flex;align-items:center;gap:4px;">
      <span style="flex:1" onmousedown="pickNote('${safe}')">${n}</span>
      <span class="sort-edit-btn" onmousedown="event.stopPropagation();editNoteInline(${i})" title="ערוך">✎</span>
      <span class="sort-delete-btn" onmousedown="event.stopPropagation();deleteNoteInline(${i})" title="מחק">✕</span>
    </div>`;
  }).join('');
  html += `<div style="display:flex;gap:5px;padding:6px 8px;border-top:1px solid rgba(255,255,255,0.05);">
    <input id="note-add-input" class="input-field" type="text" placeholder="' + (lang==='he' ? 'הוסף הערה…' : 'Add note…') + '" style="flex:1;font-size:12px;padding:5px 8px;" onkeydown="if(event.key==='Enter'){event.preventDefault();addNoteInline()}" autocomplete="off"/>
    <button onmousedown="event.preventDefault();addNoteInline()" style="background:rgba(10,132,255,0.15);border:1px solid rgba(10,132,255,0.3);color:var(--blue);border-radius:6px;padding:5px 10px;font-size:13px;cursor:pointer;">＋</button>
  </div>`;
  el.innerHTML = html;
}

function editNoteInline(i) {
  const row = document.getElementById('nsi-' + i);
  if (!row) return;
  const cur = noteList[i].replace(/"/g,'&quot;');
  row.innerHTML = `<input id="ni-edit-${i}" value="${cur}"
    style="flex:1;background:rgba(255,255,255,0.07);border:1px solid rgba(10,132,255,0.4);border-radius:6px;padding:3px 8px;color:var(--text);font-size:12.5px;outline:none;"
    onkeydown="if(event.key==='Enter'){event.preventDefault();saveNoteInline(${i})}if(event.key==='Escape')renderNoteSuggestions()"
    onblur="saveNoteInline(${i})" />
    <span class="sort-edit-btn" onmousedown="event.stopPropagation();saveNoteInline(${i})" title="שמור">✔</span>`;
  const inp = document.getElementById('ni-edit-' + i);
  if (inp) { inp.focus(); inp.select(); }
}

function saveNoteInline(i) {
  const inp = document.getElementById('ni-edit-' + i);
  if (!inp) return;
  const val = inp.value.trim();
  if (val) { noteList[i] = val; saveNotes(); }
  renderNoteSuggestions();
}

function deleteNoteInline(i) {
  noteList.splice(i,1);
  saveNotes(); renderNoteSuggestions();
}

function addNoteInline() {
  const inp = document.getElementById('note-add-input');
  const val = inp ? inp.value.trim() : '';
  if (!val) return;
  noteList.push(val);
  inp.value = '';
  saveNotes(); renderNoteSuggestions();
}


// ─── SORT MODAL ────────────────────────────────────────
let sortDragSrc = null;

function openSortModal(type) {
  const modal = document.getElementById('sort-modal');
  modal.dataset.type = type;
  document.getElementById('sort-modal-title').textContent =
    type === 'presets' ? (lang==='he' ? 'סדר כותרות משימה' : 'Edit Task Titles') : (lang==='he' ? 'סדר הערות' : 'Edit Notes');
  renderSortList(type);
  modal.classList.add('show');
}

function closeSortModal() {
  document.getElementById('sort-modal').classList.remove('show');
}

function renderSortList(type) {
  const list = type === 'presets' ? presetList : noteList;
  const el = document.getElementById('sort-list');
  el.innerHTML = list.map((item, i) => {
    const label = type === 'presets' ? `${item.icon} ${item.text}` : item;
    const safeLabel = label.replace(/"/g,'&quot;');
    return `<div class="sort-item" draggable="true" data-i="${i}"
      ondragstart="sortDragStart(event)"
      ondragover="sortDragOver(event)"
      ondrop="sortDrop(event,'${type}')"
      ondragend="sortDragEnd()">
      <span class="sort-handle">⠿</span>
      <span style="flex:1" id="sort-label-${i}">${label}</span>
      <span class="sort-edit-btn" onmousedown="event.stopPropagation()" onclick="editSortItem(${i},'${type}')" title="ערוך">✎</span>
      <span class="sort-delete-btn" onmousedown="event.stopPropagation()" onclick="deleteSortItem(${i},'${type}')" title="מחק">✕</span>
    </div>`;
  }).join('');
  // Add-new row
  const addPh = lang === 'he'
    ? (type === 'presets' ? 'הוסף כותרת חדשה…' : 'הוסף הערה חדשה…')
    : (type === 'presets' ? 'Add new title…' : 'Add new note…');
  el.innerHTML += `<div style="display:flex;gap:6px;margin-top:8px;">
    <input id="sort-add-input" class="input-field" type="text" placeholder="${addPh}" style="flex:1;font-size:12px;padding:7px 10px;" onkeydown="if(event.key==='Enter')addSortItem('${type}')" autocomplete="off"/>
    <button onclick="addSortItem('${type}')" style="background:rgba(10,132,255,0.15);border:1px solid rgba(10,132,255,0.3);color:var(--blue);border-radius:8px;padding:7px 14px;font-size:13px;cursor:pointer;">＋</button>
  </div>`;
}

function editSortItem(i, type) {
  const span = document.getElementById('sort-label-' + i);
  if (!span) return;
  if (type === 'presets') {
    const item = presetList[i];
    const current = `${item.icon} ${item.text}`;
    span.innerHTML = `<input id="sort-edit-inp-${i}" value="${current.replace(/"/g,'&quot;')}"
      style="width:100%;background:rgba(255,255,255,0.07);border:1px solid rgba(10,132,255,0.4);border-radius:6px;padding:3px 7px;color:var(--text);font-size:13px;outline:none;"
      onkeydown="if(event.key==='Enter')saveSortItem(${i},'presets');if(event.key==='Escape')renderSortList('presets')"
      onblur="saveSortItem(${i},'presets')" />`;
  } else {
    const current = noteList[i];
    span.innerHTML = `<input id="sort-edit-inp-${i}" value="${current.replace(/"/g,'&quot;')}"
      style="width:100%;background:rgba(255,255,255,0.07);border:1px solid rgba(10,132,255,0.4);border-radius:6px;padding:3px 7px;color:var(--text);font-size:13px;outline:none;"
      onkeydown="if(event.key==='Enter')saveSortItem(${i},'notes');if(event.key==='Escape')renderSortList('notes')"
      onblur="saveSortItem(${i},'notes')" />`;
  }
  const inp = document.getElementById('sort-edit-inp-' + i);
  if (inp) { inp.focus(); inp.select(); }
}

function saveSortItem(i, type) {
  const inp = document.getElementById('sort-edit-inp-' + i);
  if (!inp) return;
  const val = inp.value.trim();
  if (type === 'presets') {
    if (val) {
      // try to split icon from text
      const parts = val.match(/^(\p{Emoji_Presentation}|\p{Emoji}\uFE0F?)\s*(.+)$/u);
      if (parts) { presetList[i] = { icon: parts[1], text: parts[2].trim() }; }
      else { presetList[i] = { icon: presetList[i].icon, text: val }; }
      savePresets(); renderPresetDropdown();
    }
    renderSortList('presets');
  } else {
    if (val) { noteList[i] = val; saveNotes(); renderNoteSuggestions(); }
    renderSortList('notes');
  }
}

function addSortItem(type) {
  const inp = document.getElementById('sort-add-input');
  const val = inp ? inp.value.trim() : '';
  if (!val) return;
  if (type === 'presets') {
    const parts = val.match(/^(\p{Emoji_Presentation}|\p{Emoji}\uFE0F?)\s*(.+)$/u);
    if (parts) { presetList.push({ icon: parts[1], text: parts[2].trim() }); }
    else { presetList.push({ icon: '📌', text: val }); }
    savePresets(); renderPresetDropdown();
    renderSortList('presets');
  } else {
    noteList.push(val);
    saveNotes(); renderNoteSuggestions();
    renderSortList('notes');
  }
}

// legacy aliases
function editSortNote(i) { editSortItem(i, 'notes'); }
function saveSortNote(i) { saveSortItem(i, 'notes'); }
function addSortNote()    { addSortItem('notes'); }

function sortDragStart(e) {
  sortDragSrc = e.currentTarget;
  e.currentTarget.style.opacity = '0.4';
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', e.currentTarget.dataset.i);
}
function sortDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  document.querySelectorAll('.sort-item').forEach(el => el.classList.remove('drag-over'));
  e.currentTarget.classList.add('drag-over');
}
function sortDrop(e, type) {
  e.preventDefault();
  const from = parseInt(e.dataTransfer.getData('text/plain'));
  const to   = parseInt(e.currentTarget.dataset.i);
  if (from === to) return;
  const list = type === 'presets' ? presetList : noteList;
  const [item] = list.splice(from, 1);
  list.splice(to, 0, item);
  if (type === 'presets') { savePresets(); renderPresetDropdown(); }
  else                    { saveNotes();   renderNoteSuggestions(); }
  renderSortList(type);
}
function sortDragEnd() {
  document.querySelectorAll('.sort-item').forEach(el => {
    el.style.opacity = '';
    el.classList.remove('drag-over');
  });
}

// init on load
renderPresetDropdown();
renderNoteSuggestions();

// ─── REMINDER SYSTEM ──────────────────────────────────
let remindId = null;
let rmCalYear = 0, rmCalMonth = 0;

function initRmTimePickers() {
  const hSel = document.getElementById('rm-hour');
  const mSel = document.getElementById('rm-minute');
  if (hSel.options.length) return;
  for (let h = 0; h < 24; h++) {
    const o = document.createElement('option');
    o.value = String(h).padStart(2,'0');
    o.textContent = String(h).padStart(2,'0') + ':00';
    hSel.appendChild(o);
  }
  for (let m = 0; m < 60; m += 5) {
    const o = document.createElement('option');
    o.value = String(m).padStart(2,'0');
    o.textContent = ':' + String(m).padStart(2,'0');
    mSel.appendChild(o);
  }
  hSel.value = '09'; mSel.value = '00';
}

function openRemindModalWithPicker(id) {
  openRemindModal(id);
  setTimeout(() => openRmDatePicker(), 50);
}

function openRmDatePicker() {
  const popup = document.getElementById('rm-datepicker-popup');
  if (popup.style.display !== 'none') { popup.style.display = 'none'; return; }
  initRmTimePickers();
  const now = new Date();
  const cur = document.getElementById('rm-remind-at').value;
  if (cur) {
    const d = new Date(cur);
    rmCalYear = d.getFullYear(); rmCalMonth = d.getMonth();
    document.getElementById('rm-hour').value = String(d.getHours()).padStart(2,'0');
    const rounded = Math.floor(d.getMinutes()/5)*5;
    document.getElementById('rm-minute').value = String(rounded).padStart(2,'0');
    rmCalSelectedDate = `${rmCalYear}-${String(rmCalMonth+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  } else {
    rmCalYear = now.getFullYear(); rmCalMonth = now.getMonth();
    rmCalSelectedDate = null;
    document.getElementById('rm-hour').value = String(now.getHours()).padStart(2,'0');
    document.getElementById('rm-minute').value = '00';
  }
  renderRmCal();
  popup.style.display = 'block';
}

let rmCalSelectedDate = null;

function renderRmCal() {
  const monthNames = ['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'];
  document.getElementById('rm-cal-title').textContent = `${monthNames[rmCalMonth]} ${rmCalYear}`;
  // Day headers
  const headers = document.getElementById('rm-cal-headers');
  if (headers && !headers.children.length) {
    ['א','ב','ג','ד','ה','ו','ש'].forEach(d => {
      const el = document.createElement('div');
      el.style.cssText = 'text-align:center;font-size:10px;color:var(--text3);padding:2px 0;';
      el.textContent = d;
      headers.appendChild(el);
    });
  }
  const grid = document.getElementById('rm-cal-grid');
  grid.innerHTML = '';
  const first = new Date(rmCalYear, rmCalMonth, 1).getDay(); // 0=Sun
  const days = new Date(rmCalYear, rmCalMonth+1, 0).getDate();
  const today = new Date(); today.setHours(0,0,0,0);
  // empty cells
  for (let i = 0; i < first; i++) grid.innerHTML += `<div></div>`;
  for (let d = 1; d <= days; d++) {
    const dateStr = `${rmCalYear}-${String(rmCalMonth+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const isPast = new Date(dateStr) < today;
    const isSel = dateStr === rmCalSelectedDate;
    const isToday = new Date(dateStr).getTime() === today.getTime();
    grid.innerHTML += `<div onclick="${isPast ? '' : `rmPickDate('${dateStr}')`}" style="
      text-align:center;padding:5px 2px;border-radius:6px;font-size:12px;cursor:${isPast?'default':'pointer'};
      background:${isSel?'var(--orange)':isToday?'rgba(255,159,10,0.15)':'transparent'};
      color:${isSel?'#fff':isPast?'var(--text3)':isToday?'var(--orange)':'var(--text)'};
      font-weight:${isSel||isToday?'700':'400'};
      transition:background 0.12s;
    " ${!isPast&&!isSel?`onmouseover="this.style.background='rgba(255,255,255,0.07)'" onmouseout="this.style.background='transparent'"`:''}>${d}</div>`;
  }
}

function rmCalNav(dir) {
  rmCalMonth += dir;
  if (rmCalMonth > 11) { rmCalMonth = 0; rmCalYear++; }
  if (rmCalMonth < 0)  { rmCalMonth = 11; rmCalYear--; }
  renderRmCal();
}

function rmPickDate(dateStr) {
  rmCalSelectedDate = dateStr;
  renderRmCal();
}

function confirmRmDate() {
  if (!rmCalSelectedDate) return;
  const h = document.getElementById('rm-hour').value;
  const m = document.getElementById('rm-minute').value;
  const val = `${rmCalSelectedDate}T${h}:${m}`;
  document.getElementById('rm-remind-at').value = val;
  updateRmDtLabel();
  document.getElementById('rm-datepicker-popup').style.display = 'none';
}

function updateRmDtLabel() {
  const val = document.getElementById('rm-remind-at').value;
  const lbl = document.getElementById('rm-dt-label');
  if (!val) { lbl.textContent = lang==='he' ? 'לחץ לבחירת תאריך ושעה' : 'Click to pick date & time'; lbl.style.color = 'var(--text2)'; return; }
  const d = new Date(val);
  lbl.textContent = d.toLocaleString(lang==='he' ? 'he-IL' : 'en-GB', { weekday:'short', day:'numeric', month:'long', hour:'2-digit', minute:'2-digit' });
  lbl.style.color = 'var(--orange)';
}

function clearRmDate() {
  document.getElementById('rm-remind-at').value = '';
  rmCalSelectedDate = null;
  document.getElementById('rm-datepicker-popup').style.display = 'none';
  updateRmDtLabel();
}

function reminderLabel(task) {
  const rt = resolvedRemindTime(task);
  if (!rt) return '';
  const now = Date.now();
  const fired = task.remindFired;
  const diff = rt - now;
  const soon = diff > 0 && diff < 3600000 * 2;
  const overdue = diff < 0 && !fired;
  const color = fired ? 'var(--text3)' : overdue ? 'var(--red)' : soon ? 'var(--orange)' : 'var(--text2)';
  const icon = fired ? '✅' : '⏰';
  const label = fired ? (lang==='he' ? 'תזכורת נשלחה' : 'Reminder sent') : formatRemindTime(rt);
  return `<div onclick="event.stopPropagation();openRemindModal(${task.id})" title="${lang==='he' ? 'לחץ לעריכת תזכורת' : 'Edit reminder'}" style="font-size:10px;color:${color};margin-top:4px;display:inline-flex;align-items:center;gap:4px;cursor:pointer;padding:2px 6px 2px 2px;border-radius:5px;transition:background 0.15s;" onmouseover="this.style.background='rgba(255,159,10,0.1)'" onmouseout="this.style.background='transparent'">${icon} ${lang==='he' ? 'תזכורת' : 'Reminder'}: ${label} ✎</div>`;
}

function resolvedRemindTime(task) {
  if (task.remindAt) return new Date(task.remindAt).getTime();
  if (task.remindBeforeVal && task.due) {
    const dueTs = new Date(task.due + 'T00:00:00').getTime();
    const ms = task.remindBeforeUnit === 'days'
      ? task.remindBeforeVal * 86400000
      : task.remindBeforeVal * 3600000;
    return dueTs - ms;
  }
  return null;
}

function formatRemindTime(ts) {
  return new Date(ts).toLocaleString(lang === 'he' ? 'he-IL' : 'en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  });
}

function openRemindModal(id) {
  const task = tasks.find(t2 => t2.id === id);
  if (!task) return;
  remindId = id;
  const hasReminder = !!(task.remindAt || task.remindBeforeVal);
  document.getElementById('remind-modal-title').textContent = hasReminder ? (lang==='he' ? '✏️ ערוך תזכורת' : '✏️ Edit Reminder') : (lang==='he' ? '⏰ קבע תזכורת במייל' : '⏰ Set Email Reminder');
  document.getElementById('remind-clear-btn').style.display = hasReminder ? 'block' : 'none';
  document.getElementById('rm-remind-at').value = task.remindAt || '';
  document.getElementById('rm-before-val').value = task.remindBeforeVal || '';
  document.getElementById('rm-before-unit').value = task.remindBeforeUnit || 'hours';
  document.getElementById('rm-due-warning').style.display = (!task.due) ? 'block' : 'none';
  document.getElementById('rm-datepicker-popup').style.display = 'none';
  rmCalSelectedDate = null;
  updateRmDtLabel();
  document.getElementById('remind-modal').classList.add('show');
}

function clearReminder() {
  const task = tasks.find(t2 => t2.id === remindId);
  if (!task) return;
  task.remindAt = null;
  task.remindBeforeVal = null;
  task.remindFired = false;
  task.remindDismissed = false;
  save(); closeRemindModal(); render();
}

function closeRemindModal() {
  remindId = null;
  document.getElementById('remind-modal').classList.remove('show');
}

function saveReminder() {
  const task = tasks.find(t2 => t2.id === remindId);
  if (!task) return;
  task.remindAt = document.getElementById('rm-remind-at').value || null;
  const bv = document.getElementById('rm-before-val').value;
  task.remindBeforeVal = bv ? parseInt(bv) : null;
  task.remindBeforeUnit = document.getElementById('rm-before-unit').value;
  task.remindFired = false;
  task.remindDismissed = false;
  save(); closeRemindModal(); render();
}

function mailTaskReminder(task) {
  if (!task.emailTo || !task.emailTo.length) return;
  const subject = encodeURIComponent(`⏰ תזכורת — ${task.title}`);
  const body = encodeURIComponent(buildMailBody(task, true));
  const to = task.emailTo.join(',');
  window.location.href = `mailto:${to}?subject=${subject}&body=${body}`;
}

function playReminderChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const notes = [783.99, 1046.50]; // G5 → C6, soft rising ding
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.18);
      gain.gain.setValueAtTime(0, ctx.currentTime + i * 0.18);
      gain.gain.linearRampToValueAtTime(0.18, ctx.currentTime + i * 0.18 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 1.2);
      osc.start(ctx.currentTime + i * 0.18);
      osc.stop(ctx.currentTime + i * 0.18 + 1.2);
    });
  } catch(e) {}
}

function checkReminders() {
  const now = Date.now();
  let changed = false;
  tasks.forEach(task => {
    if (task.remindFired || task.done) return;
    const rt = resolvedRemindTime(task);
    if (!rt) return;
    if (now >= rt) {
      task.remindFired = true;
      task.remindDismissed = false;
      changed = true;
      if (task.emailTo && task.emailTo.length) {
        mailTaskReminder(task);
      }
    }
  });
  if (changed) { playReminderChime(); save(); render(); }
}

setInterval(checkReminders, 10000);
checkReminders();

// ─── DRAG & DROP ──────────────────────────────────────
let dragSrcId = null;
function dragStart(e, id) {
  dragSrcId = id;
  e.dataTransfer.effectAllowed = 'move';
  e.currentTarget.style.opacity = '0.4';
}
function dragEnd(e) {
  e.currentTarget.style.opacity = '';
  document.querySelectorAll('.task-card').forEach(c => c.classList.remove('drag-over'));
}
function dragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  e.currentTarget.classList.add('drag-over');
}
function dragLeave(e) {
  e.currentTarget.classList.remove('drag-over');
}
function dragDrop(e, targetId) {
  e.preventDefault();
  e.currentTarget.classList.remove('drag-over');
  if (dragSrcId === targetId) return;
  const srcIdx = tasks.findIndex(t2 => t2.id === dragSrcId);
  const tgtIdx = tasks.findIndex(t2 => t2.id === targetId);
  if (srcIdx === -1 || tgtIdx === -1) return;
  const [moved] = tasks.splice(srcIdx, 1);
  tasks.splice(tgtIdx, 0, moved);
  save(); render();
}

// ─── KEYBOARD SHORTCUTS ───────────────────────────────
document.addEventListener('keydown', e => {
  const tag = document.activeElement.tagName;
  const inInput = ['INPUT','TEXTAREA','SELECT'].includes(tag);
  // Esc — close any open modal / clear search
  if (e.key === 'Escape') {
    if (document.getElementById('edit-modal').classList.contains('show')) { closeEdit(); return; }
    if (document.getElementById('remind-modal').classList.contains('show')) { closeRemindModal(); return; }
    if (document.getElementById('modal').classList.contains('show')) { closeModal(); return; }
    const si = document.getElementById('search-input');
    if (si.value) { si.value = ''; setSearch(''); return; }
  }
  if (inInput) return;
  // N — focus title input
  if (e.key === 'n' || e.key === 'N') {
    e.preventDefault();
    document.getElementById('inp-title').focus();
  }
  // / — focus search
  if (e.key === '/') {
    e.preventDefault();
    document.getElementById('search-input').focus();
  }
  // Z — undo delete
  if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
    e.preventDefault();
    undoDel();
  }
});

// Fast visual check every second — just re-renders if a new alert is due
setInterval(() => {
  const now = Date.now();
  const hasNew = tasks.some(task =>
    !task.remindFired && !task.done && resolvedRemindTime(task) && now >= resolvedRemindTime(task)
  );
  if (hasNew) checkReminders();
}, 1000);

// ─── INLINE EDIT ──────────────────────────────────────
function startInlineEdit(id, field, el) {
  const task = tasks.find(t => t.id === id);
  if (!task || task.done) return;

  const isNote = field === 'note';
  const currentVal = task[field] || '';

  const input = document.createElement(isNote ? 'textarea' : 'input');
  input.className = 'inline-edit-input';
  input.value = currentVal;
  if (isNote) {
    input.rows = Math.max(2, currentVal.split('\n').length + 1);
    input.style.height = 'auto';
    input.style.minHeight = '40px';
  }

  el.replaceWith(input);
  input.focus();
  input.select();

  function commitEdit() {
    const val = input.value.trim();
    task[field] = val;
    save();
    render();
  }

  input.addEventListener('blur', commitEdit);
  input.addEventListener('keydown', e => {
    if (!isNote && e.key === 'Enter') { e.preventDefault(); commitEdit(); }
    if (e.key === 'Escape') { render(); }
  });
}

