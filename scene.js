document.addEventListener('DOMContentLoaded', async () => {
  const app = window.SceneEnglish;
  const params = new URLSearchParams(location.search);
  const sceneKey = app.SCENES[params.get('scene')] ? params.get('scene') : 'bedroom';
  let allWords = [];
  let hotspots = {};
  let allPhrases = [];
  let filterUnmastered = false;
  let hotspotsVisible = true;
  let sequenceWords = [];
  let sequenceIndex = -1;
  let missionQuestions = [];
  let missionIndex = -1;
  let missionMissed = false;
  let missionAnswers = [];

  const missionPanel = document.getElementById('scene-mission');
  const missionPlayButton = document.getElementById('mission-play');
  const missionExitButton = document.getElementById('mission-exit');
  const hotspotToggle = document.getElementById('toggle-hotspots');

  app.setupWordModal(() => {
    renderAll();
    updateSequenceControls();
  });
  document.getElementById('scene-select').addEventListener('change', event => {
    location.href = `scene.html?scene=${event.target.value}`;
  });
  document.getElementById('sidebar-filter').addEventListener('click', event => {
    filterUnmastered = !filterUnmastered;
    event.currentTarget.setAttribute('aria-pressed', String(filterUnmastered));
    event.currentTarget.textContent = filterUnmastered ? '显示全部' : '只看未掌握';
    renderWordList();
  });
  hotspotToggle.addEventListener('click', event => {
    hotspotsVisible = !hotspotsVisible;
    document.querySelectorAll('.hotspot').forEach(node => node.classList.toggle('hidden-hotspot', !hotspotsVisible));
    event.currentTarget.textContent = hotspotsVisible ? '隐藏热点' : '显示热点';
  });
  document.getElementById('start-sequence').addEventListener('click', startSequence);
  document.getElementById('sequence-prev').addEventListener('click', () => moveSequence(-1));
  document.getElementById('sequence-next').addEventListener('click', () => moveSequence(1));
  document.getElementById('start-mission').addEventListener('click', startMission);
  missionPlayButton.addEventListener('click', playMissionWord);
  missionExitButton.addEventListener('click', () => finishMission(false));

  try {
    [allWords, hotspots, allPhrases] = await Promise.all([
      app.loadVocabulary(),
      app.loadHotspots(),
      app.loadPhrases()
    ]);
    renderAll();
    renderPhraseGrid();
    document.getElementById('canvas-loading').hidden = true;
    const requestedWord = params.get('word');
    if (requestedWord) {
      const word = allWords.find(item => item.id === requestedWord && item.scene === sceneKey);
      if (word) setTimeout(() => openWord(word), 250);
    }
  } catch (error) {
    document.getElementById('canvas-loading').textContent = '场景数据加载失败，请刷新页面后重试。';
    document.getElementById('scene-phrase-grid').innerHTML = '<div class="empty-inline">短语数据加载失败，请刷新页面后重试。</div>';
    console.error(error);
  }

  function sceneWords() {
    return allWords.filter(word => word.scene === sceneKey);
  }

  function scenePhrases() {
    return allPhrases.filter(item => item.scene === sceneKey);
  }

  function renderAll() {
    const scene = app.SCENES[sceneKey];
    const words = sceneWords();
    const progress = app.getProgress();
    const mastered = words.filter(word => app.getWordStatus(word.id, progress) === 'mastered').length;
    document.title = `${scene.cn} ${scene.en} · 看图学英语`;
    document.getElementById('scene-cn').textContent = scene.cn;
    document.getElementById('scene-en').textContent = scene.en;
    document.getElementById('scene-description').textContent = scene.description;
    document.getElementById('scene-select').value = sceneKey;
    document.getElementById('scene-image').src = scene.image;
    document.getElementById('scene-image').alt = `${scene.cn}生活场景`;
    document.getElementById('scene-mastered').textContent = mastered;
    document.getElementById('scene-total').textContent = words.length;
    document.getElementById('word-count-label').textContent = `${words.length} 个`;
    document.getElementById('scene-progress-bar').style.width = `${Math.round(mastered / words.length * 100)}%`;
    renderHotspots();
    renderWordList();
    renderSceneTabs();
  }

  function renderHotspots() {
    const layer = document.getElementById('hotspot-layer');
    const progress = app.getProgress();
    const positions = hotspots[sceneKey] || {};
    layer.innerHTML = sceneWords().map(word => {
      const point = positions[word.hotspot];
      if (!point) return '';
      const status = app.getWordStatus(word.id, progress);
      return `<button class="hotspot ${status} ${hotspotsVisible ? '' : 'hidden-hotspot'}" style="left:${point.x}%;top:${point.y}%" type="button" data-id="${word.id}" data-label="${app.escapeHtml(word.word)}" aria-label="学习 ${app.escapeHtml(word.word)}，${app.escapeHtml(word.meaning)}"></button>`;
    }).join('');
    layer.querySelectorAll('.hotspot').forEach(button => button.addEventListener('click', () => {
      const word = allWords.find(item => item.id === button.dataset.id);
      if (missionIndex >= 0) answerMission(word, button);
      else openWord(word, button);
    }));
  }

  function renderWordList() {
    const progress = app.getProgress();
    let words = sceneWords();
    if (filterUnmastered) words = words.filter(word => app.getWordStatus(word.id, progress) !== 'mastered');
    const list = document.getElementById('scene-word-list');
    list.innerHTML = words.length ? words.map(word => {
      const status = app.getWordStatus(word.id, progress);
      const meta = app.STATUS_META[status];
      return `<button class="word-list-item ${status}" type="button" data-id="${word.id}"><span class="item-icon">${app.wordVisualHtml(word, 'list-object-image')}</span><div><strong>${app.escapeHtml(word.word)}</strong><small>${app.escapeHtml(word.meaning)}</small></div><span class="list-status ${meta.className}">${meta.label}</span></button>`;
    }).join('') : '<div class="empty-inline">这个场景的单词都掌握啦！</div>';
    list.querySelectorAll('.word-list-item').forEach(button => button.addEventListener('click', () => {
      if (missionIndex >= 0) {
        app.showToast('找物挑战中，请点击场景图里的物品');
        return;
      }
      openWord(allWords.find(word => word.id === button.dataset.id));
    }));
  }

  function renderSceneTabs() {
    document.getElementById('scene-tabs').innerHTML = Object.keys(app.SCENES).map(key => `<button class="scene-tab-dot ${key === sceneKey ? 'active' : ''}" data-scene="${key}" type="button" aria-label="切换到${app.SCENES[key].cn}"></button>`).join('');
    document.querySelectorAll('.scene-tab-dot').forEach(button => button.addEventListener('click', () => {
      location.href = `scene.html?scene=${button.dataset.scene}`;
    }));
  }

  function renderPhraseGrid() {
    const phrases = scenePhrases();
    const listenedIds = new Set(app.getListenedPhraseIds());
    const grid = document.getElementById('scene-phrase-grid');
    document.getElementById('scene-phrase-count').textContent = `${phrases.length} 组`;
    grid.innerHTML = phrases.length ? phrases.map((item, index) => `
      <article class="scene-phrase-card ${listenedIds.has(item.id) ? 'is-listened' : ''}">
        <div class="phrase-card-top"><span>${String(index + 1).padStart(2, '0')}<b>${listenedIds.has(item.id) ? '已听' : '未听'}</b></span><button type="button" data-phrase-index="${index}" data-audio-kind="phrase" aria-label="朗读短语 ${app.escapeHtml(item.phrase)}">▶ 听短语</button></div>
        <h3>${app.escapeHtml(item.phrase)}</h3>
        <strong>${app.escapeHtml(item.meaning)}</strong>
        <div class="phrase-sentence">
          <p>${app.escapeHtml(item.sentence)}</p>
          <small>${app.escapeHtml(item.sentenceMeaning)}</small>
          <div><button type="button" data-phrase-index="${index}" data-audio-kind="sentence">▶ 听例句</button><button type="button" data-phrase-index="${index}" data-audio-kind="sentence-slow">慢速</button></div>
        </div>
      </article>`).join('') : '<div class="empty-inline">这个场景的短语正在补充中。</div>';
    grid.querySelectorAll('[data-audio-kind]').forEach(button => button.addEventListener('click', () => {
      const item = phrases[Number(button.dataset.phraseIndex)];
      if (!item) return;
      const kind = button.dataset.audioKind === 'phrase' ? 'phrase' : 'sentence';
      app.recordPhraseListen(item.id, kind);
      const card = button.closest('.scene-phrase-card');
      card?.classList.add('is-listened');
      const status = card?.querySelector('.phrase-card-top span b');
      if (status) status.textContent = '已听';
      if (kind === 'phrase') app.speak(item.phrase, button, 0.82, item.audioAsset);
      else app.speak(item.sentence, button, button.dataset.audioKind === 'sentence-slow' ? 0.58 : 0.82, item.sentenceAudioAsset);
    }));
  }

  function startSequence() {
    if (missionIndex >= 0) finishMission(false);
    const progress = app.getProgress();
    const words = sceneWords();
    const pending = words.filter(word => app.getWordStatus(word.id, progress) !== 'mastered');
    sequenceWords = pending.length ? pending : words;
    sequenceIndex = 0;
    openWord(sequenceWords[sequenceIndex], null, true);
    app.showToast(pending.length ? '已从第一个未掌握单词开始' : '本场景已掌握，开始快速复习');
  }

  function moveSequence(offset) {
    if (!sequenceWords.length) return;
    sequenceIndex = Math.min(sequenceWords.length - 1, Math.max(0, sequenceIndex + offset));
    openWord(sequenceWords[sequenceIndex], null, true);
  }

  function updateSequenceControls() {
    const controls = document.getElementById('sequence-controls');
    if (!controls) return;
    controls.hidden = sequenceIndex < 0 || !sequenceWords.length;
    if (controls.hidden) return;
    document.getElementById('sequence-label').textContent = `${sequenceIndex + 1} / ${sequenceWords.length}`;
    document.getElementById('sequence-prev').disabled = sequenceIndex === 0;
    document.getElementById('sequence-next').disabled = sequenceIndex === sequenceWords.length - 1;
  }

  function startMission() {
    const positions = hotspots[sceneKey] || {};
    const available = sceneWords().filter(word => positions[word.hotspot]);
    const progress = app.getProgress();
    const learning = available.filter(word => app.getWordStatus(word.id, progress) !== 'mastered');
    const pool = learning.length >= 5 ? learning : available;
    missionQuestions = app.shuffled(pool).slice(0, Math.min(5, pool.length));
    if (!missionQuestions.length) {
      app.showToast('这个场景暂时没有可用的找物题目');
      return;
    }
    sequenceIndex = -1;
    sequenceWords = [];
    updateSequenceControls();
    missionIndex = 0;
    missionAnswers = [];
    missionPanel.hidden = false;
    missionPlayButton.hidden = false;
    missionExitButton.textContent = '退出挑战';
    document.getElementById('start-mission').textContent = '🎯 重新开始';
    hotspotsVisible = true;
    hotspotToggle.disabled = true;
    hotspotToggle.textContent = '挑战进行中';
    document.querySelectorAll('.hotspot').forEach(node => node.classList.remove('hidden-hotspot'));
    updateMissionQuestion(true);
  }

  function updateMissionQuestion(autoPlay) {
    const target = missionQuestions[missionIndex];
    if (!target) return;
    missionMissed = false;
    document.querySelectorAll('.hotspot').forEach(node => {
      node.classList.remove('mission-correct', 'mission-wrong');
      node.classList.toggle('mission-target-hitbox', node.dataset.id === target.id);
    });
    document.getElementById('mission-progress').textContent = `${missionIndex + 1} / ${missionQuestions.length}`;
    document.getElementById('mission-prompt').textContent = '请在场景图中找到你听到的物品';
    document.getElementById('mission-hint').textContent = `中文提示：${target.meaning}`;
    if (autoPlay) app.speak(target.word, missionPlayButton, 0.82, target.audioAsset);
  }

  function playMissionWord() {
    const target = missionQuestions[missionIndex];
    if (target) app.speak(target.word, missionPlayButton, 0.82, target.audioAsset);
  }

  function answerMission(word, button) {
    const target = missionQuestions[missionIndex];
    if (!target || !word) return;
    if (word.id !== target.id) {
      button.classList.add('mission-wrong');
      setTimeout(() => button.classList.remove('mission-wrong'), 500);
      if (!missionMissed) app.recordWordAnswer(target.id, false);
      missionMissed = true;
      document.getElementById('mission-prompt').textContent = '还不是这个物品，再听一次吧';
      app.speak(target.word, missionPlayButton, 0.82, target.audioAsset);
      return;
    }

    button.classList.add('mission-correct');
    app.recordWordAnswer(target.id, true);
    missionAnswers.push({ id: target.id, word: target.word, meaning: target.meaning, correct: !missionMissed });
    app.showToast(missionMissed ? `找到了：${target.word}` : `答对了：${target.word}`);
    if (missionIndex >= missionQuestions.length - 1) {
      finishMission(true);
      return;
    }
    missionIndex += 1;
    updateMissionQuestion(true);
  }

  function finishMission(completed) {
    app.stopSpeaking();
    if (completed) {
      const correct = missionAnswers.filter(item => item.correct).length;
      app.savePracticeResult({
        id: `scene-mission-${Date.now()}`,
        mode: 'scene-mission',
        scene: sceneKey,
        correct,
        total: missionAnswers.length,
        completedAt: new Date().toISOString(),
        answers: missionAnswers
      });
      document.getElementById('mission-progress').textContent = '完成';
      document.getElementById('mission-prompt').textContent = `挑战完成：${correct} / ${missionAnswers.length} 一次答对`;
      document.getElementById('mission-hint').textContent = correct === missionAnswers.length ? '太棒了，全部一次找对！' : '答错的单词已经加入复习。';
      missionPlayButton.hidden = true;
      missionExitButton.textContent = '关闭';
      document.getElementById('start-mission').textContent = '🎯 再来一轮';
    } else {
      missionPanel.hidden = true;
      document.getElementById('start-mission').textContent = '🎯 找物挑战';
    }
    missionIndex = -1;
    missionQuestions = [];
    missionMissed = false;
    hotspotToggle.disabled = false;
    hotspotToggle.textContent = hotspotsVisible ? '隐藏热点' : '显示热点';
    renderAll();
  }

  function openWord(word, source, fromSequence = false) {
    if (!word) return;
    if (!fromSequence) {
      sequenceIndex = -1;
      sequenceWords = [];
    }
    document.querySelectorAll('.hotspot').forEach(node => node.classList.toggle('active', node.dataset.id === word.id));
    app.openWordModal(word, { autoSpeak: Boolean(source) || fromSequence });
    updateSequenceControls();
  }
});
