// ui.js - 界面渲染、设置/更新日志/联系开发者弹窗、局部 DOM 更新、Toast 与初始化启动
let toastTimer = null;

function showToast(msg, duration = 2600) {
  const el = document.getElementById('toastBox');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove('show');
  }, duration);
}

function copyToClipboard(text, successMsg, fallbackPromptTitle = '请手动复制以下内容（Ctrl+C / Cmd+C）：') {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text)
      .then(() => showToast(successMsg))
      .catch(() => window.prompt(fallbackPromptTitle, text));
  } else {
    window.prompt(fallbackPromptTitle, text);
  }
}

function showCritFlash(text) {
  const el = document.getElementById('critFlash');
  if (!el) return;
  el.textContent = text;
  setTimeout(() => { el.textContent = ''; }, 900);
}

function spawnClickFloat(text, isCrit = false) {
  if (state.settings && state.settings.floatText === false) return;
  const btn = document.getElementById('manualClickBtn');
  if (!btn) return;
  const rect = btn.getBoundingClientRect();

  const el = document.createElement('span');
  el.className = 'float-text' + (isCrit ? ' crit' : '');
  el.textContent = text;

  const offsetX = (Math.random() - 0.5) * 60;
  el.style.left = `${rect.left + rect.width / 2 + offsetX}px`;
  el.style.top = `${rect.top - 4}px`;
  document.body.appendChild(el);

  setTimeout(() => el.remove(), 660);
}

function triggerCritGlow() {
  const box = document.getElementById('energyDisplayBox');
  if (!box) return;
  box.classList.remove('crit-glow');
  void box.offsetWidth;
  box.classList.add('crit-glow');
}

function showModal(stamp, quote, reward, angryShake = false) {
  document.getElementById('modalStamp').textContent = stamp;
  document.getElementById('modalQuote').textContent = `“${quote}”`;
  document.getElementById('modalReward').textContent = reward;
  document.getElementById('muteModalCheck').checked = state.muteModal;
  document.getElementById('alvaModal').style.display = 'flex';

  const card = document.querySelector('#alvaModal .modal-card');
  if (card) {
    card.classList.remove('angry-shake');
    void card.offsetWidth;
    if (angryShake) card.classList.add('angry-shake');
  }
}

function closeModal() { document.getElementById('alvaModal').style.display = 'none'; }

function toggleMuteModal() {
  state.muteModal = document.getElementById('muteModalCheck').checked;
  saveGame();
  syncSettingsUI();
}

function toggleMuteModalSetting() {
  state.muteModal = !state.muteModal;
  saveGame();
  syncSettingsUI();
  showToast(state.muteModal ? '已静音退稿/答辩弹窗（仅写入日志）' : '已恢复退稿/答辩弹窗');
}

function updateMuteBtnUI() {
  const btn = document.getElementById('muteSfxBtn');
  if (btn && typeof SFX !== 'undefined') {
    btn.textContent = SFX.muted ? '🔇 静音' : '🔊 音效';
  }
  const setSfxBtn = document.getElementById('setSfxBtn');
  if (setSfxBtn && typeof SFX !== 'undefined') {
    setSfxBtn.textContent = SFX.muted ? '关' : '开';
    setSfxBtn.className = SFX.muted ? '' : 'primary';
  }
}

function handleToggleMute() {
  if (typeof SFX === 'undefined') return;
  SFX.toggleMute();
  updateMuteBtnUI();
  if (!SFX.muted) SFX.playClick();
  showToast(SFX.muted ? '已关闭实验台音效' : '已开启实验台音效');
}

function updateSaveTimeUI() {
  const el = document.getElementById('saveTimeDisplay');
  if (el) {
    el.textContent = lastSaveTime ? `上次保存：${lastSaveTime}` : '自动保存中';
  }
}

function applySettingsToDOM() {
  const s = state.settings || {};
  document.body.classList.toggle('compact-mode', !!s.compactMode);

  const tickerBar = document.getElementById('tickerBar');
  if (tickerBar) tickerBar.style.display = (s.showTicker === false) ? 'none' : 'flex';

  const compactBtn = document.getElementById('compactModeBtn');
  if (compactBtn) compactBtn.textContent = s.compactMode ? '简洁视图：开' : '简洁视图：关';

  const hideBtn = document.getElementById('hideBoughtBtn');
  if (hideBtn) hideBtn.textContent = s.hideBoughtLab ? '隐藏已购：开' : '隐藏已购：关';

  syncSettingsUI();
}

function syncSettingsUI() {
  const s = state.settings || {};
  const sciBtn = document.getElementById('setNotSciBtn');
  const cnBtn = document.getElementById('setNotCnBtn');
  if (sciBtn) sciBtn.classList.toggle('active-toggle', (s.notation || 'sci') === 'sci');
  if (cnBtn) cnBtn.classList.toggle('active-toggle', s.notation === 'cn');

  const setToggle = (id, on) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = on ? '开' : '关';
    el.className = on ? 'primary' : '';
  };
  setToggle('setCompactBtn', !!s.compactMode);
  setToggle('setHideBoughtBtn', !!s.hideBoughtLab);
  setToggle('setTickerBtn', s.showTicker !== false);
  setToggle('setFloatTextBtn', s.floatText !== false);
  setToggle('setMuteModalBtn', !!state.muteModal);
  setToggle('setSkipConfirmBtn', !!s.skipPrestigeConfirm);
  updateMuteBtnUI();
  updateSaveTimeUI();
}

function setNotation(mode) {
  state.settings.notation = mode;
  saveGame();
  syncSettingsUI();
  renderAll();
  showToast(mode === 'cn' ? '已切换为中文大数单位（万/亿/兆）' : '已切换为科学计数法');
}

function toggleCompactMode() {
  state.settings.compactMode = !state.settings.compactMode;
  saveGame();
  applySettingsToDOM();
}

function toggleHideBoughtLab() {
  state.settings.hideBoughtLab = !state.settings.hideBoughtLab;
  saveGame();
  applySettingsToDOM();
  renderLabUpgrades();
}

function toggleTickerSetting() {
  state.settings.showTicker = (state.settings.showTicker === false);
  saveGame();
  applySettingsToDOM();
}

function toggleFloatTextSetting() {
  state.settings.floatText = (state.settings.floatText === false);
  saveGame();
  applySettingsToDOM();
}

