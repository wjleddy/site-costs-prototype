import { check, loadKeys, REPO, TOOL_VERSION } from './verify.js';

const $ = (id) => document.getElementById(id);
const DATA = `https://raw.githubusercontent.com/${REPO}/main/data/`;
const usd = (cents) => `$${(cents / 100).toFixed(2)}`;
const day = (iso) =>
  new Date(iso).toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC';

let bundle; // the signature that goes with the text in the box
let turn = 0; // only the latest check may draw its result

function seal(state, title, detail) {
  $('slip').dataset.state = state;
  $('title').textContent = title;
  $('detail').textContent = detail;
}

function row(name, amount, note) {
  const el = document.createElement('div');
  el.className = 'row';
  for (const [tag, text] of [['b', name], ['span', amount], ['small', note]]) {
    if (!text) continue;
    const part = document.createElement(tag);
    part.textContent = text;
    el.append(part);
  }
  return el;
}

function show(file) {
  $('site').textContent = file.site;
  $('rows').replaceChildren(
    ...file.costs.map((c) =>
      row(c.name, usd(c.monthlyCents),
        `Priced: ${usd(c.yearlyCents)} a year at ${c.registrar}’s public price, spread over 12 months`)),
    row('Total a month', usd(file.totalMonthlyCents)),
  );
}

async function run() {
  const mine = ++turn;
  $('rows').replaceChildren();
  $('site').textContent = '';
  $('why').textContent = '';
  seal('wait', 'Checking…', 'Comparing the file with its signature.');
  try {
    await loadKeys();
  } catch (e) {
    if (mine !== turn) return;
    seal('unknown', 'Couldn’t check', 'The public signing keys didn’t load, so this page can’t say either way. Try again.');
    $('why').textContent = String(e.message);
    return;
  }
  try {
    const file = await check(new TextEncoder().encode($('file').value), bundle);
    if (mine !== turn) return;
    seal('good', 'Signature valid', `GitHub signed these exact figures on ${day(file.generatedAt)}, and nothing has changed since.`);
    show(file);
  } catch (e) {
    if (mine !== turn) return;
    const wrongSigner = e.name === 'PolicyError';
    seal('bad', 'Don’t trust this file', wrongSigner
      ? 'It has a real GitHub signature, but the tool didn’t make it. Someone signed their own figures.'
      : 'It doesn’t match its signature, so it was changed after it was signed.');
    $('why').textContent = String(e.message);
  }
}

async function open(folder) {
  const mine = ++turn;
  $('rows').replaceChildren();
  seal('wait', 'Loading…', 'Fetching the file and its signature from GitHub.');
  try {
    const get = async (name) => {
      const res = await fetch(DATA + folder + name, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`${name}: ${res.status}`);
      return res.text();
    };
    const [text, signature] = await Promise.all([get('costs.json'), get('costs.sigstore.json')]);
    if (mine !== turn) return;
    $('file').value = text;
    bundle = JSON.parse(signature);
  } catch (e) {
    if (mine !== turn) return;
    seal('unknown', 'Couldn’t check', 'The file didn’t load, so this page can’t say either way. Try again.');
    $('why').textContent = String(e.message);
    return;
  }
  await run();
}

// On a phone the verdict sits above the buttons, so bring it back into view.
const reveal = () => {
  if ($('slip').getBoundingClientRect().top < 0) $('slip').scrollIntoView();
};
$('real').addEventListener('click', () => {
  reveal();
  open('');
});
$('forged').addEventListener('click', () => {
  reveal();
  open('forged/');
});
$('edit').addEventListener('click', () => {
  reveal();
  $('file').value = $('file').value.replace(/("(?:monthly|yearly|totalMonthly)Cents": )(\d+)/g, '$1$20');
  run();
});
let pause;
$('file').addEventListener('input', () => {
  clearTimeout(pause);
  pause = setTimeout(run, 400);
});
$('cmd').textContent = `gh attestation verify costs.json \\
  --repo ${REPO} \\
  --signer-workflow ${REPO}/.github/workflows/sign.yml \\
  --signer-digest ${TOOL_VERSION} \\
  --deny-self-hosted-runners`;
open('');
