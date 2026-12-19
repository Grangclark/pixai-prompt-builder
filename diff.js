const promptA = document.getElementById('promptA');
const promptB = document.getElementById('promptB');
const countA = document.getElementById('countA');
const countB = document.getElementById('countB');
const compareBtn = document.getElementById('compareBtn');
const swapBtn = document.getElementById('swapBtn');
const clearBtn = document.getElementById('clearBtn');
const sampleBtn = document.getElementById('sampleBtn');
const resultsArea = document.getElementById('resultsArea');
const summaryBar = document.getElementById('summaryBar');
const changedList = document.getElementById('changedList');
const addedList = document.getElementById('addedList');
const removedList = document.getElementById('removedList');
const sameList = document.getElementById('sameList');
const toggleSameBtn = document.getElementById('toggleSameBtn');
const inlineDiffA = document.getElementById('inlineDiffA');
const inlineDiffB = document.getElementById('inlineDiffB');

// タグ1つを { name, weight } に分解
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

// プロンプト全体を Map に変換
const parsePrompt = (text) => {
  const map = new Map();
  const tokens = text.split(/[,\n\r]+/);
  tokens.forEach((tok) => {
    const cleaned = tok.trim();
    if (!cleaned) return;
    const { name, weight } = parseSingleTag(cleaned);
    if (!name) return;
    map.set(name.toLowerCase(), { name, weight });
  });
  return map;
};

const fmtWeight = (w) => w.toFixed(2).replace(/\.00$/, '.0');

const renderComparison = () => {
  const mapA = parsePrompt(promptA.value);
  const mapB = parsePrompt(promptB.value);

  countA.textContent = `${mapA.size} タグ`;
  countB.textContent = `${mapB.size} タグ`;

  const changed = [];
  const added = [];
  const removed = [];
  const same = [];

  mapA.forEach((valA, key) => {
    if (!mapB.has(key)) {
      removed.push(valA);
    } else {
      const valB = mapB.get(key);
      if (Math.abs(valA.weight - valB.weight) > 0.001) {
        changed.push({
          name: valB.name,
          wA: valA.weight,
          wB: valB.weight,
          diff: Math.round((valB.weight - valA.weight) * 100) / 100
        });
      } else {
        same.push(valA);
      }
    }
  });

  mapB.forEach((valB, key) => {
    if (!mapA.has(key)) {
      added.push(valB);
    }
  });

  summaryBar.innerHTML = `
    <span class="summary-pill pill-changed">強度変更: ${changed.length}</span>
    <span class="summary-pill pill-added">追加: ${added.length}</span>
    <span class="summary-pill pill-removed">削除: ${removed.length}</span>
    <span class="summary-pill pill-same">共通: ${same.length}</span>
  `;

  // プロンプト本文のインライン色付け描画
  const renderInlineDiff = (rawText, container, side) => {
    container.innerHTML = '';
    const otherMap = side === 'A' ? mapB : mapA;
    const tokens = rawText.split(/[,\n\r]+/).map((t) => t.trim()).filter(Boolean);

    if (tokens.length === 0) {
      container.innerHTML = '<span class="empty-msg">（なし）</span>';
      return;
    }

    tokens.forEach((rawTok, idx) => {
      const { name, weight } = parseSingleTag(rawTok);
      const key = name.toLowerCase();
      const span = document.createElement('span');
      span.className = 'inline-tag';
      span.textContent = rawTok;

      if (!otherMap.has(key)) {
        span.classList.add(side === 'A' ? 'inline-removed' : 'inline-added');
      } else {
        const otherWeight = otherMap.get(key).weight;
        if (Math.abs(weight - otherWeight) > 0.001) {
          span.classList.add('inline-changed');
        } else {
          span.classList.add('inline-same');
        }
      }

      container.appendChild(span);
      if (idx < tokens.length - 1) {
        container.appendChild(document.createTextNode(', '));
      }
    });
  };

  renderInlineDiff(promptA.value, inlineDiffA, 'A');
  renderInlineDiff(promptB.value, inlineDiffB, 'B');

  // 強度変更
  changedList.innerHTML = '';
  if (changed.length === 0) {
    changedList.innerHTML = '<span class="empty-msg">強度が変更されたタグはありません</span>';
  } else {
    changed.forEach((item) => {
      const sign = item.diff > 0 ? '+' : '';
      const cls = item.diff > 0 ? 'delta-up' : 'delta-down';
      const chip = document.createElement('div');
      chip.className = 'diff-chip chip-changed';
      chip.innerHTML = `
        <span class="tag-name"></span>
        <span class="weight-badge">${fmtWeight(item.wA)} → ${fmtWeight(item.wB)} <strong class="${cls}">(${sign}${item.diff})</strong></span>
      `;
      chip.querySelector('.tag-name').textContent = item.name;
      changedList.appendChild(chip);
    });
  }

  // 追加
  addedList.innerHTML = '';
  if (added.length === 0) {
    addedList.innerHTML = '<span class="empty-msg">追加されたタグはありません</span>';
  } else {
    added.forEach((item) => {
      const chip = document.createElement('div');
      chip.className = 'diff-chip chip-added';
      chip.innerHTML = `<span class="tag-name"></span><span class="weight-badge">${fmtWeight(item.weight)}</span>`;
      chip.querySelector('.tag-name').textContent = item.name;
      addedList.appendChild(chip);
    });
  }

  // 削除
  removedList.innerHTML = '';
  if (removed.length === 0) {
    removedList.innerHTML = '<span class="empty-msg">削除されたタグはありません</span>';
  } else {
    removed.forEach((item) => {
      const chip = document.createElement('div');
      chip.className = 'diff-chip chip-removed';
      chip.innerHTML = `<span class="tag-name"></span><span class="weight-badge">${fmtWeight(item.weight)}</span>`;
      chip.querySelector('.tag-name').textContent = item.name;
      removedList.appendChild(chip);
    });
  }

  // 共通
  sameList.innerHTML = '';
  if (same.length === 0) {
    sameList.innerHTML = '<span class="empty-msg">共通のタグはありません</span>';
  } else {
    same.forEach((item) => {
      const chip = document.createElement('div');
      chip.className = 'diff-chip chip-same';
      chip.innerHTML = `<span class="tag-name"></span><span class="weight-badge">${fmtWeight(item.weight)}</span>`;
      chip.querySelector('.tag-name').textContent = item.name;
      sameList.appendChild(chip);
    });
  }

  resultsArea.classList.remove('hidden');
};

compareBtn.addEventListener('click', renderComparison);

swapBtn.addEventListener('click', () => {
  const tmp = promptA.value;
  promptA.value = promptB.value;
  promptB.value = tmp;
  if (!resultsArea.classList.contains('hidden')) renderComparison();
});

clearBtn.addEventListener('click', () => {
  promptA.value = '';
  promptB.value = '';
  countA.textContent = '0 タグ';
  countB.textContent = '0 タグ';
  resultsArea.classList.add('hidden');
});

sampleBtn.addEventListener('click', () => {
  promptA.value = 'masterpiece, best quality, 1girl, (long hair:1.2), blue eyes, school uniform, classroom, smile';
  promptB.value = 'masterpiece, best quality, (1girl:1.1), (long hair:1.4), blue eyes, sundress, sunset, beach, looking at viewer, smile';
  renderComparison();
});

toggleSameBtn.addEventListener('click', () => {
  sameList.classList.toggle('hidden');
});