// --- 设置、更新日志、联系开发者弹窗 ---
function openSettingsModal() {
  syncSettingsUI();
  document.getElementById('settingsModal').style.display = 'flex';
}
function closeSettingsModal() {
  document.getElementById('settingsModal').style.display = 'none';
}

function openChangelogModal() {
  const box = document.getElementById('changelogContainer');
  box.innerHTML = (COPY.changelog || []).map(entry => `
    <div class="changelog-entry">
      <div class="between">
        <div>
          <strong class="mono" style="font-size:14px; color:var(--accent);">${entry.version}</strong>
          <span class="badge gold" style="margin-left:6px;">${entry.tag}</span>
        </div>
        <span class="muted mono">${entry.date}</span>
      </div>
      <ul>
        ${entry.items.map(item => `<li>${item}</li>`).join('')}
      </ul>
    </div>
  `).join('');
  document.getElementById('changelogModal').style.display = 'flex';
}
function closeChangelogModal() {
  document.getElementById('changelogModal').style.display = 'none';
}

function openAboutModal() {
  const info = COPY.about;
  const mailSubject = encodeURIComponent(`《${info.title}》${BALANCE.version} 反馈与建议`);
  const mailBody = encodeURIComponent(`你好！我在游玩 ${BALANCE.version} 时有以下反馈/建议：\n\n（如果是 Bug 反馈，欢迎在「设置 → 复制 Bug 诊断包」后粘贴在下方）\n`);
  const mailtoHref = `mailto:${info.developerEmail}?subject=${mailSubject}&body=${mailBody}`;

  document.getElementById('aboutContainer').innerHTML = `
    <div style="margin-bottom: 10px;">
      <strong style="font-size:15px; color:var(--text);">${info.title}</strong>
      <span class="badge" style="margin-left:6px;">${BALANCE.version}</span>
      <div class="muted" style="margin-top:3px;">${info.subtitle}</div>
    </div>
    <p style="margin: 8px 0; color: var(--text-soft); line-height: 1.6;">${info.intro}</p>

    <div class="contact-box">
      <h3 style="margin-bottom: 6px;">联系开发者 / 反馈与投稿</h3>
      <div class="muted" style="color: var(--text-soft); line-height: 1.55; margin-bottom: 10px;">${info.contactTip}</div>
      <div class="row" style="margin-bottom: 10px;">
        <span class="email-pill mono">${info.developerEmail}</span>
      </div>
      <div class="row">
        <button class="primary" onclick="handleCopyEmail()">📋 复制联系邮箱</button>
        <a class="btn-link" href="${mailtoHref}">✉️ 调用邮件客户端发送</a>
        <button onclick="handleCopyDiagnostic()">🩺 复制 Bug 诊断包</button>
      </div>
    </div>

    <div class="item-box" style="margin-top: 10px;">
      <div style="font-size:12px; color: var(--text-soft); line-height:1.55;">
        <div><strong>致谢：</strong>${info.credits}</div>
        <div style="margin-top:6px; color: var(--muted);"><strong>同人声明：</strong>${info.disclaimer}</div>
      </div>
    </div>
  `;
  document.getElementById('aboutModal').style.display = 'flex';
}
function closeAboutModal() {
  document.getElementById('aboutModal').style.display = 'none';
}

function handleCopyEmail() {
  copyToClipboard(COPY.about.developerEmail, `已复制开发者邮箱：${COPY.about.developerEmail}`);
}

function handleShareProgress() {
  const text = getShareText();
  copyToClipboard(text, '战绩分享文案已复制！快去群里晒给同好吧~', '复制以下战绩分享文案：');
}

function handleManualSave() {
  saveGame();
  showToast('实验进度已手动保存！');
}

function handleExportToBox() {
  const b64 = exportSaveString();
  const box = document.getElementById('saveDataBox');
  if (box) {
    box.value = b64;
    box.focus();
    box.select();
  }
  addLog('📋 已导出 Base64 存档代码。');
  copyToClipboard(b64, '存档代码已导出并复制到剪贴板！');
}

function handleCopyDiagnostic() {
  const report = getDiagnosticReport();
  copyToClipboard(report, 'Bug 诊断包（含版本号与存档）已复制，可直接粘贴到邮件中！', '请复制以下诊断信息：');
}

function handleImportFromBox() {
  const box = document.getElementById('saveDataBox');
  const raw = box ? box.value : '';
  const res = importSaveString(raw);
  if (!res.ok) {
    showToast(`导入失败：${res.msg}`, 3400);
    return;
  }

  document.getElementById('tuneGrowthMult').value = state.tuning.growthMult;
  document.getElementById('tuneThesisReq').value = state.tuning.thesisReq;
  document.getElementById('tuneDefenseReq').value = state.tuning.defenseReq;
  document.getElementById('tuneTimeScale').value = state.tuning.timeScale;
  applySettingsToDOM();
  setBuyMode(state.buyMode || 1);
  renderAll();
  closeSettingsModal();
  showToast('📂 存档导入成功！欢迎回到实验室。');
}

function switchTab(tab) {
  state.activeTab = tab;
  const tabs = ['lab', 'shop', 'auto', 'defense', 'ach'];
  for (const t of tabs) {
    const cap = t.charAt(0).toUpperCase() + t.slice(1);
    const panel = document.getElementById('tab' + cap);
    const btn = document.getElementById('tab' + cap + 'Btn');
    if (panel) panel.style.display = (tab === t) ? 'block' : 'none';
    if (btn) btn.classList.toggle('active-tab', tab === t);
  }
  renderAll();
}

function setBuyMode(mode) {
  state.buyMode = mode;
  document.getElementById('buy1Btn').classList.toggle('active-toggle', mode === 1);
  document.getElementById('buy10Btn').classList.toggle('active-toggle', mode === 10);
  document.getElementById('buyMaxBtn').classList.toggle('active-toggle', mode === 'max');
  renderUnits();
}

function toggleTuning() {
  const c = document.getElementById('tuningCard');
  c.style.display = c.style.display === 'none' ? 'block' : 'none';
}

