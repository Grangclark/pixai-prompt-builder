const inputPrompt = document.getElementById('inputPrompt');
const outputPrompt = document.getElementById('outputPrompt');
const inputCount = document.getElementById('inputCount');
const ignoreWeightCheckbox = document.getElementById('ignoreWeightCheckbox');
const keepRuleSelect = document.getElementById('keepRuleSelect');
const dedupeBtn = document.getElementById('dedupeBtn');
const copyBtn = document.getElementById('copyBtn');
const sampleBtn = document.getElementById('sampleBtn');
const clearBtn = document.getElementById('clearBtn');
const resultSection = document.getElementById('resultSection');
const summaryBar = document.getElementById('summaryBar');
const removedList = document.getElementById('removedList');
const toast = document.getElementById('toast');

let toastTimer = null;
const showToast = (msg) => {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 1800);
};

// タグ1つを { name, weight } に分解（diff.js と同じルール）
const parseSingleTag = (raw) => {
  let s = raw.trim();
  let weight = 1.0;

  while (s.startsWith('(') && s.endsWith(')')) {
    const inner = s.slice(1, -1).trim();
    const m = inner.match(/^(.*):([0-9]+(?:\.[0-9]+)?)$/);
    if (m) {
      s = m[1].trim();
      weight *= parseFloat(m[2]);
      break;
    }
    s = inner;
    weight *= 1.1;
  }

  while (s.startsWith('[') && s.endsWith(']')) {
    s = s.slice(1, -1).trim();
    weight *= 0.9;
  }

  weight = Math.round(weight * 100) / 100;
  return { name: s, weight };
};

const runDedupe = () => {
  const tokens = inputPrompt.value
    .split(/[,\n\r]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  inputCount.textContent = `${tokens.length} タグ`;

  if (tokens.length === 0) {
    resultSection.classList.add('hidden');
    return;
  }

  const ignoreWeight = ignoreWeightCheckbox.checked;
  const keepRule = keepRuleSelect.value;

  const seenMap = new Map(); // key -> { raw, name, weight, index }
  const result = [];
  const removed = [];

  tokens.forEach((raw) => {
    const { name, weight } = parseSingleTag(raw);
    const key = ignoreWeight ? name.toLowerCase() : raw.toLowerCase();

    if (!seenMap.has(key)) {
      const entry = { raw, name, weight, index: result.length };
      seenMap.set(key, entry);
      result.push(raw);
    } else {
      const existing = seenMap.get(key);
      if (keepRule === 'last') {
        removed.push(existing.raw);
        result[existing.index] = raw;
        existing.raw = raw;
        existing.weight = weight;
      } else if (keepRule === 'stronger' && weight > existing.weight) {
        removed.push(existing.raw);
        result[existing.index] = raw;
        existing.raw = raw;
        existing.weight = weight;
      } else {
        removed.push(raw);
      }
    }
  });

  outputPrompt.value = result.join(', ');

  summaryBar.innerHTML = `
    <span class="pill pill-info">元: ${tokens.length}</span>
    <span class="pill pill-kept">残ったタグ: ${result.length}</span>
    <span class="pill pill-removed">削除した重複: ${removed.length}</span>
  `;

  removedList.innerHTML = '';
  if (removed.length === 0) {
    removedList.innerHTML = '<span class="empty-msg">重複タグはありませんでした</span>';
  } else {
    removed.forEach((tag) => {
      const chip = document.createElement('span');
      chip.className = 'removed-chip';
      chip.textContent = tag;
      removedList.appendChild(chip);
    });
  }

  resultSection.classList.remove('hidden');
};

dedupeBtn.addEventListener('click', runDedupe);
ignoreWeightCheckbox.addEventListener('change', () => {
  if (!resultSection.classList.contains('hidden')) runDedupe();
});
keepRuleSelect.addEventListener('change', () => {
  if (!resultSection.classList.contains('hidden')) runDedupe();
});

copyBtn.addEventListener('click', async () => {
  if (!outputPrompt.value) return;
  try {
    await navigator.clipboard.writeText(outputPrompt.value);
    showToast('コピーしました！');
  } catch {
    outputPrompt.select();
    document.execCommand('copy');
    showToast('コピーしました！');
  }
});

sampleBtn.addEventListener('click', () => {
  inputPrompt.value =
    'masterpiece, best quality, 1girl, (long hair:1.2), blue eyes, school uniform, 1girl, long hair, (smile:1.1), smile, masterpiece';
  runDedupe();
});

clearBtn.addEventListener('click', () => {
  inputPrompt.value = '';
  outputPrompt.value = '';
  inputCount.textContent = '0 タグ';
  resultSection.classList.add('hidden');
});