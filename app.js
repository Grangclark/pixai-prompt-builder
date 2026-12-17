document.addEventListener('DOMContentLoaded', () => {
  // 重み付け（強調・弱化）構文
  const weightUpBtn = document.getElementById('weightUpBtn');
  const weightDownBtn = document.getElementById('weightDownBtn');
  const wrapParenBtn = document.getElementById('wrapParenBtn');
  const unwrapBtn = document.getElementById('unwrapBtn');

  const exportBtn = document.getElementById('exportBtn');
  const importBtn = document.getElementById('importBtn');
  const importFileInput = document.getElementById('importFileInput');

  // 初期データ（初回起動時のみセット）
  const DEFAULT_TAGS = [
    { id: '1', value: 'masterpiece', label: '傑作', category: '品質', fav: true },
    { id: '2', value: 'best quality', label: '最高品質', category: '品質', fav: true },
    { id: '3', value: 'ultra detailed', label: '超精細', category: '品質', fav: false },
    { id: '4', value: '1girl', label: '女の子1人', category: '人物・表情', fav: true },
    { id: '5', value: 'face', label: '顔', category: '人物・表情', fav: false },
    { id: '6', value: 'smile', label: '笑顔', category: '人物・表情', fav: false },
    { id: '7', value: 'looking at viewer', label: 'カメラ目線', category: '人物・表情', fav: true },
    { id: '8', value: 'long hair', label: 'ロングヘア', category: '髪・目', fav: false },
    { id: '9', value: 'blue eyes', label: '青い目', category: '髪・目', fav: false },
    { id: '10', value: 'school uniform', label: '制服', category: '服装', fav: false },
    { id: '11', value: 'upper body', label: '上半身', category: '構図・ポーズ', fav: false },
    { id: '12', value: 'cinematic lighting', label: '映画風の光', category: '背景・光', fav: false }
  ];

  const CATEGORIES = ['すべて', '★よく使う', '品質', '人物・表情', '髪・目', '服装', '構図・ポーズ', '背景・光', 'その他'];

  let tags = [];
  let presets = [];
  let currentCategory = 'すべて';

  // DOM要素
  const positivePrompt = document.getElementById('positivePrompt');
  const negativePrompt = document.getElementById('negativePrompt');
  const copyPosBtn = document.getElementById('copyPosBtn');
  const copyNegBtn = document.getElementById('copyNegBtn');
  const clearPosBtn = document.getElementById('clearPosBtn');
  const clearNegBtn = document.getElementById('clearNegBtn');

  const presetNameInput = document.getElementById('presetNameInput');
  const savePresetBtn = document.getElementById('savePresetBtn');
  const presetList = document.getElementById('presetList');

  const newTagValue = document.getElementById('newTagValue');
  const newTagLabel = document.getElementById('newTagLabel');
  const newTagCategory = document.getElementById('newTagCategory');
  const addTagBtn = document.getElementById('addTagBtn');

  const categoryTabs = document.getElementById('categoryTabs');
  const tagSearchInput = document.getElementById('tagSearchInput');
  const tagGrid = document.getElementById('tagGrid');
  const toast = document.getElementById('toast');

  // トースト通知
  let toastTimer;
  const showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add('hidden'), 1800);
  };

  // ストレージ保存
  const saveData = () => {
    chrome.storage.local.set({ tags, presets });
  };

  // 末尾に「tag, 」形式で追加する関数
  const appendTagToPrompt = (tagText) => {
    const cleanTag = tagText.trim().replace(/,+$/, '');
    if (!cleanTag) return;

    let current = positivePrompt.value.trim();
    if (current.length === 0) {
      positivePrompt.value = `${cleanTag}, `;
    } else {
      // 末尾がカンマで終わっていなければカンマを補完
      if (!current.endsWith(',')) {
        current += ',';
      }
      positivePrompt.value = `${current} ${cleanTag}, `;
    }
    positivePrompt.focus();
  };