function updateTuning() {
  state.tuning.growthMult = Math.max(0.5, parseFloat(document.getElementById('tuneGrowthMult').value) || 1);
  state.tuning.thesisReq = Math.max(500, parseFloat(document.getElementById('tuneThesisReq').value) || 2.5e7);
  state.tuning.defenseReq = Math.max(100, parseFloat(document.getElementById('tuneDefenseReq').value) || 10000);
  state.tuning.timeScale = Math.max(1, parseFloat(document.getElementById('tuneTimeScale').value) || 1);
  saveGame();
  renderAll();
}

function renderEventBanner() {
  const banner = document.getElementById('eventBanner');
  if (!pendingEvent) {
    banner.style.display = 'none';
    return;
  }
  const c = COPY.randomEvents[pendingEvent.data.id];
  banner.style.display = 'flex';
  document.getElementById('eventBannerTitle').textContent = `${c.title}（剩余 ${Math.ceil(pendingEvent.expireIn)}s）`;
  document.getElementById('eventBannerDesc').textContent = c.desc;
  document.getElementById('eventActionBtn').textContent = c.btnText;
}

function renderChallengeBanner() {
  const bar = document.getElementById('challengeBanner');
  if (!state.activeChallenge) {
    bar.style.display = 'none';
    return;
  }
  const id = state.activeChallenge;
  const c = COPY.challenges[id];
  const goal = getChallengeGoal(id);
  const canComplete = state.rp >= goal;
  const extraInfo = (id === 'ec2')
    ? ` · 当前高熵效率：${(getEntropyPenalty() * 100).toFixed(2)}%`
    : '';

  bar.style.display = 'flex';
  document.getElementById('chBannerTitle').textContent =
    `⚖️ 质询挑战中：${c.name} (${getChallengeComp(id) + 1}/5)${extraInfo}`;
  document.getElementById('chBannerProgress').textContent =
    `当前 RP：${formatNum(state.rp)} / 目标 RP：${formatNum(goal)}`;

  const compBtn = document.getElementById('chCompleteBtn');
  compBtn.disabled = !canComplete;
  compBtn.textContent = canComplete ? '🏆 达标！提交质询结果' : '尚未达标';
}

function renderBuffBar() {
  const bar = document.getElementById('buffBar');
  if (activeBuffs.length === 0) {
    if (bar.innerHTML !== '') bar.innerHTML = '';
    return;
  }
  bar.innerHTML = activeBuffs.map(b => {
    const tags = [];
    if (b.epsMult > 1) tags.push(`产能×${b.epsMult}`);
    if (b.clickMult > 1) tags.push(`点击×${b.clickMult}`);
    return `<span class="buff-pill">⚡ ${b.name} (${tags.join(' / ')}) · ${Math.ceil(b.remaining)}s</span>`;
  }).join('');
}

function setProgressBar(barId, textId, current, target) {
  const ratio = Math.max(0, Math.min(1, target > 0 ? current / target : 1));
  const pct = (ratio * 100).toFixed(1);
  const bar = document.getElementById(barId);
  const txt = document.getElementById(textId);
  if (bar) bar.style.width = `${pct}%`;
  if (txt) txt.textContent = `${pct}%`;
}

function renderTop() {
  const stage = (getLayerCount('L4') > 0) ? '阶段 IV · AI与前沿'
    : (getLayerCount('L3') > 0) ? '阶段 III · 自控与信息'
    : (getLayerCount('L2') > 0) ? '阶段 II · 经典电磁学'
    : '阶段 I · 民科悖论';

  document.getElementById('stageBadge').textContent = stage;
  document.getElementById('energyVal').textContent = formatNum(state.energy);
  document.getElementById('epsVal').textContent = formatNum(getEpS());
  document.getElementById('clickVal').textContent = formatNum(getClickPower());
  document.getElementById('reportVal').textContent = `${state.reports} (×${getReportMult().toFixed(1)})`;
  document.getElementById('rpVal').textContent = formatNum(state.rp);
  document.getElementById('ppVal').textContent = formatNum(state.pp);

  const defCountEl = document.getElementById('defenseCountBadge');
  if (defCountEl) defCountEl.textContent = `已答辩 ${state.defenses} 次`;

  const tabRpBadge = document.getElementById('tabRpBadge');
  if (tabRpBadge) tabRpBadge.textContent = formatNum(state.rp);
  const tabAchBadge = document.getElementById('tabAchBadge');
  if (tabAchBadge) {
    const visibleTotal = BALANCE.achievements.filter(a => !a.hidden || hasAchievement(a.id)).length;
    tabAchBadge.textContent = `${getAchievementCount()}/${visibleTotal}`;
  }

  // L1 实验报告
  const repReq = getReportReq();
  const repBtn = document.getElementById('reportBtn');
  repBtn.disabled = state.runEnergy < repReq;
  repBtn.textContent = state.runEnergy >= repReq
    ? `提交实验报告（倍率 → ×${(getReportMult() * (hasUpg('u_error') ? 2.5 : 2)).toFixed(1)}）`
    : `需本轮累计 ${formatNum(repReq)} E`;
  setProgressBar('reportProgBar', 'reportProgText', state.runEnergy, repReq);

  // L2 论文初稿
  const thesisReq = state.tuning.thesisReq || 2.5e7;
  const pendingRP = getPendingRP();
  const thBtn = document.getElementById('thesisBtn');
  thBtn.disabled = pendingRP <= 0;
  thBtn.textContent = pendingRP > 0
    ? `提交论文初稿 (+${formatNum(pendingRP)} RP)`
    : `需本轮累计 ${formatNum(thesisReq)} E`;
  setProgressBar('thesisProgBar', 'thesisProgText', state.runEnergy, thesisReq);

  // L3 正式答辩
  const defReq = state.tuning.defenseReq || 10000;
  const pendingPP = getPendingPP();
  const defBtn = document.getElementById('defenseBtn');
  defBtn.disabled = pendingPP <= 0;
  defBtn.textContent = pendingPP > 0
    ? `正式答辩 (+${formatNum(pendingPP)} PP)`
    : `需当前拥有 ${formatNum(defReq)} RP`;
  setProgressBar('defenseProgBar', 'defenseProgText', state.rp, defReq);

  const amText = (state.antimatter || 0) > 0
    ? `\n反物质异常产物：${state.antimatter} 份`
    : '';
  document.getElementById('prestigeHints').textContent =
    `本轮产出 ${formatNum(state.runEnergy)} · 历史总产出 ${formatNum(state.totalEnergy)} · 交论文 ${state.totalDrafts} 次${amText}`;

  const showL2 = isPrestigeVisible(2);
  const showL3 = isPrestigeVisible(3);
  const l2El = document.getElementById('prestigeItemL2');
  const l3El = document.getElementById('prestigeItemL3');
  if (l2El) l2El.style.display = showL2 ? '' : 'none';
  if (l3El) l3El.style.display = showL3 ? '' : 'none';

  const hiddenPrestigeCount = (!showL2 ? 1 : 0) + (!showL3 ? 1 : 0);
  const pHint = document.getElementById('prestigeHiddenHint');
  if (pHint) {
    if (hiddenPrestigeCount > 0) {
      pHint.style.display = '';
      pHint.textContent = `还有 ${hiddenPrestigeCount} 项更高阶学术推进待解锁（接近条件时自动显现）`;
    } else {
      pHint.style.display = 'none';
    }
  }

  renderBuffBar();
  renderChallengeBanner();

  const setDot = (btnId, tabName, show) => {
    const btn = document.getElementById(btnId);
    if (btn) btn.classList.toggle('has-dot', show && state.activeTab !== tabName);
  };
  setDot('tabShopBtn', 'shop', hasAffordableShop());
  setDot('tabAutoBtn', 'auto', hasAffordableAuto());
  setDot('tabDefenseBtn', 'defense', hasAffordableDefense());
}

