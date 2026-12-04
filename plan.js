document.addEventListener('DOMContentLoaded', async () => {
  const app = window.SceneEnglish;
  let words = [];

  const dayDefinitions = [
    { day: 1, icon: '🛏', title: '从卧室开始', description: '认识起床、休息时最常见的物品。', href: 'scene.html?scene=bedroom', action: '进入卧室场景', requirements: [{ type: 'scene', scene: 'bedroom', target: 5, label: '认识5个卧室单词' }] },
    { day: 2, icon: '🍳', title: '走进厨房', description: '把餐具和厨电的英文放进熟悉空间。', href: 'scene.html?scene=kitchen', action: '进入厨房场景', requirements: [{ type: 'scene', scene: 'kitchen', target: 5, label: '认识5个厨房单词' }] },
    { day: 3, icon: '🛒', title: '完成一次购物', description: '从蔬果和日用品开始积累购物英语。', href: 'scene.html?scene=supermarket', action: '进入超市场景', requirements: [{ type: 'scene', scene: 'supermarket', target: 5, label: '认识5个超市单词' }] },
    { day: 4, icon: '🛋', title: '在客厅说英语', description: '学习休息、阅读和看电视时常见的表达。', href: 'scene.html?scene=livingroom', action: '进入客厅场景', requirements: [{ type: 'scene', scene: 'livingroom', target: 5, label: '认识5个客厅单词' }] },
    { day: 5, icon: '↻', title: '第一次巩固', description: '通过答题确认记忆，把薄弱单词送回复习。', href: 'practice.html', action: '完成一轮练习', requirements: [{ type: 'practice', target: 1, label: '完成1轮练习' }, { type: 'mastered', target: 5, label: '掌握5个单词' }] },
    { day: 6, icon: '♪', title: '从单词到句子', description: '听短语和完整句子，跟着节奏开口读出来。', href: 'scene.html?scene=kitchen#scene-phrases', action: '练习短语跟读', requirements: [{ type: 'phrases', target: 5, label: '跟读5组短语或句子' }] },
    { day: 7, icon: '★', title: '完成结营挑战', description: '用累计学习成果完成第一阶段的小结。', href: 'practice.html?range=all', action: '开始结营练习', requirements: [{ type: 'viewed', target: 30, label: '累计认识30个单词' }, { type: 'mastered', target: 10, label: '累计掌握10个单词' }, { type: 'practice', target: 3, label: '累计完成3轮练习' }] }
  ];

  try {
    words = await app.loadVocabulary();
    render();
    window.addEventListener('progresschange', render);
  } catch (error) {
    app.showToast('学习计划加载失败，请刷新后重试');
    console.error(error);
  }

  document.getElementById('start-plan').addEventListener('click', () => {
    const progress = app.getProgress();
    if (!progress.plan.startedAt) progress.plan.startedAt = new Date().toISOString();
    app.saveProgress(progress);
    app.showToast('7天计划已经开始，今天先认识5个卧室单词');
  });

  document.getElementById('plan-timeline').addEventListener('click', event => {
    const button = event.target.closest('[data-checkin-day]');
    if (!button || button.disabled) return;
    const day = Number(button.dataset.checkinDay);
    const progress = app.getProgress();
    const metrics = getMetrics(progress);
    const definition = dayDefinitions.find(item => item.day === day);
    const activeDay = getActiveDay(progress);
    if (!definition || day !== activeDay || !isDayReady(definition, metrics)) return;
    progress.plan.completedDays.push({ day, completedAt: new Date().toISOString() });
    if (day === 7) progress.plan.completedAt = new Date().toISOString();
    app.saveProgress(progress);
    app.showToast(day === 7 ? '恭喜完成7天计划！' : `第${day}天打卡成功，下一天已解锁`);
  });

  function getCompletedDayNumbers(progress) {
    return new Set((progress.plan?.completedDays || []).map(item => Number(item.day || item)).filter(Boolean));
  }

  function getActiveDay(progress) {
    const completed = getCompletedDayNumbers(progress);
    return dayDefinitions.find(item => !completed.has(item.day))?.day || 8;
  }

  function getMetrics(progress) {
    const viewedIds = new Set(Object.keys(progress.viewed || {}));
    const sceneViewed = {};
    Object.keys(app.SCENES).forEach(scene => {
      sceneViewed[scene] = words.filter(word => word.scene === scene && viewedIds.has(word.id)).length;
    });
    return {
      viewed: viewedIds.size,
      sceneViewed,
      mastered: progress.mastered.length,
      practice: progress.practiceResults.length,
      phrases: app.getListenedPhraseIds(progress).length
    };
  }

  function requirementValue(requirement, metrics) {
    if (requirement.type === 'scene') return metrics.sceneViewed[requirement.scene] || 0;
    return metrics[requirement.type] || 0;
  }

  function isDayReady(definition, metrics) {
    return definition.requirements.every(requirement => requirementValue(requirement, metrics) >= requirement.target);
  }

  function render() {
    if (!words.length) return;
    const progress = app.getProgress();
    const started = Boolean(progress.plan.startedAt);
    const completed = getCompletedDayNumbers(progress);
    const completedCount = completed.size;
    const activeDay = getActiveDay(progress);
    const metrics = getMetrics(progress);
    const nextDefinition = dayDefinitions.find(item => item.day === activeDay);

    document.getElementById('start-plan').hidden = started;
    const continueLink = document.getElementById('continue-plan');
    continueLink.hidden = !started || !nextDefinition;
    if (nextDefinition) {
      continueLink.href = nextDefinition.href;
      continueLink.textContent = `继续第${nextDefinition.day}天：${nextDefinition.title} →`;
    }
    document.getElementById('plan-ring').style.setProperty('--plan-progress', Math.round(completedCount / 7 * 100));
    document.getElementById('plan-ring-value').textContent = `${completedCount}/7`;
    document.getElementById('plan-completed-count').textContent = `${completedCount} / 7`;
    document.getElementById('plan-viewed-count').textContent = metrics.viewed;
    document.getElementById('plan-phrase-count').textContent = metrics.phrases;
    document.getElementById('plan-practice-count').textContent = metrics.practice;

    if (!started) {
      document.getElementById('plan-status-label').textContent = '尚未开始';
      document.getElementById('plan-next-title').textContent = '准备好就从第1天开始';
      document.getElementById('plan-next-summary').textContent = '今天只需要认识5个卧室单词。';
    } else if (nextDefinition) {
      const ready = isDayReady(nextDefinition, metrics);
      document.getElementById('plan-status-label').textContent = `进行中 · 第${nextDefinition.day}天`;
      document.getElementById('plan-next-title').textContent = nextDefinition.title;
      document.getElementById('plan-next-summary').textContent = ready ? '今日要求已经完成，可以打卡。' : nextDefinition.description;
    } else {
      document.getElementById('plan-status-label').textContent = '7天计划已完成';
      document.getElementById('plan-next-title').textContent = '第一阶段顺利结营';
      document.getElementById('plan-next-summary').textContent = '继续学习新词并按时复习，让记忆越来越稳。';
    }

    document.getElementById('plan-timeline').innerHTML = dayDefinitions.map(definition => {
      const done = completed.has(definition.day);
      const active = started && definition.day === activeDay;
      const locked = !done && !active;
      const ready = isDayReady(definition, metrics);
      const requirements = definition.requirements.map(requirement => {
        const current = requirementValue(requirement, metrics);
        const value = Math.min(current, requirement.target);
        return `<li class="${current >= requirement.target ? 'done' : ''}"><span>${current >= requirement.target ? '✓' : '○'}</span><div><b>${app.escapeHtml(requirement.label)}</b><small>${value}/${requirement.target}</small></div><i><em style="width:${Math.round(value / requirement.target * 100)}%"></em></i></li>`;
      }).join('');
      return `<article class="plan-day-card ${done ? 'completed' : ''} ${active ? 'active' : ''} ${locked ? 'locked' : ''}">
        <div class="plan-day-marker"><span>${done ? '✓' : definition.day}</span><i></i></div>
        <div class="plan-day-main">
          <div class="plan-day-heading"><span class="plan-day-icon">${definition.icon}</span><div><small>第${definition.day}天</small><h3>${app.escapeHtml(definition.title)}</h3><p>${app.escapeHtml(definition.description)}</p></div><b>${done ? '已打卡' : active ? (ready ? '可打卡' : '进行中') : '待解锁'}</b></div>
          <ul class="plan-requirements">${requirements}</ul>
          <div class="plan-day-actions">
            <a class="button button-ghost ${locked ? 'disabled' : ''}" href="${locked ? '#' : definition.href}" ${locked ? 'aria-disabled="true" tabindex="-1"' : ''}>${app.escapeHtml(definition.action)} →</a>
            <button class="button button-primary" type="button" data-checkin-day="${definition.day}" ${!active || !ready ? 'disabled' : ''}>${done ? '已完成' : ready ? '完成今日打卡' : '完成要求后打卡'}</button>
          </div>
        </div>
      </article>`;
    }).join('');

    document.getElementById('plan-finish').hidden = completedCount < 7;
  }
});