// 対象範囲（選択範囲、または未選択なら末尾のタグ）を取得する
  const getTargetRange = (textarea) => {
    let start = textarea.selectionStart;
    let end = textarea.selectionEnd;
    const text = textarea.value;

    // テキストが選択されている場合はそのまま返す
    if (start !== end) {
      return { start, end };
    }

    // 未選択の場合は、テキスト末尾（またはカーソル直前）のカンマ区切り1タグを自動選択
    let cursor = start;
    // もし末尾に空白やカンマしかなければ、その直前まで戻る
    while (cursor > 0 && (text[cursor - 1] === ' ' || text[cursor - 1] === ',')) {
      cursor--;
    }
    const tagEnd = cursor;
    const lastComma = text.lastIndexOf(',', cursor - 1);
    let tagStart = lastComma === -1 ? 0 : lastComma + 1;

    // 先頭の空白をスキップ
    while (tagStart < tagEnd && text[tagStart] === ' ') {
      tagStart++;
    }

    return { start: tagStart, end: tagEnd };
  };

  // 重みを調整する関数 (delta: +0.1 または -0.1)
  const adjustWeight = (delta) => {
    const { start, end } = getTargetRange(positivePrompt);
    const selected = positivePrompt.value.slice(start, end).trim();

    if (!selected) {
      showToast('強調するタグを選択するか、タグを入力してください');
      return;
    }

    // すでに (tag:1.2) の形式かどうかチェック
    const weightRegex = /^\((.+):([0-9]+(?:\.[0-9]+)?)\)$/;
    const match = selected.match(weightRegex);

    let newText = '';
    if (match) {
      const innerTag = match[1].trim();
      const currentWeight = parseFloat(match[2]);
      const nextWeight = Math.round((currentWeight + delta) * 10) / 10;

      // 1.0 になったらカッコを外してシンプルに戻す
      if (nextWeight === 1.0) {
        newText = innerTag;
      } else {
        newText = `(${innerTag}:${Math.max(0.1, nextWeight).toFixed(1)})`;
      }
    } else {
      // 通常のタグから初めてボタンを押した場合
      const initialWeight = delta > 0 ? 1.1 : 0.9;
      // すでに単純な (tag) で囲まれていたら中身だけ取り出す
      const plainParenMatch = selected.match(/^\((.+)\)$/);
      const baseTag = plainParenMatch ? plainParenMatch[1].trim() : selected;
      newText = `(${baseTag}:${initialWeight.toFixed(1)})`;
    }

    // 置換して選択状態を維持（連続クリックできるようにする）
    positivePrompt.setRangeText(newText, start, end, 'select');
    positivePrompt.focus();
  };

  // シンプルな ( ) で囲む
  const wrapWithParens = () => {
    const { start, end } = getTargetRange(positivePrompt);
    const selected = positivePrompt.value.slice(start, end).trim();
    if (!selected) return;

    const newText = `(${selected})`;
    positivePrompt.setRangeText(newText, start, end, 'select');
    positivePrompt.focus();
  };

  // カッコ・数値を外す
  const unwrapWeight = () => {
    const { start, end } = getTargetRange(positivePrompt);
    const selected = positivePrompt.value.slice(start, end).trim();
    if (!selected) return;

    let newText = selected;
    const weightMatch = selected.match(/^\((.+):[0-9]+(?:\.[0-9]+)?\)$/);
    if (weightMatch) {
      newText = weightMatch[1].trim();
    } else if (selected.startsWith('(') && selected.endsWith(')')) {
      newText = selected.slice(1, -1).trim();
    }

    positivePrompt.setRangeText(newText, start, end, 'select');
    positivePrompt.focus();
  };

  // イベント登録
  weightUpBtn.addEventListener('click', () => adjustWeight(0.1));
  weightDownBtn.addEventListener('click', () => adjustWeight(-0.1));
  wrapParenBtn.addEventListener('click', wrapWithParens);
  unwrapBtn.addEventListener('click', unwrapWeight);

  // カテゴリタブ描画
  const renderCategoryTabs = () => {
    categoryTabs.innerHTML = '';
    CATEGORIES.forEach((cat) => {
      const btn = document.createElement('button');
      btn.className = `cat-tab ${currentCategory === cat ? 'active' : ''}`;
      btn.textContent = cat;
      btn.addEventListener('click', () => {
        currentCategory = cat;
        renderCategoryTabs();
        renderTags();
      });
      categoryTabs.appendChild(btn);
    });
  };

  // タグボタン一覧描画
  const renderTags = () => {
    const keyword = tagSearchInput.value.trim().toLowerCase();
    tagGrid.innerHTML = '';

    const filtered = tags.filter((t) => {
      const matchCat =
        currentCategory === 'すべて' ||
        (currentCategory === '★よく使う' ? t.fav : t.category === currentCategory);
      const matchSearch =
        t.value.toLowerCase().includes(keyword) ||
        (t.label && t.label.toLowerCase().includes(keyword));
      return matchCat && matchSearch;
    });

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.style.color = '#787c99';
      empty.textContent = '該当するタグがありません。上のフォームから追加できます。';
      tagGrid.appendChild(empty);
      return;
    }

    filtered.forEach((tag) => {
      const chip = document.createElement('div');
      chip.className = 'tag-chip';

      const mainBtn = document.createElement('button');
      mainBtn.className = 'tag-chip-btn';
      mainBtn.title = `クリックで「${tag.value}, 」を追加`;
      mainBtn.addEventListener('click', () => appendTagToPrompt(tag.value));

      const valEl = document.createElement('span');
      valEl.className = 'tag-chip-value';
      valEl.textContent = tag.value;
      mainBtn.appendChild(valEl);

      if (tag.label) {
        const labelEl = document.createElement('span');
        labelEl.className = 'tag-chip-label';
        labelEl.textContent = tag.label;
        mainBtn.appendChild(labelEl);
      }

      const controls = document.createElement('div');
      controls.className = 'tag-chip-controls';

      // お気に入り（★よく使う）切り替え
      const favBtn = document.createElement('button');
      favBtn.className = `icon-btn ${tag.fav ? 'fav-active' : ''}`;
      favBtn.textContent = tag.fav ? '★' : '☆';
      favBtn.title = 'よく使うに登録/解除';
      favBtn.addEventListener('click', () => {
        tag.fav = !tag.fav;
        saveData();
        renderTags();
      });

      // タグ削除
      const delBtn = document.createElement('button');
      delBtn.className = 'icon-btn delete';
      delBtn.textContent = '×';
      delBtn.title = 'このタグボタンを削除';
      delBtn.addEventListener('click', () => {
        if (confirm(`「${tag.value}」を削除しますか？`)) {
          tags = tags.filter((t) => t.id !== tag.id);
          saveData();
          renderTags();
        }
      });

      controls.appendChild(favBtn);
      controls.appendChild(delBtn);

      chip.appendChild(mainBtn);
      chip.appendChild(controls);
      tagGrid.appendChild(chip);
    });
  };

  // プリセット一覧描画
  const renderPresets = () => {
    presetList.innerHTML = '';
    if (presets.length === 0) {
      const empty = document.createElement('div');
      empty.style.color = '#787c99';
      empty.style.fontSize = '12px';
      empty.textContent = 'よく使うプロンプトの組み合わせを保存できます';
      presetList.appendChild(empty);
      return;
    }

    presets.forEach((p) => {
      const item = document.createElement('div');
      item.className = 'preset-item';

      const name = document.createElement('div');
      name.className = 'preset-name';
      name.textContent = p.name;
      name.title = 'クリックでプロンプト欄に読み込み';
      name.addEventListener('click', () => {
        positivePrompt.value = p.positive;
        negativePrompt.value = p.negative || '';
        showToast(`プリセット「${p.name}」を読み込みました`);
      });

      const actions = document.createElement('div');
      actions.className = 'preset-actions';

      const delBtn = document.createElement('button');
      delBtn.className = 'icon-btn delete';
      delBtn.textContent = '×';
      delBtn.title = '削除';
      delBtn.addEventListener('click', () => {
        if (confirm(`プリセット「${p.name}」を削除しますか？`)) {
          presets = presets.filter((x) => x.id !== p.id);
          saveData();
          renderPresets();
        }
      });

      actions.appendChild(delBtn);
      item.appendChild(name);
      item.appendChild(actions);
      presetList.appendChild(item);
    });
  };

  // イベント：新規タグボタン追加
  addTagBtn.addEventListener('click', () => {
    const value = newTagValue.value.trim().replace(/,+$/, '');
    const label = newTagLabel.value.trim();
    const category = newTagCategory.value;

    if (!value) {
      showToast('英語タグを入力してください');
      return;
    }

    tags.push({
      id: crypto.randomUUID(),
      value,
      label,
      category,
      fav: false
    });
    saveData();
    newTagValue.value = '';
    newTagLabel.value = '';
    renderTags();
    showToast(`「${value}」を追加しました`);
  });

  // ▼ エクスポート（JSONダウンロード）
  exportBtn.addEventListener('click', () => {
    const backupData = {
      app: 'PixAI Prompt Builder',
      version: '1.0',
      exportedAt: new Date().toISOString(),
      tags,
      presets
    };

    const json = JSON.stringify(backupData, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    // ファイル名に日付を入れる (例: pixai-backup-2026-12-17.json)
    const today = new Date().toISOString().slice(0, 10);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pixai-backup-${today}.json`;
    a.click();

    URL.revokeObjectURL(url);
    showToast('バックアップファイルを保存しました！');
  });

  // ▼ インポート（ボタンクリックでファイル選択を開く）
  importBtn.addEventListener('click', () => {
    importFileInput.value = ''; // 同じファイルを再選択できるようにリセット
    importFileInput.click();
  });

  importFileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target.result);

        // 最低限のデータ形式チェック
        if (!Array.isArray(data.tags) || !Array.isArray(data.presets)) {
          showToast('エラー：このアプリのバックアップ形式ではありません');
          return;
        }

        const shouldOverwrite = confirm(
          `読み込み成功（タグ: ${data.tags.length}件 / プリセット: ${data.presets.length}件）\n\n` +
          `「OK」：今のデータをすべて上書きして復元\n` +
          `「キャンセル」：今のデータに追加（重複IDはスキップ）`
        );

        if (shouldOverwrite) {
          tags = data.tags;
          presets = data.presets;
        } else {
          // 既存データにないIDのものだけを追加
          const existingTagIds = new Set(tags.map((t) => t.id));
          data.tags.forEach((t) => {
            if (!existingTagIds.has(t.id)) tags.push(t);
          });

          const existingPresetIds = new Set(presets.map((p) => p.id));
          data.presets.forEach((p) => {
            if (!existingPresetIds.has(p.id)) presets.push(p);
          });
        }

        saveData();
        renderTags();
        renderPresets();
        showToast('データの復元が完了しました！');
      } catch (err) {
        console.error(err);
        showToast('JSONファイルの読み込みに失敗しました');
      }
    };
    reader.readAsText(file);
  });

  // イベント：プリセット保存
  savePresetBtn.addEventListener('click', () => {
    const name = presetNameInput.value.trim();
    const positive = positivePrompt.value.trim();
    const negative = negativePrompt.value.trim();

    if (!name || !positive) {
      showToast('プリセット名とポジティブプロンプトを入力してください');
      return;
    }

    presets.unshift({
      id: crypto.randomUUID(),
      name,
      positive,
      negative
    });
    saveData();
    presetNameInput.value = '';
    renderPresets();
    showToast(`プリセット「${name}」を保存しました`);
  });

  // コピー・クリア
  copyPosBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(positivePrompt.value).then(() => {
      showToast('ポジティブプロンプトをコピーしました！');
    });
  });

  copyNegBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(negativePrompt.value).then(() => {
      showToast('ネガティブプロンプトをコピーしました！');
    });
  });

  clearPosBtn.addEventListener('click', () => (positivePrompt.value = ''));
  clearNegBtn.addEventListener('click', () => (negativePrompt.value = ''));
  tagSearchInput.addEventListener('input', renderTags);

  // 初期読み込み
  chrome.storage.local.get(['tags', 'presets'], (res) => {
    tags = res.tags && res.tags.length > 0 ? res.tags : DEFAULT_TAGS;
    presets = res.presets || [];
    if (!res.tags) saveData();
    renderCategoryTabs();
    renderTags();
    renderPresets();
  });
});