// 局部更新常规实验升级（防止 100ms 刷新吞点击）
function renderLabUpgrades() {
  if (state.activeTab !== 'lab') return;
  const cardWrap = document.getElementById('labUpgradesCard');
  const container = document.getElementById('labUpgradesContainer');

  if (!container.dataset.initialized) {
    container.innerHTML = '';
    for (const upg of BALANCE.labUpgrades) {
      const c = COPY.labUpgrades[upg.id];
      const card = document.createElement('div');
      card.id = `lab-upg-card-${upg.id}`;
      card.className = 'upgrade-card';
      card.style.display = 'none';
      card.innerHTML = `
        <div>
          <div class="between">
            <strong>${c.name}</strong>
            <span class="badge gold mono" id="lab-upg-badge-${upg.id}"></span>
          </div>
          <div style="font-size:12px; margin-top:4px;">${c.desc}</div>
          <div class="luca-quote" style="margin-top:3px;">${c.flavor}</div>
        </div>
        <button id="lab-upg-btn-${upg.id}" onclick="buyLabUpgrade('${upg.id}')"></button>
      `;
      container.appendChild(card);
    }
    container.dataset.initialized = '1';
  }

  let unlockedCount = 0;
  const hideBought = !!(state.settings && state.settings.hideBoughtLab);
  for (const upg of BALANCE.labUpgrades) {
    const card = document.getElementById(`lab-upg-card-${upg.id}`);
    const unlocked = isLabUpgradeUnlocked(upg);
    if (unlocked) unlockedCount++;

    const bought = hasLabUpg(upg.id);
    const shouldShow = unlocked && !(hideBought && bought);
    card.style.display = shouldShow ? '' : 'none';
    if (!shouldShow) continue;

    const canAfford = !bought && state.energy >= upg.cost;
    card.classList.toggle('bought', bought);
    document.getElementById(`lab-upg-badge-${upg.id}`).textContent = bought ? '已生效' : `${formatNum(upg.cost)} E`;

    const btn = document.getElementById(`lab-upg-btn-${upg.id}`);
    btn.disabled = !canAfford;
    btn.className = canAfford ? 'primary' : '';
    btn.textContent = bought ? '已购入' : `消耗 ${formatNum(upg.cost)} 能量购买`;
  }

  if (cardWrap) {
    cardWrap.style.display = unlockedCount > 0 ? 'block' : 'none';
  }
}

// 局部更新实验组件（防止 100ms 刷新吞点击，且仅显示已触发或快要可触发的组件）
function renderUnits() {
  if (state.activeTab !== 'lab') return;
  const container = document.getElementById('unitsContainer');

  if (!container.dataset.initialized) {
    container.innerHTML = '';
    for (const u of BALANCE.units) {
      const c = COPY.units[u.id];
      const div = document.createElement('div');
      div.id = `unit-card-${u.id}`;
      div.className = `unit-card layer-${u.layerGroup}`;
      div.style.display = 'none';
      div.innerHTML = `
        <div class="unit-top">
          <div class="unit-info">
            <div class="unit-title-row">
              <span class="unit-name">${c.name}</span>
              <span class="badge ${u.layerGroup}">${c.layer}</span>
            </div>
            <div class="unit-meta-row mono" id="unit-meta-${u.id}"></div>
          </div>
          <button class="unit-buy-btn mono" id="unit-btn-${u.id}" onclick="buyUnit('${u.id}'); renderAll();"></button>
        </div>
        <div class="unit-flavor">
          <div class="luca-quote">${c.luca}</div>
          <div class="science">${c.science}</div>
        </div>
      `;
      container.appendChild(div);
    }
    const hint = document.createElement('div');
    hint.id = 'unitsHiddenHint';
    hint.className = 'muted';
    hint.style.cssText = 'text-align:center; padding:8px 4px 2px; font-size:12px; display:none;';
    container.appendChild(hint);
    container.dataset.initialized = '1';
  }

  let hiddenCount = 0;
  const totalEps = getEpS();
  for (let i = 0; i < BALANCE.units.length; i++) {
    const u = BALANCE.units[i];
    const card = document.getElementById(`unit-card-${u.id}`);
    const visible = isUnitVisible(u, i);
    card.style.display = visible ? '' : 'none';
    if (!visible) {
      hiddenCount++;
      continue;
    }

    const count = state.units[u.id] || 0;
    const info = getBulkBuyInfo(u, state.buyMode);
    const disabledByEc1 = (state.activeChallenge === 'ec1' && u.layerGroup === 'L1');
    const canAfford = !disabledByEc1 && info.count > 0 && state.energy >= info.cost;

    const unitEps = getUnitEpS(u);
    const pct = totalEps > 0 ? ((unitEps / totalEps) * 100).toFixed(1) : '0.0';
    const metaEl = document.getElementById(`unit-meta-${u.id}`);
    metaEl.textContent = `拥有 ${count} · 产出 ${formatNum(unitEps)}/s (${pct}%) · 里程碑 ×${getMilestoneMult(count).toFixed(1)} · r=${getEffectiveR(u).toFixed(3)}`;

    const btn = document.getElementById(`unit-btn-${u.id}`);
    btn.disabled = !canAfford;
    btn.className = `unit-buy-btn mono${canAfford ? ' primary' : ''}`;
    btn.textContent = disabledByEc1
      ? '质询挑战禁用'
      : `买 ${info.count > 0 ? info.count : 1} 个 (${formatNum(info.cost)})`;
  }

  const hintEl = document.getElementById('unitsHiddenHint');
  if (hintEl) {
    if (hiddenCount > 0) {
      hintEl.style.display = '';
      hintEl.textContent = `还有 ${hiddenCount} 项更高阶实验组件未显现（能量接近门槛时自动解锁）`;
    } else {
      hintEl.style.display = 'none';
    }
  }
}

