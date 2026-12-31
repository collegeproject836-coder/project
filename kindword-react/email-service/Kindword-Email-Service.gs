/*
  KINDWORD EMAIL SERVICE
  Sends each application, with the résumé PDF attached, from your Gmail.

  SET UP (about 5 minutes)
  1. Open https://script.google.com and sign in with the Gmail that should send the emails.
  2. Click "New project". Delete what is there and paste in this whole file.
  3. In APPROVED below, list the hiring team and referrer emails that may receive applications.
  4. Click Deploy, New deployment. Click the gear icon and choose "Web app".
       Execute as: Me
       Who has access: Anyone
     Click Deploy and allow access when Google asks.
  5. Copy the Web app URL. It ends with /exec
  6. In Kindword, open Admin, Overview, Email service. Paste the URL and click Save and check.

  AFTER ANY CHANGE TO THIS FILE
  Click Deploy, Manage deployments, the pencil icon, Version: New version, Deploy.
  The URL stays the same.
*/

// Only these can receive email. Use a full address, or @company.com for everyone at a company.
// Do not list @gmail.com: strangers could then use your account to email anyone on Gmail.
const APPROVED = [
  // 'careers@company.com',
  // '@company.com',
];

const DAILY_LIMIT = 40;       // applications sent per day
const PER_PERSON_LIMIT = 5;   // applications per day from one applicant email
const MAX_PDF_MB = 5;

function doGet() {
  return reply({ ok: true, service: 'kindword' });
}

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.action === 'check') return reply({ ok: true, service: 'kindword', approved: APPROVED.length });
    return reply(sendApplication(d));
  } catch (err) {
    console.error(err);
    return reply({ ok: false, error: 'failed' });
  }
}

function sendApplication(d) {
  const key = String(d.key || '');
  if (!/^[\w-]{16,64}$/.test(key)) return { ok: false, error: 'bad' };

  const name = line(d.name, 80), email = line(d.email, 120), note = text(d.note, 800);
  const title = line(d.title, 80), company = line(d.company, 60);
  if (!name || !isEmail(email) || !note || !title || !company) return { ok: false, error: 'bad' };

  const asked = (Array.isArray(d.to) ? d.to : []).slice(0, 2).map(x => line(x, 120).toLowerCase()).filter(isEmail);
  const to = asked.filter((x, i) => isApproved(x) && asked.indexOf(x) === i);
  const refused = asked.filter(x => !isApproved(x));
  if (!to.length) return { ok: false, error: 'not-approved', refused: refused };

  let pdf = null;
  if (d.file && d.file.data) {
    const data = String(d.file.data);
    if (data.length > MAX_PDF_MB * 1024 * 1024 * 1.4) return { ok: false, error: 'file' };
    const bytes = Utilities.base64Decode(data);
    const starts = bytes.slice(0, 5).map(b => String.fromCharCode(b)).join('');
    if (starts !== '%PDF-' || bytes.length > MAX_PDF_MB * 1024 * 1024) return { ok: false, error: 'file' };
    const file = line(d.file.name, 100).replace(/[\\/:*?"<>|]/g, '_').replace(/\.pdf$/i, '') || 'Resume';
    pdf = Utilities.newBlob(bytes, 'application/pdf', file + '.pdf');
  }

  // One at a time, so a repeated click cannot send the same application twice.
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const cache = CacheService.getScriptCache();
    const before = cache.get('sent-' + key);
    if (before) return JSON.parse(before);

    const store = PropertiesService.getScriptProperties();
    const today = Utilities.formatDate(new Date(), 'UTC', 'yyyy-MM-dd');
    let used = JSON.parse(store.getProperty('used') || '{}');
    if (used.day !== today) used = { day: today, all: 0, by: {} };
    const who = email.toLowerCase();
    if (used.all >= DAILY_LIMIT || (used.by[who] || 0) >= PER_PERSON_LIMIT || MailApp.getRemainingDailyQuota() < to.length) {
      return { ok: false, error: 'limit' };
    }

    const cv = /^https:\/\/\S+$/.test(line(d.cv, 300)) ? line(d.cv, 300) : '';
    const skills = (Array.isArray(d.skills) ? d.skills : []).slice(0, 6).map(s => line(s, 60)).filter(Boolean);
    const ref = line(d.ref, 20).replace(/[^\w-]/g, '');
    const body = [
      'New application for ' + title + ' at ' + company, '',
      'Name: ' + name,
      'Email: ' + email,
      'Application ID: ' + ref,
      line(d.referrer, 170) ? 'Referrer: ' + line(d.referrer, 170) : '',
      skills.length ? 'Skills: ' + skills.join(', ') : '',
      cv ? 'Résumé link: ' + cv : '',
      pdf ? 'Résumé: attached' : '',
    ].filter((x, i) => x || i === 1).concat(['', 'Note from ' + name + ':', note, '',
      'Reply to this email to contact ' + name + '.',
      'Sent through Kindword. The applicant typed these details, so check them before you share anything private.']).join('\n');

    const mail = {
      to: to[0],
      subject: 'Application for ' + title + ' at ' + company + ' (' + ref + ')',
      body: body, name: 'Kindword', replyTo: email,
    };
    if (to[1]) mail.cc = to[1];
    if (pdf) mail.attachments = [pdf];
    MailApp.sendEmail(mail);

    const result = { ok: true, sent: to, refused: refused, attached: !!pdf };
    cache.put('sent-' + key, JSON.stringify(result), 21600);
    used.all++;
    used.by[who] = (used.by[who] || 0) + 1;
    store.setProperty('used', JSON.stringify(used));
    return result;
  } finally {
    lock.releaseLock();
  }
}

function isApproved(address) {
  return APPROVED.map(x => x.trim().toLowerCase()).some(x => x.charAt(0) === '@' ? address.endsWith(x) : address === x);
}
function isEmail(x) { return /^[^\s@,;:<>()"?&]+@[^\s@,;:<>()"?&]+\.[^\s@,;:<>()"?&]+$/.test(x); }
function line(x, max) { return String(x == null ? '' : x).replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').trim().slice(0, max); }
function text(x, max) { return String(x == null ? '' : x).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').trim().slice(0, max); }
function reply(x) { return ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON); }
