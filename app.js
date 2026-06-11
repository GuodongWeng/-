(function () {
  var STORAGE_KEY = 'worldCupPredictor.web.v1';
  var COLORS = ['#0B7A53', '#3150A4', '#B45309', '#9C2D2D', '#6B46C1', '#0F766E'];

  var seedMatches = [
    {
      id: 'm001',
      round: '小组赛第1轮',
      stage: 'group',
      group: 'A',
      home: '示例队 A',
      away: '示例队 B',
      kickoff: '2026-06-10 21:00',
      lockAt: '2026-06-10 20:50',
      status: 'finished',
      homeScore: 2,
      awayScore: 1
    },
    {
      id: 'm002',
      round: '小组赛第1轮',
      stage: 'group',
      group: 'B',
      home: '示例队 C',
      away: '示例队 D',
      kickoff: '2026-06-11 03:00',
      lockAt: '2026-06-11 02:50',
      status: 'finished',
      homeScore: 0,
      awayScore: 0
    },
    {
      id: 'm003',
      round: '小组赛第2轮',
      stage: 'group',
      group: 'A',
      home: '示例队 A',
      away: '示例队 C',
      kickoff: '2026-06-12 21:00',
      lockAt: '2026-06-12 20:50',
      status: 'open'
    },
    {
      id: 'm004',
      round: '小组赛第2轮',
      stage: 'group',
      group: 'B',
      home: '示例队 B',
      away: '示例队 D',
      kickoff: '2026-06-13 03:00',
      lockAt: '2026-06-13 02:50',
      status: 'open'
    },
    {
      id: 'm005',
      round: '淘汰赛',
      stage: 'knockout',
      group: '',
      home: 'A组第1',
      away: 'B组第2',
      kickoff: '2026-06-18 23:00',
      lockAt: '2026-06-18 22:50',
      status: 'open'
    }
  ];

  var demoUsers = [
    { id: 'user_lin', name: '林同学', avatarColor: '#0B7A53' },
    { id: 'user_meng', name: '孟队', avatarColor: '#3150A4' },
    { id: 'user_qi', name: '齐老师', avatarColor: '#B45309' }
  ];

  var demoPredictions = {
    user_lin: {
      m001: { homeScore: 2, awayScore: 1, submittedAt: '2026-06-10 18:20' },
      m002: { homeScore: 1, awayScore: 1, submittedAt: '2026-06-10 18:21' },
      m003: { homeScore: 1, awayScore: 0, submittedAt: '2026-06-11 11:00' }
    },
    user_meng: {
      m001: { homeScore: 1, awayScore: 0, submittedAt: '2026-06-10 17:50' },
      m002: { homeScore: 0, awayScore: 0, submittedAt: '2026-06-10 17:51' },
      m003: { homeScore: 2, awayScore: 2, submittedAt: '2026-06-11 10:45' }
    },
    user_qi: {
      m001: { homeScore: 1, awayScore: 2, submittedAt: '2026-06-10 19:02' },
      m002: { homeScore: 2, awayScore: 0, submittedAt: '2026-06-10 19:03' },
      m004: { homeScore: 0, awayScore: 1, submittedAt: '2026-06-11 09:12' }
    }
  };

  var state = loadState();
  var activeView = 'predict';
  var activePredictRound = '';
  var activeMatchRound = '';
  var activeRankTab = 'total';

  var dom = {};

  document.addEventListener('DOMContentLoaded', function () {
    collectDom();
    bindEvents();
    hydrateFromUrl();
    render();
  });

  function collectDom() {
    [
      'poolTitle',
      'poolMeta',
      'sidebarAvatar',
      'sidebarName',
      'sidebarPool',
      'nicknameInput',
      'poolNameInput',
      'mySummary',
      'myTotalPoints',
      'openMatchCount',
      'submittedMatchCount',
      'myRank',
      'predictRoundTabs',
      'predictionList',
      'matchRoundTabs',
      'matchTimeline',
      'rankingTabs',
      'leaderBoard',
      'rankingRows',
      'exportCode',
      'importCode',
      'roomCode',
      'resultList',
      'toast'
    ].forEach(function (id) {
      dom[id] = document.getElementById(id);
    });
  }

  function bindEvents() {
    document.querySelectorAll('.nav-button').forEach(function (button) {
      button.addEventListener('click', function () {
        activeView = button.dataset.view;
        render();
      });
    });

    document.getElementById('saveNickname').addEventListener('click', function () {
      var nextName = dom.nicknameInput.value.trim();
      if (!nextName) {
        showToast('昵称不能为空');
        return;
      }
      state.users[state.currentUserId].name = nextName;
      saveState();
      render();
      showToast('昵称已保存');
    });

    document.getElementById('copyPageLink').addEventListener('click', function () {
      var url = new URL(location.href);
      url.searchParams.set('pool', state.pool.id);
      url.hash = '';
      copyText(url.toString());
    });

    document.getElementById('savePoolName').addEventListener('click', function () {
      var nextName = dom.poolNameInput.value.trim();
      if (!nextName) {
        showToast('竞猜池名称不能为空');
        return;
      }
      state.pool.name = nextName;
      saveState();
      render();
      showToast('竞猜池已保存');
    });

    document.getElementById('makeExportCode').addEventListener('click', function () {
      dom.exportCode.value = makeUserCode();
      showToast('竞猜码已生成');
    });

    document.getElementById('copyExportCode').addEventListener('click', function () {
      var code = dom.exportCode.value.trim() || makeUserCode();
      dom.exportCode.value = code;
      copyText(code);
    });

    document.getElementById('importPredictionCode').addEventListener('click', function () {
      importUserCode(dom.importCode.value.trim());
    });

    document.getElementById('exportRoom').addEventListener('click', function () {
      dom.roomCode.value = encodePayload({
        kind: 'wc-room',
        version: 1,
        state: snapshotState()
      });
      showToast('房间快照已导出');
    });

    document.getElementById('importRoom').addEventListener('click', function () {
      importRoomCode(dom.roomCode.value.trim());
    });

    document.getElementById('resetDemo').addEventListener('click', function () {
      if (!window.confirm('确认重置本机演示数据？')) return;
      state = createInitialState();
      saveState();
      render();
      showToast('已重置');
    });

    dom.predictRoundTabs.addEventListener('click', handleRoundTabs);
    dom.matchRoundTabs.addEventListener('click', handleRoundTabs);
    dom.rankingTabs.addEventListener('click', handleRankingTabs);
    dom.predictionList.addEventListener('click', handlePredictionList);
    dom.resultList.addEventListener('click', handleResultList);
  }

  function hydrateFromUrl() {
    var params = new URLSearchParams(location.search);
    var poolId = params.get('pool');
    if (poolId && poolId !== state.pool.id) {
      state.pool.id = poolId;
      saveState();
    }
  }

  function render() {
    ensureActiveRounds();
    renderShell();
    renderViewState();
    renderPredictView();
    renderMatchesView();
    renderRankingView();
    renderAdminView();
  }

  function renderShell() {
    var user = state.users[state.currentUserId];
    var standings = calculateStandings();
    var finishedCount = state.matches.filter(function (match) {
      return match.status === 'finished';
    }).length;

    dom.poolTitle.textContent = state.pool.name;
    dom.poolMeta.textContent = state.pool.members.length + ' 人参与 · ' + finishedCount + ' 场已结算';
    dom.sidebarAvatar.textContent = initial(user.name);
    dom.sidebarAvatar.style.background = user.avatarColor;
    dom.sidebarName.textContent = user.name;
    dom.sidebarPool.textContent = state.pool.name;
    dom.nicknameInput.value = user.name;
    dom.poolNameInput.value = state.pool.name;

    var myRow = standings.find(function (row) {
      return row.userId === state.currentUserId;
    });
    var openCount = state.matches.filter(function (match) {
      return match.status === 'open';
    }).length;
    var submittedCount = Object.keys(state.predictions[state.currentUserId] || {}).length;

    dom.myTotalPoints.textContent = myRow ? myRow.total : 0;
    dom.mySummary.textContent = myRow ? '全中 ' + myRow.exactHits + ' 场 · 已投 ' + myRow.predictedCount + ' 场' : '暂无积分';
    dom.openMatchCount.textContent = openCount;
    dom.submittedMatchCount.textContent = submittedCount;
    dom.myRank.textContent = myRow ? myRow.rank : '-';
  }

  function renderViewState() {
    document.querySelectorAll('.view').forEach(function (view) {
      view.classList.toggle('active', view.id === 'view-' + activeView);
    });
    document.querySelectorAll('.nav-button').forEach(function (button) {
      button.classList.toggle('active', button.dataset.view === activeView);
    });
  }

  function renderPredictView() {
    var rounds = getRounds();
    dom.predictRoundTabs.innerHTML = rounds.map(function (round) {
      return tabHtml(round, round, activePredictRound);
    }).join('');

    var matches = state.matches.filter(function (match) {
      return match.round === activePredictRound;
    });

    dom.predictionList.innerHTML = matches.length ? matches.map(function (match) {
      return predictionCardHtml(match);
    }).join('') : '<div class="empty">这一轮暂无比赛</div>';
  }

  function renderMatchesView() {
    var rounds = getRounds();
    dom.matchRoundTabs.innerHTML = rounds.map(function (round) {
      return tabHtml(round, round, activeMatchRound);
    }).join('');

    var matches = state.matches.filter(function (match) {
      return match.round === activeMatchRound;
    });

    dom.matchTimeline.innerHTML = matches.length ? matches.map(function (match) {
      var result = match.status === 'finished' ? match.homeScore + ':' + match.awayScore : '-';
      return [
        '<article class="timeline-item">',
        '<div>',
        '<div class="match-time">' + escapeHtml(match.kickoff) + '</div>',
        '<div class="small-muted">' + escapeHtml(match.round) + '</div>',
        '</div>',
        '<div class="timeline-title">' + escapeHtml(match.home) + ' vs ' + escapeHtml(match.away) + '</div>',
        '<div class="timeline-score">' + result + '</div>',
        '<div>' + statusBadge(match) + '</div>',
        '</article>'
      ].join('');
    }).join('') : '<div class="empty">暂无比赛</div>';
  }

  function renderRankingView() {
    var rounds = getRounds();
    var tabs = [{ id: 'total', name: '总榜' }].concat(rounds.map(function (round) {
      return { id: round, name: round };
    }));
    var standings = activeRankTab === 'total' ? calculateStandings() : calculateRoundStandings(activeRankTab);

    dom.rankingTabs.innerHTML = tabs.map(function (tab) {
      return tabHtml(tab.id, tab.name, activeRankTab);
    }).join('');

    var leader = standings[0];
    dom.leaderBoard.innerHTML = leader ? [
      '<div class="eyebrow">当前榜首</div>',
      '<div class="leader-name">' + escapeHtml(leader.name) + '</div>',
      '<div class="leader-points">' + leader.total + ' 分</div>',
      '<div class="leader-meta">比分全中 ' + leader.exactHits + ' 场 · 已投 ' + leader.predictedCount + ' 场</div>'
    ].join('') : '<div class="empty">暂无排行</div>';

    dom.rankingRows.innerHTML = standings.map(function (row) {
      return [
        '<tr>',
        '<td><span class="rank-number ' + (row.rank <= 3 ? 'top' : '') + '">' + row.rank + '</span></td>',
        '<td><div class="rank-person"><span class="avatar" style="background:' + escapeAttr(row.avatarColor) + '">' + escapeHtml(initial(row.name)) + '</span><span>' + escapeHtml(row.name) + '</span></div></td>',
        '<td>' + row.total + '</td>',
        '<td>' + row.exactHits + '</td>',
        '<td>' + row.predictedCount + '</td>',
        '</tr>'
      ].join('');
    }).join('');
  }

  function renderAdminView() {
    dom.resultList.innerHTML = state.matches.map(function (match) {
      var draft = getResultDraft(match);
      return [
        '<article class="result-row">',
        '<div class="result-head">',
        '<div>',
        '<div class="timeline-title">' + escapeHtml(match.home) + ' vs ' + escapeHtml(match.away) + '</div>',
        '<div class="small-muted">' + escapeHtml(match.round) + ' · ' + escapeHtml(match.kickoff) + '</div>',
        '</div>',
        statusBadge(match),
        '</div>',
        '<div class="result-controls">',
        resultScoreHtml(match.id, 'home', draft.homeScore),
        '<div class="score-colon">:</div>',
        resultScoreHtml(match.id, 'away', draft.awayScore),
        '<button class="settle-button" type="button" data-action="settle" data-match="' + escapeAttr(match.id) + '">结算</button>',
        '</div>',
        '</article>'
      ].join('');
    }).join('');
  }

  function predictionCardHtml(match) {
    var prediction = (state.predictions[state.currentUserId] || {})[match.id];
    var draft = getPredictionDraft(match);
    var score = scorePrediction(prediction, match);
    var locked = isMatchLocked(match);

    return [
      '<article class="match-card">',
      '<div class="match-head">',
      '<div>',
      '<div class="match-time">' + escapeHtml(match.kickoff) + '</div>',
      '<div class="small-muted">' + escapeHtml(match.group ? match.group + '组 · ' + match.round : match.round) + '</div>',
      '</div>',
      statusBadge(match),
      '</div>',
      '<div class="match-teams">',
      '<div class="team">' + escapeHtml(match.home) + '</div>',
      '<div class="versus">VS</div>',
      '<div class="team away">' + escapeHtml(match.away) + '</div>',
      '</div>',
      '<div class="score-picker">',
      scoreBoxHtml(match.id, 'home', draft.homeScore, locked),
      '<div class="score-colon">:</div>',
      scoreBoxHtml(match.id, 'away', draft.awayScore, locked),
      '</div>',
      '<div class="match-footer">',
      '<div>',
      '<div class="small-muted">我的竞猜：' + (prediction ? prediction.homeScore + ':' + prediction.awayScore : '未提交') + '</div>',
      match.status === 'finished' ? '<div class="small-muted">赛果：' + match.homeScore + ':' + match.awayScore + ' · ' + escapeHtml(score.label) + ' +' + score.points + '</div>' : '',
      '</div>',
      '<button class="submit-button" type="button" data-action="submit" data-match="' + escapeAttr(match.id) + '" ' + (locked ? 'disabled' : '') + '>' + (prediction ? '更新' : '提交') + '</button>',
      '</div>',
      '</article>'
    ].join('');
  }

  function scoreBoxHtml(matchId, side, value, locked) {
    return [
      '<div class="score-box">',
      '<button type="button" data-action="score" data-kind="prediction" data-match="' + escapeAttr(matchId) + '" data-side="' + side + '" data-delta="1" ' + (locked ? 'disabled' : '') + '>+</button>',
      '<div class="score-number">' + value + '</div>',
      '<button type="button" data-action="score" data-kind="prediction" data-match="' + escapeAttr(matchId) + '" data-side="' + side + '" data-delta="-1" ' + (locked ? 'disabled' : '') + '>-</button>',
      '</div>'
    ].join('');
  }

  function resultScoreHtml(matchId, side, value) {
    return [
      '<div class="result-score">',
      '<button type="button" data-action="result-score" data-match="' + escapeAttr(matchId) + '" data-side="' + side + '" data-delta="1">+</button>',
      '<strong>' + value + '</strong>',
      '<button type="button" data-action="result-score" data-match="' + escapeAttr(matchId) + '" data-side="' + side + '" data-delta="-1">-</button>',
      '</div>'
    ].join('');
  }

  function tabHtml(id, label, active) {
    return '<button class="tab-button ' + (id === active ? 'active' : '') + '" type="button" data-tab="' + escapeAttr(id) + '">' + escapeHtml(label) + '</button>';
  }

  function statusBadge(match) {
    if (match.status === 'finished') {
      return '<span class="badge done">已结算</span>';
    }
    if (isMatchLocked(match)) {
      return '<span class="badge warn">已锁定</span>';
    }
    return '<span class="badge">可竞猜</span>';
  }

  function handleRoundTabs(event) {
    var button = event.target.closest('[data-tab]');
    if (!button) return;

    if (event.currentTarget === dom.predictRoundTabs) {
      activePredictRound = button.dataset.tab;
    } else {
      activeMatchRound = button.dataset.tab;
    }
    render();
  }

  function handleRankingTabs(event) {
    var button = event.target.closest('[data-tab]');
    if (!button) return;
    activeRankTab = button.dataset.tab;
    render();
  }

  function handlePredictionList(event) {
    var button = event.target.closest('button');
    if (!button || button.disabled) return;

    if (button.dataset.action === 'score') {
      changePredictionDraft(button.dataset.match, button.dataset.side, Number(button.dataset.delta));
      render();
      return;
    }

    if (button.dataset.action === 'submit') {
      submitPrediction(button.dataset.match);
      render();
    }
  }

  function handleResultList(event) {
    var button = event.target.closest('button');
    if (!button) return;

    if (button.dataset.action === 'result-score') {
      changeResultDraft(button.dataset.match, button.dataset.side, Number(button.dataset.delta));
      render();
      return;
    }

    if (button.dataset.action === 'settle') {
      settleMatch(button.dataset.match);
      render();
    }
  }

  function changePredictionDraft(matchId, side, delta) {
    if (!state.drafts.predictions[matchId]) {
      state.drafts.predictions[matchId] = { homeScore: 0, awayScore: 0 };
    }
    var key = side === 'home' ? 'homeScore' : 'awayScore';
    state.drafts.predictions[matchId][key] = clampScore(state.drafts.predictions[matchId][key] + delta);
    saveState();
  }

  function submitPrediction(matchId) {
    var match = getMatch(matchId);
    if (!match || isMatchLocked(match)) {
      showToast('这场比赛已锁定');
      return;
    }

    var draft = getPredictionDraft(match);
    state.predictions[state.currentUserId][matchId] = {
      homeScore: draft.homeScore,
      awayScore: draft.awayScore,
      submittedAt: nowText()
    };
    saveState();
    showToast('竞猜已提交');
  }

  function changeResultDraft(matchId, side, delta) {
    if (!state.drafts.results[matchId]) {
      var match = getMatch(matchId);
      state.drafts.results[matchId] = {
        homeScore: Number(match && match.homeScore) || 0,
        awayScore: Number(match && match.awayScore) || 0
      };
    }
    var key = side === 'home' ? 'homeScore' : 'awayScore';
    state.drafts.results[matchId][key] = clampScore(state.drafts.results[matchId][key] + delta);
    saveState();
  }

  function settleMatch(matchId) {
    var match = getMatch(matchId);
    if (!match) return;
    var draft = getResultDraft(match);
    match.status = 'finished';
    match.homeScore = draft.homeScore;
    match.awayScore = draft.awayScore;
    match.finishedAt = nowText();
    saveState();
    showToast('赛果已结算');
  }

  function makeUserCode() {
    return encodePayload({
      kind: 'wc-user-predictions',
      version: 1,
      poolId: state.pool.id,
      poolName: state.pool.name,
      exportedAt: nowText(),
      user: state.users[state.currentUserId],
      predictions: state.predictions[state.currentUserId] || {}
    });
  }

  function importUserCode(code) {
    if (!code) {
      showToast('请先粘贴竞猜码');
      return;
    }

    try {
      var payload = decodePayload(code);
      if (!payload || payload.kind !== 'wc-user-predictions' || !payload.user || !payload.predictions) {
        throw new Error('bad code');
      }

      state.users[payload.user.id] = normalizeUser(payload.user);
      state.predictions[payload.user.id] = normalizePredictions(payload.predictions);
      if (state.pool.members.indexOf(payload.user.id) === -1) {
        state.pool.members.push(payload.user.id);
      }
      saveState();
      dom.importCode.value = '';
      render();
      showToast('已导入 ' + payload.user.name);
    } catch (error) {
      showToast('竞猜码无法识别');
    }
  }

  function importRoomCode(code) {
    if (!code) {
      showToast('请先粘贴房间快照');
      return;
    }

    try {
      var payload = decodePayload(code);
      if (!payload || payload.kind !== 'wc-room' || !payload.state) {
        throw new Error('bad room');
      }

      var currentUser = state.users[state.currentUserId];
      var currentPredictions = state.predictions[state.currentUserId] || {};
      state = normalizeSnapshot(payload.state, currentUser, currentPredictions);
      saveState();
      render();
      showToast('房间快照已导入');
    } catch (error) {
      showToast('房间快照无法识别');
    }
  }

  function calculateStandings() {
    return state.pool.members.map(function (userId) {
      var user = state.users[userId];
      return summarizeUser(user, state.predictions[userId] || {});
    }).sort(compareStanding).map(function (row, index) {
      row.rank = index + 1;
      return row;
    });
  }

  function calculateRoundStandings(roundName) {
    return calculateStandings().map(function (row) {
      var copy = Object.assign({}, row);
      copy.total = copy.roundPoints[roundName] || 0;
      return copy;
    }).sort(compareStanding).map(function (row, index) {
      row.rank = index + 1;
      return row;
    });
  }

  function summarizeUser(user, predictions) {
    var total = 0;
    var exactHits = 0;
    var predictedCount = 0;
    var roundPoints = {};

    state.matches.forEach(function (match) {
      var prediction = predictions[match.id];
      var result = scorePrediction(prediction, match);
      if (prediction) predictedCount += 1;
      total += result.points;
      if (!roundPoints[match.round]) roundPoints[match.round] = 0;
      roundPoints[match.round] += result.points;
      if (result.exact) exactHits += 1;
    });

    return {
      userId: user.id,
      name: user.name,
      avatarColor: user.avatarColor,
      total: total,
      exactHits: exactHits,
      predictedCount: predictedCount,
      roundPoints: roundPoints,
      rank: 0
    };
  }

  function compareStanding(left, right) {
    if (right.total !== left.total) return right.total - left.total;
    if (right.exactHits !== left.exactHits) return right.exactHits - left.exactHits;
    return right.predictedCount - left.predictedCount;
  }

  function scorePrediction(prediction, match) {
    if (!prediction || match.status !== 'finished' || match.homeScore === undefined || match.awayScore === undefined) {
      return { points: 0, label: '未结算', exact: false };
    }

    var predictedHome = Number(prediction.homeScore);
    var predictedAway = Number(prediction.awayScore);
    var actualHome = Number(match.homeScore);
    var actualAway = Number(match.awayScore);

    if (predictedHome === actualHome && predictedAway === actualAway) {
      return { points: 6, label: '比分全中', exact: true };
    }

    var points = 0;
    var notes = [];
    if (outcome(predictedHome, predictedAway) === outcome(actualHome, actualAway)) {
      points += 3;
      notes.push('胜平负');
    }
    if (predictedHome - predictedAway === actualHome - actualAway) {
      points += 1;
      notes.push('净胜球');
    }
    if (predictedHome + predictedAway === actualHome + actualAway) {
      points += 1;
      notes.push('总进球');
    }

    return { points: points, label: notes.length ? notes.join('+') : '未命中', exact: false };
  }

  function outcome(homeScore, awayScore) {
    if (homeScore > awayScore) return 'home';
    if (homeScore < awayScore) return 'away';
    return 'draw';
  }

  function getPredictionDraft(match) {
    var prediction = (state.predictions[state.currentUserId] || {})[match.id];
    if (!state.drafts.predictions[match.id]) {
      state.drafts.predictions[match.id] = {
        homeScore: prediction ? Number(prediction.homeScore) : 0,
        awayScore: prediction ? Number(prediction.awayScore) : 0
      };
    }
    return state.drafts.predictions[match.id];
  }

  function getResultDraft(match) {
    if (!state.drafts.results[match.id]) {
      state.drafts.results[match.id] = {
        homeScore: Number(match.homeScore) || 0,
        awayScore: Number(match.awayScore) || 0
      };
    }
    return state.drafts.results[match.id];
  }

  function isMatchLocked(match) {
    if (!match || match.status !== 'open') return true;
    return Date.now() >= parseDate(match.lockAt);
  }

  function getMatch(matchId) {
    return state.matches.find(function (match) {
      return match.id === matchId;
    });
  }

  function getRounds() {
    var rounds = [];
    state.matches.forEach(function (match) {
      if (rounds.indexOf(match.round) === -1) rounds.push(match.round);
    });
    return rounds;
  }

  function ensureActiveRounds() {
    var rounds = getRounds();
    if (!activePredictRound || rounds.indexOf(activePredictRound) === -1) {
      activePredictRound = rounds[0] || '';
    }
    if (!activeMatchRound || rounds.indexOf(activeMatchRound) === -1) {
      activeMatchRound = rounds[0] || '';
    }
    if (activeRankTab !== 'total' && rounds.indexOf(activeRankTab) === -1) {
      activeRankTab = 'total';
    }
  }

  function createInitialState() {
    var currentUser = {
      id: 'user_' + makeId(),
      name: '我',
      avatarColor: '#9C2D2D'
    };
    var users = {};
    users[currentUser.id] = currentUser;
    demoUsers.forEach(function (user) {
      users[user.id] = Object.assign({}, user);
    });

    var predictions = {};
    predictions[currentUser.id] = {};
    Object.keys(demoPredictions).forEach(function (userId) {
      predictions[userId] = clone(demoPredictions[userId]);
    });

    return {
      version: 1,
      currentUserId: currentUser.id,
      pool: {
        id: 'pool_default',
        name: '朋友群世界杯竞猜',
        ownerId: currentUser.id,
        members: [currentUser.id].concat(demoUsers.map(function (user) {
          return user.id;
        })),
        createdAt: nowText()
      },
      users: users,
      matches: clone(seedMatches),
      predictions: predictions,
      drafts: {
        predictions: {},
        results: {}
      }
    };
  }

  function loadState() {
    try {
      var saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && saved.version === 1) {
        return normalizeLoadedState(saved);
      }
    } catch (error) {
      localStorage.removeItem(STORAGE_KEY);
    }

    var next = createInitialState();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return next;
  }

  function normalizeLoadedState(saved) {
    if (!saved.drafts) saved.drafts = {};
    if (!saved.drafts.predictions) saved.drafts.predictions = {};
    if (!saved.drafts.results) saved.drafts.results = {};
    if (!saved.predictions[saved.currentUserId]) saved.predictions[saved.currentUserId] = {};
    if (saved.pool.members.indexOf(saved.currentUserId) === -1) {
      saved.pool.members.unshift(saved.currentUserId);
    }
    return saved;
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function snapshotState() {
    return {
      version: 1,
      pool: state.pool,
      users: state.users,
      matches: state.matches,
      predictions: state.predictions
    };
  }

  function normalizeSnapshot(snapshot, currentUser, currentPredictions) {
    var next = createInitialState();
    next.pool = snapshot.pool || next.pool;
    next.users = snapshot.users || next.users;
    next.matches = snapshot.matches || next.matches;
    next.predictions = snapshot.predictions || next.predictions;
    next.currentUserId = currentUser.id;
    next.users[currentUser.id] = currentUser;
    next.predictions[currentUser.id] = currentPredictions;
    if (next.pool.members.indexOf(currentUser.id) === -1) {
      next.pool.members.unshift(currentUser.id);
    }
    next.drafts = { predictions: {}, results: {} };
    return normalizeLoadedState(next);
  }

  function normalizeUser(user) {
    return {
      id: String(user.id || 'user_' + makeId()),
      name: String(user.name || '群友').slice(0, 12),
      avatarColor: user.avatarColor || COLORS[Math.floor(Math.random() * COLORS.length)]
    };
  }

  function normalizePredictions(predictions) {
    var result = {};
    Object.keys(predictions || {}).forEach(function (matchId) {
      var prediction = predictions[matchId] || {};
      result[matchId] = {
        homeScore: clampScore(Number(prediction.homeScore) || 0),
        awayScore: clampScore(Number(prediction.awayScore) || 0),
        submittedAt: prediction.submittedAt || nowText()
      };
    });
    return result;
  }

  function encodePayload(payload) {
    var json = JSON.stringify(payload);
    var bytes = new TextEncoder().encode(json);
    var binary = '';
    bytes.forEach(function (byte) {
      binary += String.fromCharCode(byte);
    });
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodePayload(code) {
    var normalized = code.replace(/-/g, '+').replace(/_/g, '/');
    while (normalized.length % 4) normalized += '=';
    var binary = atob(normalized);
    var bytes = new Uint8Array(binary.length);
    for (var index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast('已复制');
      }).catch(function () {
        fallbackCopy(text);
      });
      return;
    }
    fallbackCopy(text);
  }

  function fallbackCopy(text) {
    var textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    showToast('已复制');
  }

  function showToast(message) {
    dom.toast.textContent = message;
    dom.toast.classList.add('show');
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(function () {
      dom.toast.classList.remove('show');
    }, 1800);
  }

  function parseDate(value) {
    return new Date(String(value).replace(/-/g, '/')).getTime();
  }

  function nowText() {
    var date = new Date();
    var pad = function (value) {
      return String(value).padStart(2, '0');
    };
    return [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-')
      + ' '
      + [pad(date.getHours()), pad(date.getMinutes())].join(':');
  }

  function makeId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function clampScore(value) {
    var numberValue = Number(value);
    if (!Number.isFinite(numberValue)) return 0;
    return Math.max(0, Math.min(20, numberValue));
  }

  function initial(name) {
    return String(name || '我').trim().slice(0, 1) || '我';
  }

  function escapeHtml(value) {
    return String(value === undefined || value === null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeAttr(value) {
    return escapeHtml(value);
  }
})();