function renderShop() {
  if (state.activeTab !== 'shop') return;
  document.getElementById('shopRpDisplay').textContent = formatNum(state.rp);
  document.getElementById('draftCountDisplay').textContent = state.totalDrafts;

  const container = document.getElementById('shopContainer');
  container.innerHTML = '';
  let hiddenCount = 0;

  for (const upg of BALANCE.rpUpgrades) {
    if (!isRpUpgradeVisible(upg)) {
      hiddenCount++;
      continue;
    }
    const c = COPY.rpUpgrades[upg.id];
    const lvl = getUpgLevel(upg.id);
    const isMaxed = !upg.repeatable && lvl > 0;
    const cost = upg.repeatable ? upg.baseCost * Math.pow(upg.costMult || 4, lvl) : upg.cost;
    const canAfford = !isMaxed && state.rp >= cost;

    const card = document.createElement('div');
    card.className = 'upgrade-card' + (isMaxed ? ' bought' : '');
    card.innerHTML = `
      <div>
        <div class="between">
          <strong>[${upg.tier}] ${c.name}${upg.repeatable ? ` (Lv.${lvl})` : ''}</strong>
          <span class="badge red mono">${isMaxed ? '已购入' : `${formatNum(cost)} RP`}</span>
        </div>
        <div style="font-size:12px; margin-top:5px;">${c.desc}</div>
        <div class="luca-quote" style="margin-top:4px;">${c.flavor}</div>
      </div>
      <button ${canAfford ? 'class="thesis-btn"' : ''} ${canAfford ? '' : 'disabled'} onclick="buyRpUpgrade('${upg.id}')">
        ${isMaxed ? '已生效' : `消耗 ${formatNum(cost)} RP 购买`}
      </button>
    `;
    container.appendChild(card);
  }

  if (hiddenCount > 0) {
    const hint = document.createElement('div');
    hint.className = 'muted';
    hint.style.cssText = 'grid-column: 1 / -1; text-align:center; padding:8px 4px 2px;';
    hint.textContent = `还有 ${hiddenCount} 项高阶红笔批注升级待解锁（RP 接近门槛时自动显现）`;
    container.appendChild(hint);
  }
}

function renderAuto() {
  if (state.activeTab !== 'auto') return;
  const container = document.getElementById('autoContainer');
  container.innerHTML = '';
  let hiddenCount = 0;

  for (const a of BALANCE.automators) {
    if (!isAutomatorVisible(a)) {
      hiddenCount++;
      continue;
    }
    const c = COPY.automators[a.id];
    const st = state.autos[a.id];
    const curInterval = BALANCE.autoIntervals[st.speedLvl || 0];
    const nextSpeedCost = BALANCE.autoSpeedCosts[st.speedLvl || 0];

    const div = document.createElement('div');
    div.className = 'item-box';
    div.innerHTML = `
      <div class="between">
        <div>
          <strong>${c.name}</strong>
          <span class="badge ${st.unlocked ? '' : 'red'} mono">
            ${st.unlocked ? (st.enabled ? `运行中 (${curInterval}s/次)` : `已暂停 (${curInterval}s/次)`) : `需 ${a.cost} RP 解锁`}
          </span>
          <div class="luca-quote" style="margin-top:3px;">${c.flavor}</div>
        </div>
        <div class="row">
          ${st.unlocked ? `
            ${nextSpeedCost !== undefined
              ? `<button ${state.rp >= nextSpeedCost ? 'class="thesis-btn"' : ''} ${state.rp >= nextSpeedCost ? '' : 'disabled'} onclick="upgradeAutoSpeed('${a.id}')">提速 (${nextSpeedCost} RP)</button>`
              : `<span class="badge gold">已满速</span>`}
            <button class="${st.enabled ? 'primary' : ''}" onclick="toggleAutomator('${a.id}')">${st.enabled ? '点击暂停' : '点击开启'}</button>
          ` : `
            <button ${state.rp >= a.cost ? 'class="thesis-btn"' : ''} ${state.rp >= a.cost ? '' : 'disabled'} onclick="unlockAutomator('${a.id}')">消耗 ${a.cost} RP 解锁</button>
          `}
        </div>
      </div>
    `;
    container.appendChild(div);
  }
  if (hiddenCount > 0) {
    const hint = document.createElement('div');
    hint.className = 'muted';
    hint.style.cssText = 'text-align:center; padding:8px 4px 2px;';
    hint.textContent = `还有 ${hiddenCount} 项高阶自动化模块待解锁（RP 或对应层级达标时自动显现）`;
    container.appendChild(hint);
  }
}

