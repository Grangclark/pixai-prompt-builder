document.addEventListener('DOMContentLoaded', () => {
  // 重み付け（強調・弱化）構文
  const weightUpBtn = document.getElementById('weightUpBtn');
  const weightDownBtn = document.getElementById('weightDownBtn');
  const wrapParenBtn = document.getElementById('wrapParenBtn');
  const unwrapBtn = document.getElementById('unwrapBtn');

  const exportBtn = document.getElementById('exportBtn');
  const importBtn = document.getElementById('importBtn');
  const importFileInput = document.getElementById('importFileInput');

  const openBulkModalBtn = document.getElementById('openBulkModalBtn');
  const bulkModal = document.getElementById('bulkModal');
  const closeBulkModalBtn = document.getElementById('closeBulkModalBtn');
  const cancelBulkBtn = document.getElementById('cancelBulkBtn');
  const bulkPromptInput = document.getElementById('bulkPromptInput');
  const stripWeightsCheckbox = document.getElementById('stripWeightsCheckbox');
  const parseBulkBtn = document.getElementById('parseBulkBtn');
  const bulkPreviewArea = document.getElementById('bulkPreviewArea');
  const bulkSummaryText = document.getElementById('bulkSummaryText');
  const bulkCheckAllBtn = document.getElementById('bulkCheckAllBtn');
  const bulkUncheckAllBtn = document.getElementById('bulkUncheckAllBtn');
  const bulkTagList = document.getElementById('bulkTagList');
  const registerBulkBtn = document.getElementById('registerBulkBtn');

  const editTagModal = document.getElementById('editTagModal');
  const closeEditModalBtn = document.getElementById('closeEditModalBtn');
  const cancelEditBtn = document.getElementById('cancelEditBtn');
  const editTagId = document.getElementById('editTagId');
  const editTagValue = document.getElementById('editTagValue');
  const editTagLabel = document.getElementById('editTagLabel');
  const editTagCategory = document.getElementById('editTagCategory');
  const saveEditTagBtn = document.getElementById('saveEditTagBtn');

  const clearSearchBtn = document.getElementById('clearSearchBtn');

  const editPresetModal = document.getElementById('editPresetModal');
  const closeEditPresetModalBtn = document.getElementById('closeEditPresetModalBtn');
  const cancelEditPresetBtn = document.getElementById('cancelEditPresetBtn');
  const editPresetId = document.getElementById('editPresetId');
  const editPresetName = document.getElementById('editPresetName');
  const editPresetPositive = document.getElementById('editPresetPositive');
  const editPresetNegative = document.getElementById('editPresetNegative');
  const saveEditPresetBtn = document.getElementById('saveEditPresetBtn');

  const leftPane = document.querySelector('.left-pane');
  const paneResizer = document.getElementById('paneResizer');

  const presetSearchInput = document.getElementById('presetSearchInput');
  const clearPresetSearchBtn = document.getElementById('clearPresetSearchBtn');

  const clearEditPresetPositiveBtn = document.getElementById('clearEditPresetPositiveBtn');
  const clearEditPresetNegativeBtn = document.getElementById('clearEditPresetNegativeBtn');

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

  const CATEGORIES = [
    'すべて', '★よく使う', '品質', '人物・表情', '髪・目', '服装',
    '構図', 'ポーズ', '背景・光', '道具', 'モーション', 'シーン', 'その他'
  ];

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

  // テキストエリアの末尾にプロンプトを合算（追記）するヘルパー
  const appendPromptText = (textarea, textToAdd) => {
    const cleanAdd = (textToAdd || '').trim().replace(/^,+/, '').trim();
    if (!cleanAdd) return;

    let current = textarea.value.trim();
    if (current.length === 0) {
      textarea.value = cleanAdd;
    } else {
      if (!current.endsWith(',')) {
        current += ',';
      }
      textarea.value = `${current} ${cleanAdd}`;
    }

    // 末尾にカンマ＋スペースがなければ揃える
    if (!textarea.value.trimEnd().endsWith(',')) {
      textarea.value = `${textarea.value.trimEnd()}, `;
    }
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

  // カテゴリタブ描画（件数バッジ付き）
  const renderCategoryTabs = () => {
    categoryTabs.innerHTML = '';
    CATEGORIES.forEach((cat) => {
      // そのカテゴリに属するタグ数をカウント
      let count = 0;
      if (cat === 'すべて') {
        count = tags.length;
      } else if (cat === '★よく使う') {
        count = tags.filter((t) => t.fav).length;
      } else {
        count = tags.filter((t) => t.category === cat).length;
      }

      const btn = document.createElement('button');
      btn.className = `cat-tab ${currentCategory === cat ? 'active' : ''}`;

      const nameSpan = document.createElement('span');
      nameSpan.textContent = cat;

      const countSpan = document.createElement('span');
      countSpan.className = 'cat-count';
      countSpan.textContent = count;

      btn.appendChild(nameSpan);
      btn.appendChild(countSpan);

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
    renderCategoryTabs(); // ← この1行を追加（バッジの件数を常に最新に保つ）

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

      // 編集ボタン
      const editBtn = document.createElement('button');
      editBtn.className = 'icon-btn';
      editBtn.textContent = '✎';
      editBtn.title = 'このタグを編集';
      editBtn.addEventListener('click', () => {
        openEditModal(tag);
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
      controls.appendChild(editBtn);
      controls.appendChild(delBtn);

      chip.appendChild(mainBtn);
      chip.appendChild(controls);
      tagGrid.appendChild(chip);
    });
  };

  // プリセット一覧描画（検索・★ピン留め対応）
  const renderPresets = () => {
    presetList.innerHTML = '';
    const keyword = presetSearchInput.value.trim().toLowerCase();

    // 検索キーワードで絞り込み（名前・ポジティブ・ネガティブを対象）
    const filtered = presets.filter((p) => {
      if (!keyword) return true;
      return (
        (p.name && p.name.toLowerCase().includes(keyword)) ||
        (p.positive && p.positive.toLowerCase().includes(keyword)) ||
        (p.negative && p.negative.toLowerCase().includes(keyword))
      );
    });

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.style.fontSize = '12px';
      empty.style.color = '#787c99';
      empty.style.padding = '8px 4px';
      empty.textContent = keyword
        ? '一致するプリセットがありません'
        : '保存済みプリセットはありません';
      presetList.appendChild(empty);
      return;
    }

    // ★ピン留めを上にまとめる（元の配列の並び順は維持）
    const pinned = filtered.filter((p) => p.fav);
    const others = filtered.filter((p) => !p.fav);
    const sorted = [...pinned, ...others];

    sorted.forEach((p) => {
      // 元の presets 配列の中でのインデックスを取得（↑↓の並び替え用）
      const originalIndex = presets.findIndex((x) => x.id === p.id);

      const item = document.createElement('div');
      item.className = `preset-item ${p.fav ? 'is-pinned' : ''}`;

      const name = document.createElement('div');
      name.className = 'preset-name';
      name.textContent = p.name;
      name.title = 'クリックで現在のプロンプトに追記（合算）';
      name.addEventListener('click', () => {
        appendPromptText(positivePrompt, p.positive);
        if (p.negative) {
          appendPromptText(negativePrompt, p.negative);
        }
        positivePrompt.focus();
        showToast(`プリセット「${p.name}」を追記しました`);
      });

      const actions = document.createElement('div');
      actions.className = 'preset-actions';

      // ★ピン留めボタン
      const favBtn = document.createElement('button');
      favBtn.className = `icon-btn fav ${p.fav ? 'is-fav' : ''}`;
      favBtn.textContent = p.fav ? '★' : '☆';
      favBtn.title = p.fav ? 'ピン留めを解除' : '上部にピン留め';
      favBtn.addEventListener('click', () => {
        p.fav = !p.fav;
        saveData();
        renderPresets();
      });

      // ▼ 追加：一番上へ移動ボタン
      const topBtn = document.createElement('button');
      topBtn.className = 'icon-btn';
      topBtn.textContent = '⤒';
      topBtn.title = '一番上へ移動';
      topBtn.disabled = !!keyword || originalIndex === 0;
      topBtn.addEventListener('click', () => {
        if (originalIndex <= 0) return;
        const [moved] = presets.splice(originalIndex, 1);
        presets.unshift(moved);
        saveData();
        renderPresets();
      });

      // 上へ移動ボタン（検索中は誤操作防止のため無効化）
      const upBtn = document.createElement('button');
      upBtn.className = 'icon-btn';
      upBtn.textContent = '↑';
      upBtn.title = 'ひとつ上へ移動';
      upBtn.disabled = !!keyword || originalIndex === 0;
      upBtn.addEventListener('click', () => {
        if (originalIndex <= 0) return;
        [presets[originalIndex - 1], presets[originalIndex]] = [
          presets[originalIndex],
          presets[originalIndex - 1]
        ];
        saveData();
        renderPresets();
      });

      // 下へ移動ボタン（検索中は誤操作防止のため無効化）
      const downBtn = document.createElement('button');
      downBtn.className = 'icon-btn';
      downBtn.textContent = '↓';
      downBtn.title = 'ひとつ下へ移動';
      downBtn.disabled = !!keyword || originalIndex === presets.length - 1;
      downBtn.addEventListener('click', () => {
        if (originalIndex < 0 || originalIndex >= presets.length - 1) return;
        [presets[originalIndex + 1], presets[originalIndex]] = [
          presets[originalIndex],
          presets[originalIndex + 1]
        ];
        saveData();
        renderPresets();
      });

      // 上書き読み込みボタン
      const replaceBtn = document.createElement('button');
      replaceBtn.className = 'icon-btn';
      replaceBtn.textContent = '⇄';
      replaceBtn.title = '現在の内容を消して上書き読み込み';
      replaceBtn.addEventListener('click', () => {
        positivePrompt.value = p.positive;
        negativePrompt.value = p.negative || '';
        showToast(`プリセット「${p.name}」で上書きしました`);
      });

      // 編集ボタン
      const editBtn = document.createElement('button');
      editBtn.className = 'icon-btn';
      editBtn.textContent = '✎';
      editBtn.title = 'このプリセットを編集';
      editBtn.addEventListener('click', () => {
        openEditPresetModal(p);
      });

      // 削除ボタン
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

      actions.appendChild(favBtn);
      actions.appendChild(topBtn);
      actions.appendChild(upBtn);
      actions.appendChild(downBtn);
      actions.appendChild(replaceBtn);
      actions.appendChild(editBtn);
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
// ファイル名に日付と時間を入れる (例: pixai-backup-2026-12-18_20-17-30.json)
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const timestamp =
      `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_` +
      `${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;

    const a = document.createElement('a');
    a.href = url;
    a.download = `pixai-backup-${timestamp}.json`;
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

  // ▼ 登録用カテゴリ一覧（タブ用の「すべて」「★よく使う」を除く）
  const TAG_CATEGORIES = [
    '品質', '人物・表情', '髪・目', '服装',
    '構図', 'ポーズ', '背景・光', '道具', 'モーション', 'シーン', 'その他'
  ];

  // 簡易キーワードによるカテゴリ自動判定
  const guessCategory = (tagText) => {
    const t = tagText.toLowerCase();
    if (/(masterpiece|best quality|highres|ultra detailed|absurdres|8k|4k|sharp focus|intricate|quality)/.test(t)) {
      return '品質';
    }
    if (/(hair|bangs|twintails|ponytail|braid|bob|eyes|iris|pupil|eyelashes|heterochromia)/.test(t)) {
      return '髪・目';
    }
    if (/(girl|boy|solo|face|smile|blush|grin|frown|cry|tears|angry|surprised|looking|mouth|lips|ears|cat ears|elf)/.test(t)) {
      return '人物・表情';
    }
    if (/(dress|uniform|shirt|skirt|jacket|coat|sweater|hoodie|jeans|shorts|socks|stockings|shoes|boots|ribbon|hat|glasses|bikini|swimsuit|kimono|armor|gloves)/.test(t)) {
      return '服装';
    }
    if (/(upper body|full body|cowboy shot|close-up|portrait|from above|from below|from behind|wide shot|dutch angle|bird's-eye|fisheye|pov)/.test(t)) {
      return '構図';
    }
    if (/(sitting|standing|lying|kneeling|squatting|leaning|arms up|crossed arms|hands on hips|hand on own|pose|v sign|peace sign)/.test(t)) {
      return 'ポーズ';
    }
    if (/(walking|running|jumping|flying|dancing|fighting|falling|eating|drinking|reading|writing|singing|sleeping|swimming|motion|dynamic)/.test(t)) {
      return 'モーション';
    }
    if (/(sword|gun|weapon|book|cup|umbrella|bag|phone|smartphone|camera|instrument|guitar|wand|staff|shield|holding|flower|bouquet)/.test(t)) {
      return '道具';
    }
    if (/(classroom|cafe|restaurant|bedroom|kitchen|library|shrine|temple|park|school|festival|battlefield|fantasy|cyberpunk|sci-fi|date|party)/.test(t)) {
      return 'シーン';
    }
    if (/(background|sky|cloud|sun|moon|star|night|sunset|sunrise|rain|snow|city|street|room|indoors|outdoors|forest|beach|ocean|lighting|shadow|depth of field|bokeh|cinematic|glow)/.test(t)) {
      return '背景・光';
    }
    return 'その他';
  };

  // 重み付けカッコを外すヘルパー
  const stripTagWeight = (raw) => {
    let s = raw.trim();
    // (tag:1.2) 形式
    const weightMatch = s.match(/^\((.+):[0-9]+(?:\.[0-9]+)?\)$/);
    if (weightMatch) {
      s = weightMatch[1].trim();
    }
    // 単純な (((tag))) や [[tag]] などを外す
    while (
      (s.startsWith('(') && s.endsWith(')')) ||
      (s.startsWith('[') && s.endsWith(']')) ||
      (s.startsWith('{') && s.endsWith('}'))
    ) {
      s = s.slice(1, -1).trim();
    }
    return s;
  };

  // 分解結果の保持用配列
  let parsedBulkItems = [];

  const updateRegisterBtnState = () => {
    const count = parsedBulkItems.filter((item) => item.checked).length;
    registerBulkBtn.disabled = count === 0;
    registerBulkBtn.textContent = count > 0
      ? `選択した ${count} 件を一括登録`
      : '選択したタグを一括登録';
  };

  const openBulkModal = () => {
    bulkModal.classList.remove('hidden');
    bulkPromptInput.focus();
  };

  const closeBulkModal = () => {
    bulkModal.classList.add('hidden');
  };

  const renderBulkList = () => {
    bulkTagList.innerHTML = '';
    const dupCount = parsedBulkItems.filter((i) => i.isDup).length;
    const newCount = parsedBulkItems.length - dupCount;
    bulkSummaryText.textContent = `合計 ${parsedBulkItems.length} 件（新規: ${newCount} 件 / 登録済み: ${dupCount} 件）`;

    parsedBulkItems.forEach((item) => {
      const row = document.createElement('div');
      row.className = `bulk-tag-row ${item.isDup ? 'is-dup' : ''}`;

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = item.checked;
      checkbox.addEventListener('change', () => {
        item.checked = checkbox.checked;
        updateRegisterBtnState();
      });

      const valSpan = document.createElement('span');
      valSpan.className = 'bulk-tag-value';
      valSpan.textContent = item.value;

      row.appendChild(checkbox);
      row.appendChild(valSpan);

      if (item.isDup) {
        const badge = document.createElement('span');
        badge.className = 'bulk-dup-badge';
        badge.textContent = '登録済み';
        row.appendChild(badge);
      }

      const labelInput = document.createElement('input');
      labelInput.type = 'text';
      labelInput.placeholder = '日本語メモ（任意）';
      labelInput.value = item.label;
      labelInput.addEventListener('input', () => {
        item.label = labelInput.value;
      });

      const catSelect = document.createElement('select');
      TAG_CATEGORIES.forEach((cat) => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        if (cat === item.category) opt.selected = true;
        catSelect.appendChild(opt);
      });
      catSelect.addEventListener('change', () => {
        item.category = catSelect.value;
      });

      row.appendChild(labelInput);
      row.appendChild(catSelect);
      bulkTagList.appendChild(row);
    });

    updateRegisterBtnState();
  };

  // イベント：分解ボタン
  parseBulkBtn.addEventListener('click', () => {
    const rawText = bulkPromptInput.value;
    if (!rawText.trim()) {
      showToast('プロンプトを貼り付けてください');
      return;
    }

    const shouldStrip = stripWeightsCheckbox.checked;
    const existingSet = new Set(tags.map((t) => t.value.toLowerCase()));
    const seenInBatch = new Set();

    // カンマまたは改行で分割
    const tokens = rawText.split(/[,\n\r]+/);
    parsedBulkItems = [];

    tokens.forEach((token) => {
      let cleaned = token.trim();
      if (!cleaned) return;
      if (shouldStrip) {
        cleaned = stripTagWeight(cleaned);
      }
      cleaned = cleaned.trim();
      if (!cleaned) return;

      const lower = cleaned.toLowerCase();
      // 同じ貼り付け文の中の重複を省く
      if (seenInBatch.has(lower)) return;
      seenInBatch.add(lower);

      const isDup = existingSet.has(lower);
      parsedBulkItems.push({
        value: cleaned,
        label: '',
        category: guessCategory(cleaned),
        isDup,
        checked: !isDup
      });
    });

    if (parsedBulkItems.length === 0) {
      showToast('取り込めるタグが見つかりませんでした');
      return;
    }

    bulkPreviewArea.classList.remove('hidden');
    renderBulkList();
  });

  // 全選択・全解除
  bulkCheckAllBtn.addEventListener('click', () => {
    parsedBulkItems.forEach((item) => {
      item.checked = !item.isDup;
    });
    renderBulkList();
  });

  bulkUncheckAllBtn.addEventListener('click', () => {
    parsedBulkItems.forEach((item) => {
      item.checked = false;
    });
    renderBulkList();
  });

  // 一括登録実行
  registerBulkBtn.addEventListener('click', () => {
    const toAdd = parsedBulkItems.filter((item) => item.checked);
    if (toAdd.length === 0) return;

    toAdd.forEach((item) => {
      tags.push({
        id: crypto.randomUUID(),
        value: item.value,
        label: item.label.trim(),
        category: item.category,
        fav: false
      });
    });

    saveData();
    renderTags();
    showToast(`${toAdd.length} 件のタグを一括登録しました！`);

    // リセットして閉じる
    bulkPromptInput.value = '';
    parsedBulkItems = [];
    bulkPreviewArea.classList.add('hidden');
    closeBulkModal();
  });

  // モーダル開閉イベント
  openBulkModalBtn.addEventListener('click', openBulkModal);
  closeBulkModalBtn.addEventListener('click', closeBulkModal);
  cancelBulkBtn.addEventListener('click', closeBulkModal);
  bulkModal.addEventListener('click', (e) => {
    if (e.target === bulkModal) closeBulkModal();
  });

  // ▼ タグ編集モーダルの制御
  const openEditModal = (tag) => {
    editTagId.value = tag.id;
    editTagValue.value = tag.value;
    editTagLabel.value = tag.label || '';
    editTagCategory.value = tag.category || 'その他';
    editTagModal.classList.remove('hidden');
    editTagLabel.focus(); // 日本語メモを書き足すことが多いのでここにフォーカス
  };

  const closeEditModal = () => {
    editTagModal.classList.add('hidden');
  };

  saveEditTagBtn.addEventListener('click', () => {
    const id = editTagId.value;
    const newValue = editTagValue.value.trim().replace(/,+$/, '');
    const newLabel = editTagLabel.value.trim();
    const newCategory = editTagCategory.value;

    if (!newValue) {
      showToast('英語タグは空にできません');
      return;
    }

    const target = tags.find((t) => t.id === id);
    if (!target) return;

    target.value = newValue;
    target.label = newLabel;
    target.category = newCategory;

    saveData();
    renderTags();
    closeEditModal();
    showToast(`「${newValue}」を更新しました`);
  });

  // モーダル内でEnterキーを押しても保存できるようにする
  [editTagValue, editTagLabel].forEach((input) => {
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        saveEditTagBtn.click();
      }
    });
  });

  closeEditModalBtn.addEventListener('click', closeEditModal);
  cancelEditBtn.addEventListener('click', closeEditModal);
  editTagModal.addEventListener('click', (e) => {
    if (e.target === editTagModal) closeEditModal();
  });

  // ▼ プリセット編集モーダルの制御
  const openEditPresetModal = (preset) => {
    editPresetId.value = preset.id;
    editPresetName.value = preset.name;
    editPresetPositive.value = preset.positive || '';
    editPresetNegative.value = preset.negative || '';
    editPresetModal.classList.remove('hidden');
    editPresetName.focus();
  };

  const closeEditPresetModal = () => {
    editPresetModal.classList.add('hidden');
  };

  saveEditPresetBtn.addEventListener('click', () => {
    const id = editPresetId.value;
    const newName = editPresetName.value.trim();
    const newPositive = editPresetPositive.value.trim();
    const newNegative = editPresetNegative.value.trim();

    if (!newName || !newPositive) {
      showToast('プリセット名とポジティブプロンプトを入力してください');
      return;
    }

    const target = presets.find((p) => p.id === id);
    if (!target) return;

    target.name = newName;
    target.positive = newPositive;
    target.negative = newNegative;

    saveData();
    renderPresets();
    closeEditPresetModal();
    showToast(`プリセット「${newName}」を更新しました`);
  });

  // 名前欄でEnterキーを押したら更新できるようにする
  editPresetName.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      saveEditPresetBtn.click();
    }
  });

  closeEditPresetModalBtn.addEventListener('click', closeEditPresetModal);
  cancelEditPresetBtn.addEventListener('click', closeEditPresetModal);

  // ▼ プリセット編集モーダル内のクリアボタン
  clearEditPresetPositiveBtn.addEventListener('click', () => {
    editPresetPositive.value = '';
    editPresetPositive.focus();
  });

  clearEditPresetNegativeBtn.addEventListener('click', () => {
    editPresetNegative.value = '';
    editPresetNegative.focus();
  });

  editPresetModal.addEventListener('click', (e) => {
    if (e.target === editPresetModal) closeEditPresetModal();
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
  // 検索入力時に×ボタンの表示・非表示を切り替えつつ絞り込み
  tagSearchInput.addEventListener('input', () => {
    clearSearchBtn.classList.toggle('hidden', tagSearchInput.value.length === 0);
    renderTags();
  });

  // ×ボタンで検索文字をクリアして再描画
  clearSearchBtn.addEventListener('click', () => {
    tagSearchInput.value = '';
    clearSearchBtn.classList.add('hidden');
    renderTags();
    tagSearchInput.focus();
  });

  // プリセット検索入力時に×ボタンの表示・非表示を切り替えつつ絞り込み
  presetSearchInput.addEventListener('input', () => {
    clearPresetSearchBtn.classList.toggle('hidden', presetSearchInput.value.length === 0);
    renderPresets();
  });

  // ×ボタンでプリセット検索文字をクリア
  clearPresetSearchBtn.addEventListener('click', () => {
    presetSearchInput.value = '';
    clearPresetSearchBtn.classList.add('hidden');
    renderPresets();
    presetSearchInput.focus();
  });

  // ▼ 左右ペインの幅リサイズ処理
  let isResizing = false;

  paneResizer.addEventListener('mousedown', () => {
    isResizing = true;
    paneResizer.classList.add('is-dragging');
    document.body.classList.add('is-resizing');
  });

  document.addEventListener('mousemove', (e) => {
    if (!isResizing) return;
    // 最小360px〜画面幅の70%までの範囲に制限
    const minWidth = 360;
    const maxWidth = Math.max(minWidth, Math.floor(window.innerWidth * 0.7));
    const newWidth = Math.min(Math.max(e.clientX, minWidth), maxWidth);
    leftPane.style.width = `${newWidth}px`;
  });

  document.addEventListener('mouseup', () => {
    if (!isResizing) return;
    isResizing = false;
    paneResizer.classList.remove('is-dragging');
    document.body.classList.remove('is-resizing');
    // 調整した幅を保存
    chrome.storage.local.set({ leftPaneWidth: parseInt(leftPane.style.width, 10) });
  });

  // ダブルクリックで初期幅（500px）にリセット
  paneResizer.addEventListener('dblclick', () => {
    leftPane.style.width = '500px';
    chrome.storage.local.set({ leftPaneWidth: 500 });
  });

  // 初期読み込み
  chrome.storage.local.get(['tags', 'presets', 'leftPaneWidth'], (res) => {
    if (res.leftPaneWidth) {
      leftPane.style.width = `${res.leftPaneWidth}px`;
    }
    tags = res.tags && res.tags.length > 0 ? res.tags : DEFAULT_TAGS;
    presets = res.presets || [];

    // 旧カテゴリ「構図・ポーズ」を自動で振り分け移行
    let migrated = false;
    tags.forEach((t) => {
      if (t.category === '構図・ポーズ') {
        t.category = guessCategory(t.value) === 'ポーズ' ? 'ポーズ' : '構図';
        migrated = true;
      }
    });

    if (!res.tags || migrated) saveData();
    renderCategoryTabs();
    renderTags();
    renderPresets();
  });
});