function renderDefense() {
  if (state.activeTab !== 'defense') return;
  const activeBranches = getActiveParadigmBranches().size;
  const maxBranches = getMaxParadigmBranches();
  document.getElementById('ttSummary').textContent =
    `可用学分：${getAvailableTT()} / ${getTotalTT()} TT · 分支上限：${activeBranches}/${maxBranches}（8次答辩双修，15次全修）`;

  document.getElementById('ttBuyRow').innerHTML = `
    <button ${state.energy >= getTTCost('e') ? 'class="primary"' : 'disabled'} onclick="buyTT('e')">用能量买 1 TT (${formatNum(getTTCost('e'))} E)</button>
    <button ${state.rp >= getTTCost('rp') ? 'class="thesis-btn"' : 'disabled'} onclick="buyTT('rp')">用 RP 买 1 TT (${formatNum(getTTCost('rp'))} RP)</button>
    <button ${state.pp >= getTTCost('pp') ? 'class="report-btn" style="width:auto;"' : 'disabled'} onclick="buyTT('pp')">用 PP 买 1 TT (${formatNum(getTTCost('pp'))} PP)</button>
    <button onclick="respecParadigms()">免费洗点 (Respec)</button>
  `;

  const pBox = document.getElementById('paradigmContainer');
  pBox.innerHTML = '';
  let hiddenParadigms = 0;
  for (const p of BALANCE.paradigms) {
    if (!isParadigmVisible(p)) {
      hiddenParadigms++;
      continue;
    }
    const c = COPY.paradigms[p.id];
    const bought = hasParadigm(p.id);
    const unlocked = !p.req || hasParadigm(p.req);
    const branchAllowed = canPickParadigmBranch(p.branch);
    const canBuy = !bought && unlocked && branchAllowed && getAvailableTT() >= p.costTT;
    let btnText = `消耗 ${p.costTT} TT 点亮`;
    if (bought) btnText = '生效中';
    else if (!unlocked) btnText = '需先点亮前置节点';
    else if (!branchAllowed) btnText = '已达分支上限（可洗点切换）';
    const card = document.createElement('div');
    card.className = 'upgrade-card' + (bought ? ' bought' : '');
    card.innerHTML = `
      <div>
        <div class="between">
          <strong>[${c.branch}] ${c.name}</strong>
          <span class="badge gold mono">${bought ? '已点亮' : `${p.costTT} TT`}</span>
        </div>
        <div style="font-size:12px; margin-top:4px;">${c.desc}</div>
        <div class="luca-quote" style="margin-top:3px;">${c.flavor}</div>
      </div>
      <button ${canBuy ? 'class="primary"' : 'disabled'} onclick="buyParadigm('${p.id}')">
        ${btnText}
      </button>
    `;
    pBox.appendChild(card);
  }
  if (hiddenParadigms > 0) {
    const hint = document.createElement('div');
    hint.className = 'muted';
    hint.style.cssText = 'grid-column: 1 / -1; text-align:center; padding:6px 4px 0;';
    hint.textContent = `点亮分支前置节点后，将自动显现对应 ${hiddenParadigms} 项进阶范式`;
    pBox.appendChild(hint);
  }

  const mBox = document.getElementById('milestoneContainer');
  mBox.innerHTML = COPY.defenseMilestones.map(m => {
    const reached = hasMilestone(m.req);
    const autoToggle = (m.req === 4 && reached)
      ? `<button class="${state.autoThesisEnabled ? 'primary' : ''}" onclick="toggleAutoThesis()" style="margin-left:8px;">自动交论文：${state.autoThesisEnabled ? '开' : '关'}</button>`
      : '';
    return `
      <div class="item-box" style="${reached ? 'border-color: rgba(52, 211, 153, 0.35); background: rgba(16, 42, 34, 0.55);' : ''}">
        <div class="between">
          <strong>${m.req} 次答辩 · ${m.name}</strong>
          <div><span class="badge ${reached ? '' : 'red'}">${reached ? '已达成' : '未达成'}</span>${autoToggle}</div>
        </div>
        <div style="font-size:12px; margin-top:4px;">${m.desc}</div>
        <div class="luca-quote" style="margin-top:3px;">${m.flavor}</div>
      </div>
    `;
  }).join('');

  renderChallenges();
}

function renderChallenges() {
  if (state.activeTab !== 'defense') return;
  const box = document.getElementById('challengeContainer');
  box.innerHTML = '';

  let hiddenCh = 0;
  for (let idx = 0; idx < BALANCE.challenges.length; idx++) {
    const ch = BALANCE.challenges[idx];
    if (!isChallengeVisible(ch, idx)) {
      hiddenCh++;
      continue;
    }
    const c = COPY.challenges[ch.id];
    const comp = getChallengeComp(ch.id);
    const isMax = comp >= ch.maxComp;
    const isRunning = state.activeChallenge === ch.id;
    const goal = getChallengeGoal(ch.id);

    const card = document.createElement('div');
    card.className = 'upgrade-card' + (isMax ? ' bought' : '');
    card.innerHTML = `
      <div>
        <div class="between">
          <strong>${c.name}</strong>
          <span class="badge ${isMax ? '' : 'gold'} mono">通关 ${comp}/${ch.maxComp}</span>
        </div>
        <div style="font-size:12px; color:#fca5a5; margin-top:5px;">限制：${c.restriction}</div>
        <div style="font-size:12px; color:#86efac; margin-top:4px;">奖励：${c.rewardDesc}</div>
        <div class="luca-quote" style="margin-top:4px;">${c.quote}</div>
      </div>
      <div class="between" style="margin-top:6px;">
        <span class="muted mono">${isMax ? '已全部通关' : `目标：${formatNum(goal)} RP`}</span>
        ${isRunning
          ? `<button class="thesis-btn" onclick="exitChallenge()">退出当前挑战</button>`
          : `<button ${isMax ? 'disabled' : 'class="primary"'} onclick="enterChallenge('${ch.id}')">${isMax ? '已满级' : '接受质询'}</button>`
        }
      </div>
    `;
    box.appendChild(card);
  }
  if (hiddenCh > 0) {
    const hint = document.createElement('div');
    hint.className = 'muted';
    hint.style.cssText = 'grid-column: 1 / -1; text-align:center; padding:6px 4px 0;';
    hint.textContent = `还有 ${hiddenCh} 项高阶评审团质询待解锁（通关前置挑战或 RP 接近目标时显现）`;
    box.appendChild(hint);
  }
}

function renderAchievements() {
  if (state.activeTab !== 'ach') return;
  const count = getAchievementCount();
  const visibleTotal = BALANCE.achievements.filter(a => !a.hidden || hasAchievement(a.id)).length;
  const bonusPct = ((getAchievementMult() - 1) * 100).toFixed(0);
  document.getElementById('achSummary').textContent =
    `已解锁 ${count}/${visibleTotal} · 永久全局加成 +${bonusPct}%`;

  const box = document.getElementById('achContainer');
  box.innerHTML = '';

  for (const a of BALANCE.achievements) {
    const unlocked = hasAchievement(a.id);
    if (a.hidden && !unlocked) continue;
    const c = COPY.achievements[a.id];

    const card = document.createElement('div');
    card.className = 'upgrade-card' + (unlocked ? ' bought' : '');
    card.innerHTML = `
      <div>
        <div class="between">
          <strong>${unlocked ? '🏅' : '🔒'} ${c.name}</strong>
          <span class="badge ${unlocked ? '' : 'red'}">${unlocked ? '已解锁' : '未达成'}</span>
        </div>
        <div style="font-size:12px; margin-top:4px;">条件：${c.desc}</div>
        <div class="luca-quote" style="margin-top:3px;">${unlocked ? c.flavor : '？？？'}</div>
      </div>
      ${a.hasCG ? `
        <button ${unlocked ? 'class="primary"' : 'disabled'} onclick="openCgModal('${a.id}')">
          ${unlocked ? '🖼️ 查看黑历史 CG' : '解锁成就后可查看 CG'}
        </button>
      ` : ''}
    `;
    box.appendChild(card);
  }
}

function openCgModal(id) {
  const a = BALANCE.achievements.find(x => x.id === id);
  const c = COPY.achievements[id];
  if (!a || !c || !hasAchievement(id)) return;

  document.getElementById('cgModalTitle').textContent = c.cgTitle || c.name;
  const mediaBox = document.getElementById('cgMediaContainer');

  if (a.cgImg) {
    mediaBox.innerHTML = `<img src="${a.cgImg}" alt="${c.name}" class="cg-img" />`;
  } else {
    mediaBox.innerHTML = `
      <div class="cg-placeholder">
        <div style="color: var(--gold); font-weight: 700; margin-bottom: 6px;">[ 预留 CG 槽位 ]</div>
        <div style="font-size: 13px; color: #e6eaf2;">${c.cgDesc}</div>
        <div class="muted" style="margin-top: 10px;">提示：在 balance.js 的 ${a.id}.cgImg 中填入图片路径即可显示实图</div>
      </div>
    `;
  }

  document.getElementById('cgModal').style.display = 'flex';
}

function closeCgModal() { document.getElementById('cgModal').style.display = 'none'; }

function renderLogs() {
  document.getElementById('logBox').innerHTML = state.logs
    .map(l => `<div class="log-line"><span class="time">[${l.time}]</span>${l.text}</div>`)
    .join('');
}

function renderAll() {
  renderTop();
  renderLabUpgrades();
  renderUnits();
  renderShop();
  renderAuto();
  renderDefense();
  renderAchievements();
  renderLogs();
}

function rotateTicker() {
  const list = COPY.tickerNews;
  document.getElementById('tickerText').textContent = list[Math.floor(Math.random() * list.length)];
}

function showOfflineReport(report) {
  if (!report) return;
  const pool = (state.units.butteredCat || 0) > 0
    ? COPY.offlineQuotes.withCat
    : COPY.offlineQuotes.noCat;
  const catQuote = pool[Math.floor(Math.random() * pool.length)];

  const capHint = report.capped ? '（已达 24 小时单次结算上限）' : '';
  const rpHint = report.gainedRP > 0 ? ` · 被动 RP：+${formatNum(report.gainedRP)}` : '';
  const rewardText = `离线时长：${formatDuration(report.elapsedSec)}${capHint} · 能量产出：+${formatNum(report.gainedEnergy)}${rpHint}`;

  showModal('实验室 · 离线报告', catQuote, rewardText, false);
}


// --- 转生前确认弹窗 ---
let pendingPrestigeType = null;

function toggleSkipPrestigeConfirmSetting() {
  state.settings.skipPrestigeConfirm = !state.settings.skipPrestigeConfirm;
  saveGame();
  syncSettingsUI();
  showToast(state.settings.skipPrestigeConfirm ? '已开启老手模式：跳过转生前确认弹窗' : '已恢复转生前确认弹窗');
}

function toggleSkipPrestigeConfirmFromModal() {
  const el = document.getElementById('skipPrestigeConfirmCheck');
  state.settings.skipPrestigeConfirm = !!(el && el.checked);
  saveGame();
  syncSettingsUI();
}

function closePrestigeConfirmModal() {
  pendingPrestigeType = null;
  const el = document.getElementById('prestigeConfirmModal');
  if (el) el.style.display = 'none';
}

function confirmPrestigeAction() {
  const type = pendingPrestigeType;
  closePrestigeConfirmModal();
  if (type === 'report') submitReport(false);
  else if (type === 'thesis') submitThesis(false);
  else if (type === 'defense') submitDefense();
}

function requestPrestigeConfirm(type) {
  if (type === 'report' && state.runEnergy < getReportReq()) return;
  if (type === 'thesis' && getPendingRP() <= 0) return;
  if (type === 'defense' && getPendingPP() <= 0) return;

  if (state.settings && state.settings.skipPrestigeConfirm) {
    if (type === 'report') submitReport(false);
    else if (type === 'thesis') submitThesis(false);
    else if (type === 'defense') submitDefense();
    return;
  }

  pendingPrestigeType = type;
  const titleEl = document.getElementById('pcTitle');
  const subEl = document.getElementById('pcSubtitle');
  const gainEl = document.getElementById('pcGainList');
  const resetEl = document.getElementById('pcResetList');
  const keepEl = document.getElementById('pcKeepList');
  const btnEl = document.getElementById('pcConfirmBtn');
  const checkEl = document.getElementById('skipPrestigeConfirmCheck');
  if (checkEl) checkEl.checked = !!(state.settings && state.settings.skipPrestigeConfirm);

  const prevCats = state.units.butteredCat || 0;
  const keptCats = hasUpg('u_cans') ? Math.min(50, Math.ceil(prevCats * 0.2)) : 0;

  if (type === 'report') {
    const stepMult = hasUpg('u_error') ? 2.5 : 2.0;
    const curMult = getReportMult();
    const nextMult = curMult * stepMult;
    titleEl.textContent = '📄 确认提交实验报告（第一层转生）？';
    subEl.textContent = '放置游戏的核心循环：清空当前实验台，换取永久乘算倍率以冲向更高能量！';
    gainEl.innerHTML = `
      <li>已退回实验报告次数：<strong>${state.reports} 次 → ${state.reports + 1} 次</strong></li>
      <li>全局产出倍率永久翻倍：<strong>×${curMult.toFixed(1)} → ×${nextMult.toFixed(1)}</strong>（单次 ×${stepMult.toFixed(1)}）</li>
      <li>推进「L2 论文初稿」的解锁进度</li>
    `;
    resetEl.innerHTML = `
      <li>当前有效能量 (E) 与本轮累计能量清零${hasUpg('u_wire') ? '（快捷接线将保留 150 开局能量）' : ''}</li>
      <li>所有 10 级实验组件数量归零${keptCats > 0 && state.activeChallenge !== 'ec1' ? `（罐头基金将保留 <strong>${keptCats}</strong> 只黄油猫）` : ''}</li>
      <li>本轮购入的「常规实验升级」全部清空</li>
    `;
    keepEl.innerHTML = `
      <li>红笔批注 (RP)、红笔商店升级、自动化外包与提速等级</li>
      <li>专利点数 (PP)、范式树学分、挑战通关数与所有成就</li>
    `;
    btnEl.className = 'report-btn';
    btnEl.style.width = 'auto';
    btnEl.textContent = `确认提交（倍率 ×${nextMult.toFixed(1)}）`;
  } else if (type === 'thesis') {
    const gainRP = getPendingRP();
    const nextRP = state.rp + gainRP;
    titleEl.textContent = '📕 确认提交论文初稿（第二层转生）？';
    subEl.textContent = '以当前整轮实验积累换取「红笔批注 (RP)」，解锁永久天赋与自动化！';
    gainEl.innerHTML = `
      <li>立即获得 <strong>+${formatNum(gainRP)} RP</strong>（交稿后总计 <strong>${formatNum(nextRP)} RP</strong>）</li>
      <li>累计提交论文初稿次数：<strong>${state.totalDrafts} 次 → ${state.totalDrafts + 1} 次</strong>${hasUpg('u_frame') ? `（错题本裱框加成提升至 ×${(1 + 0.5 * (state.totalDrafts + 1)).toFixed(1)}）` : ''}</li>
      <li>可在「红笔商店」购买永久天赋，或在「自动化」解锁自动买组件</li>
    `;
    resetEl.innerHTML = `
      <li>当前能量、本轮累计能量、所有实验组件与常规实验升级${keptCats > 0 && state.activeChallenge !== 'ec1' ? `（罐头基金保留 <strong>${keptCats}</strong> 只黄油猫）` : ''}</li>
      <li><strong>L1 已退回实验报告次数归零</strong>（倍率重置回 ×1.0${hasUpg('u_wire') ? '；快捷接线开局自带 1 份报告与 150 E' : ''}）</li>
    `;
    keepEl.innerHTML = `
      <li>所有已购的「红笔商店」升级与「自动化外包」模块</li>
      <li>专利点数 (PP)、范式树、质询挑战进度与全部成就</li>
    `;
    btnEl.className = 'thesis-btn';
    btnEl.style.width = 'auto';
    btnEl.textContent = `确认交稿 (+${formatNum(gainRP)} RP)`;
  } else if (type === 'defense') {
    const gainPP = getPendingPP();
    const nextPP = state.pp + gainPP;
    const nextMult = 1 + nextPP * 2;
    const nextDefCount = state.defenses + 1;
    const newMilestone = COPY.defenseMilestones.find(m => m.req === nextDefCount);

    titleEl.textContent = '🎓 确认进行正式答辩（第三层大转生）？';
    subEl.textContent = '最高层级的学术飞跃：重置前两层所有进度，换取强大的「专利点数 (PP)」与永久答辩里程碑！';
    gainEl.innerHTML = `
      <li>获得 <strong>+${formatNum(gainPP)} PP</strong>（答辩后共 <strong>${formatNum(nextPP)} PP</strong>，全局产出常驻 <strong>×${nextMult.toFixed(0)}</strong>）</li>
      <li>累计正式答辩次数：<strong>${state.defenses} 次 → ${nextDefCount} 次</strong></li>
      ${newMilestone ? `<li>🎉 将达成答辩里程碑【<strong>${newMilestone.name}</strong>】：${newMilestone.desc}</li>` : ''}
    `;
    resetEl.innerHTML = `
      <li>能量、实验组件、常规升级与 L1 实验报告次数${hasMilestone(15) ? `（荣誉顾问小猫保留 ${prevCats} 只黄油猫与猫猫升级）` : ''}</li>
      <li><strong>全部红笔批注 (RP) 与红笔商店升级</strong>${hasMilestone(2) ? '（免审通道保留「破壁」与「教授的怒火」）' : ''}</li>
      ${hasMilestone(1) ? '<li>自动化外包已由「实验室编制转正」里程碑永久保留</li>' : '<li><strong>自动化外包解锁状态与提速等级</strong>（首次答辩后将永久保留！）</li>'}
    `;
    keepEl.innerHTML = `
      <li>已有的专利点数 (PP)、理论学分 (TT) 与跨学科范式树</li>
      <li>已达成的答辩里程碑、质询挑战通关次数与全部成就</li>
    `;
    btnEl.className = 'defense-btn';
    btnEl.style.width = 'auto';
    btnEl.textContent = `确认答辩 (+${formatNum(gainPP)} PP)`;
  }

  document.getElementById('prestigeConfirmModal').style.display = 'flex';
}

// 键盘快捷键：M 一键 Max All；Esc 关闭弹窗
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closePrestigeConfirmModal();
    closeSettingsModal();
    closeChangelogModal();
    closeAboutModal();
    closeCgModal();
    closeModal();
    return;
  }
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (e.key === 'm' || e.key === 'M') {
    buyAllMax();
  }
});

function initGame() {
  loadGame();
  const offlineReport = processOfflineProgress();

  const verEl = document.getElementById('versionTag');
  if (verEl) verEl.textContent = BALANCE.version;

  document.getElementById('tuneGrowthMult').value = state.tuning.growthMult;
  document.getElementById('tuneThesisReq').value = state.tuning.thesisReq;
  document.getElementById('tuneDefenseReq').value = state.tuning.defenseReq;
  document.getElementById('tuneTimeScale').value = state.tuning.timeScale;

  applySettingsToDOM();
  setBuyMode(state.buyMode || 1);
  switchTab(state.activeTab || 'lab');
  rotateTicker();
  renderAll();

  if (offlineReport) showOfflineReport(offlineReport);

  const tickerEl = document.getElementById('tickerText');
  if (tickerEl) {
    tickerEl.addEventListener('animationiteration', rotateTicker);
  }

  setInterval(tick, 100);
  setInterval(saveGame, 3000);
}

window.addEventListener('DOMContentLoaded', initGame);
