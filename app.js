// app.js

var state = {
  currentTopic: null,
  articles: [],
  analysedArticles: [],
  history: [],
  savedArticles: [],
  sessionStats: {
    articlesAnalysed: 0,
    topicsSearched: 0,
    topicsSearchedList: [],
    sourcesRead: {},
    biasScores: []
  },
  currentSort: "latest",
  currentView: "grid",
  compareMode: false
};

function init() {
  loadState();
  bindEvents();
  renderStatsBar();
  if (state.history.length === 0) {
    showDemoData();
  }
}

function bindEvents() {
  document.getElementById("search-btn").addEventListener("click", function() {
    var topic = document.getElementById("search-input").value.trim();
    if (topic.length >= 2) handleSearch(topic);
  });

  document.getElementById("search-input").addEventListener("keypress", function(e) {
    if (e.key === "Enter") {
      var topic = e.target.value.trim();
      if (topic.length >= 2) handleSearch(topic);
    }
  });

  document.querySelectorAll(".topic-chip").forEach(function(chip) {
    chip.addEventListener("click", function(e) {
      var topic = e.target.textContent.replace(/[^a-zA-Z\s]/g, '').trim();
      document.getElementById("search-input").value = topic;
      handleSearch(topic);
    });
  });

  document.getElementById("btn-diet").addEventListener("click", openMediaDietModal);

  document.getElementById("close-modal").addEventListener("click", function() {
    document.getElementById("media-diet-modal").style.display = "none";
  });
}

function showDemoData() {
  state.currentTopic = "Artificial Intelligence";
  var rawArticles = getDemoArticles(state.currentTopic);
  state.analysedArticles = rawArticles.map(function(a) { return analyzeArticle(a); });
  showToast("Showing demo analysis — search any topic above", "info");
  renderResults(state.analysedArticles);
}

function analyzeArticle(article) {
  var summarySentences = extractiveSummarise(article.content, 3);
  var analysis = calculateBiasScore(article.content);
  return Object.assign({}, article, { analysis: analysis, summarySentences: summarySentences, showCharged: false, showSummary: false });
}

function handleSearch(topic) {
  document.getElementById("results-container").innerHTML = '<div class="loader"><p style="text-align:center;color:#6b7280;">Searching for ' + topic + '...</p></div>';

  searchNews(topic).then(function(rawArticles) {
    state.currentTopic = topic;
    state.analysedArticles = rawArticles.map(analyzeArticle);
    updateSessionStats(topic);
    saveState();
    sortArticles(state.currentSort);
  });
}

function renderResults(articlesToRender) {
  if (!articlesToRender) articlesToRender = state.analysedArticles;
  var container = document.getElementById("results-container");
  container.innerHTML = "";

  var header = document.createElement("div");
  header.className = "results-header";

  var sortLatestSel = state.currentSort === 'latest' ? ' selected' : '';
  var sortMostSel = state.currentSort === 'most_biased' ? ' selected' : '';
  var sortLeastSel = state.currentSort === 'least_biased' ? ' selected' : '';
  var gridActive = state.currentView === 'grid' ? ' active' : '';
  var listActive = state.currentView === 'list' ? ' active' : '';

  header.innerHTML = '<div class="results-left">' +
    '<h2>Results for: ' + state.currentTopic + '</h2>' +
    '<span class="badge">' + articlesToRender.length + ' articles</span>' +
    '<span class="live-indicator"><span class="pulse-dot"></span> LIVE</span>' +
    '</div>' +
    '<div class="results-right">' +
    '<select id="sort-select" onchange="window.sortArticles(this.value)">' +
    '<option value="latest"' + sortLatestSel + '>Latest</option>' +
    '<option value="most_biased"' + sortMostSel + '>Most Biased</option>' +
    '<option value="least_biased"' + sortLeastSel + '>Least Biased</option>' +
    '</select>' +
    '<div class="view-toggles">' +
    '<button id="view-grid" onclick="window.toggleView(\'grid\')" class="' + gridActive + '">Grid</button>' +
    '<button id="view-list" onclick="window.toggleView(\'list\')" class="' + listActive + '">List</button>' +
    '</div></div>';
  container.appendChild(header);

  var grid = document.createElement("div");
  grid.className = "results-grid " + state.currentView;

  articlesToRender.forEach(function(article, index) {
    var card = renderArticleCard(article, index);
    grid.appendChild(card);
  });

  container.appendChild(grid);

  document.getElementById("dashboard-section").style.display = "block";
  renderTrendingDashboard();
}

function renderArticleCard(article, index) {
  var aContext = window.getBiasLabel(article.analysis.score);
  var card = document.createElement("div");
  card.className = "article-card";
  card.style.animationDelay = (index * 100) + "ms";

  var summaryHtml = '<ul class="summary-list">';
  article.summarySentences.forEach(function(s) {
    summaryHtml += '<li>' + s + '</li>';
  });
  summaryHtml += '</ul>';

  var contentHtml = article.content;
  if (article.showCharged) {
    contentHtml = highlightChargedWords(article.content, article.analysis.positiveWords, article.analysis.negativeWords);
  }

  var allCharged = article.analysis.positiveWords.concat(article.analysis.negativeWords);
  var firstWords = allCharged.slice(0, 4);
  var chargedPills = firstWords.map(function(w) {
    return '<span class="charged-pill">' + w + '</span>';
  }).join('');

  var summaryBtnText = article.showSummary ? 'Hide &#9650;' : 'Show Summary &#9660;';
  var summaryDisplay = article.showSummary ? 'block' : 'none';
  var chargedBtnText = article.showCharged ? 'Hide &larr;' : 'Show all [' + article.analysis.chargedWordCount + '] &rarr;';
  var chargedDisplay = article.showCharged ? 'block' : 'none';

  var meterId = "meter-" + article.id;
  var breakdownId = "breakdown-" + article.id;

  card.innerHTML = '<div class="card-top">' +
    '<span class="card-source" style="color:' + aContext.color + '">' + article.source + '</span>' +
    '<span class="card-time">' + article.timeAgo + '</span>' +
    '</div>' +
    '<a href="' + article.url + '" target="_blank" class="card-headline">' + article.title + '</a>' +

    '<div class="card-summary-section">' +
    '<div class="card-section-label">AI SUMMARY</div>' +
    '<button class="toggle-btn" onclick="window.toggleSummary(\'' + article.id + '\')">' + summaryBtnText + '</button>' +
    '<div class="summary-content" style="display:' + summaryDisplay + '">' + summaryHtml + '</div>' +
    '</div>' +

    '<div class="card-bias-section">' +
    '<div class="card-section-label">BIAS SCORE</div>' +
    '<div id="' + meterId + '"></div>' +
    '<div id="' + breakdownId + '"></div>' +
    '</div>' +

    '<div class="card-charged-section">' +
    '<div class="card-section-label">CHARGED LANGUAGE:</div>' +
    '<div class="charged-preview">' +
    chargedPills +
    '<button class="text-btn toggle-charged" onclick="window.toggleChargedWords(\'' + article.id + '\')">' + chargedBtnText + '</button>' +
    '</div>' +
    '<div class="charged-content" style="display:' + chargedDisplay + '"><p>' + contentHtml + '</p></div>' +
    '</div>' +

    '<div class="card-footer">' +
    '<a href="' + article.url + '" target="_blank" class="footer-btn">&#128214; Read Full Article &#8599;</a>' +
    '<button class="footer-btn action" onclick="window.handleCompare(\'' + article.id + '\')">&#128260; Compare</button>' +
    '<button class="footer-btn action" onclick="window.saveArticle(\'' + article.id + '\')">&#128190; Save</button>' +
    '</div>';

  setTimeout(function() {
    var meterEl = document.getElementById(meterId);
    var breakdownEl = document.getElementById(breakdownId);
    if (meterEl) renderBiasMeter(meterEl, article.analysis.score, aContext.color);
    if (breakdownEl) renderBiasBreakdown(breakdownEl, article.analysis);
  }, 50);

  return card;
}

function toggleSummary(articleId) {
  var article = state.analysedArticles.find(function(a) { return a.id === articleId; });
  if (article) {
    article.showSummary = !article.showSummary;
    renderResults();
  }
}

function toggleChargedWords(articleId) {
  var article = state.analysedArticles.find(function(a) { return a.id === articleId; });
  if (article) {
    article.showCharged = !article.showCharged;
    renderResults();
  }
}

function handleCompare(articleId) {
  var articleA = state.analysedArticles.find(function(a) { return a.id === articleId; });
  var others = state.analysedArticles.filter(function(a) { return a.id !== articleId && a.source !== articleA.source; });

  if (others.length === 0) {
    showToast("No other sources available to compare.", "error");
    return;
  }

  var articleB = others[0];

  var container = document.getElementById("compare-container");

  var chargedCompare = articleB.analysis.chargedWordCount > articleA.analysis.chargedWordCount ? 'more' : 'fewer';
  var biasDiff = Math.abs(articleB.analysis.score - articleA.analysis.score);
  var biasDir = articleB.analysis.score > articleA.analysis.score ? 'higher' : 'lower';

  container.innerHTML = '<div class="compare-header">' +
    '<h2>Source Comparison: ' + state.currentTopic + '</h2>' +
    '<p>How different outlets cover this story</p>' +
    '</div>' +
    '<div class="compare-grid">' +
    '<div class="compare-left slideInLeft" id="compare-a"></div>' +
    '<div class="compare-right slideInRight" id="compare-b"></div>' +
    '</div>' +
    '<div class="compare-chart-wrapper">' +
    '<div id="compare-chart"></div>' +
    '<p class="compare-conclusion"><strong>' + articleB.source + '</strong> uses ' + chargedCompare +
    ' charged language (' + articleB.analysis.chargedWordCount + ' vs ' + articleA.analysis.chargedWordCount +
    ') and scores ' + biasDiff + '% ' + biasDir +
    ' on our bias meter compared to <strong>' + articleA.source + '</strong>.</p>' +
    '</div>';

  var cardA = renderArticleCard(articleA, 0);
  var cardB = renderArticleCard(articleB, 1);

  container.querySelector("#compare-a").appendChild(cardA);
  container.querySelector("#compare-b").appendChild(cardB);

  renderComparisonChart(container.querySelector("#compare-chart"), articleA, articleB);
  container.style.display = "block";
  container.scrollIntoView({ behavior: 'smooth' });
}

function sortArticles(sortBy) {
  state.currentSort = sortBy;
  var sorted = state.analysedArticles.slice();

  if (sortBy === 'latest') {
    sorted.sort(function(a, b) { return new Date(b.publishedAt) - new Date(a.publishedAt); });
  } else if (sortBy === 'most_biased') {
    sorted.sort(function(a, b) { return b.analysis.score - a.analysis.score; });
  } else if (sortBy === 'least_biased') {
    sorted.sort(function(a, b) { return a.analysis.score - b.analysis.score; });
  }

  renderResults(sorted);
}

function toggleView(view) {
  state.currentView = view;
  var grid = document.querySelector('.results-grid');
  if (grid) {
    grid.className = "results-grid " + view;
  }
  // Update toggle button active state
  var gridBtn = document.getElementById("view-grid");
  var listBtn = document.getElementById("view-list");
  if (gridBtn) gridBtn.className = view === 'grid' ? 'active' : '';
  if (listBtn) listBtn.className = view === 'list' ? 'active' : '';
}

function updateSessionStats(topic) {
  state.sessionStats.articlesAnalysed += state.analysedArticles.length;
  if (state.sessionStats.topicsSearchedList.indexOf(topic) === -1) {
    state.sessionStats.topicsSearched++;
    state.sessionStats.topicsSearchedList.push(topic);
  }

  state.analysedArticles.forEach(function(a) {
    state.history.push(a);
    state.sessionStats.biasScores.push(a.analysis.score);
    var source = a.source;
    if (!state.sessionStats.sourcesRead[source]) {
      state.sessionStats.sourcesRead[source] = { count: 0, totalBias: 0 };
    }
    state.sessionStats.sourcesRead[source].count++;
    state.sessionStats.sourcesRead[source].totalBias += a.analysis.score;
  });

  renderStatsBar();
}

function renderStatsBar() {
  var avgBias = "--";
  if (state.sessionStats.biasScores.length) {
    var sum = 0;
    for (var i = 0; i < state.sessionStats.biasScores.length; i++) sum += state.sessionStats.biasScores[i];
    avgBias = Math.round(sum / state.sessionStats.biasScores.length);
  }

  var mostBiasedSource = "--";
  var maxBias = -1;
  var sources = Object.keys(state.sessionStats.sourcesRead);
  for (var j = 0; j < sources.length; j++) {
    var s = state.sessionStats.sourcesRead[sources[j]];
    var avg = s.totalBias / s.count;
    if (avg > maxBias) {
      maxBias = avg;
      mostBiasedSource = sources[j];
    }
  }

  var bar = document.getElementById("live-stats");
  bar.innerHTML = '<div class="stat-item">&#128240; Articles Analysed: ' + state.sessionStats.articlesAnalysed + '</div>' +
    '<div class="stat-item">&#128269; Topics Searched: ' + state.sessionStats.topicsSearched + '</div>' +
    '<div class="stat-item">&#9888;&#65039; Avg Bias Score: ' + avgBias + (avgBias !== '--' ? '%' : '') + '</div>' +
    '<div class="stat-item">&#128202; Most Biased Source: ' + mostBiasedSource + '</div>';
}

function renderTrendingDashboard() {
  var sourceKeys = Object.keys(state.sessionStats.sourcesRead);
  if (sourceKeys.length < 2) return;

  var sourcesList = sourceKeys.map(function(k) {
    var s = state.sessionStats.sourcesRead[k];
    return { name: k, avg: Math.round(s.totalBias / s.count) };
  });

  sourcesList.sort(function(a, b) { return a.avg - b.avg; });
  var least = sourcesList[0];
  var most = sourcesList[sourcesList.length - 1];

  var dashboard = document.getElementById("trending-dashboard");
  dashboard.innerHTML = '<div class="trending-cards">' +
    '<div class="trending-card">' +
    '<div class="badge green">Most Objective</div>' +
    '<h3>' + least.name + '</h3>' +
    '<p>Average bias: <strong>' + least.avg + '%</strong></p>' +
    '</div>' +
    '<div class="trending-card">' +
    '<div class="badge red">High Opinion Content</div>' +
    '<h3>' + most.name + '</h3>' +
    '<p>Average bias: <strong>' + most.avg + '%</strong></p>' +
    '</div>' +
    '<div class="trending-card" id="heatmap">' +
    '<div class="badge blue">Topic Heatmap</div>' +
    '</div></div>';

  renderTopicCloud(document.getElementById("heatmap"), state.sessionStats.topicsSearchedList);
}

function openMediaDietModal() {
  document.getElementById("media-diet-modal").style.display = "flex";

  setTimeout(function() {
    renderMediaDietChart(document.getElementById("modal-diet-chart"), state.history);
    renderTopicCloud(document.getElementById("modal-topic-cloud"), state.sessionStats.topicsSearchedList);

    var avgBias = 0;
    if (state.sessionStats.biasScores.length) {
      var sum = 0;
      for (var i = 0; i < state.sessionStats.biasScores.length; i++) sum += state.sessionStats.biasScores[i];
      avgBias = Math.round(sum / state.sessionStats.biasScores.length);
    }
    var advice = document.getElementById("diet-advice");
    if (avgBias > 60) {
      advice.innerHTML = '<div class="advice advice-amber">Consider reading more neutral sources for a balanced media diet.</div>';
    } else {
      advice.innerHTML = '<div class="advice advice-green">Good balance! You are reading from multiple perspectives.</div>';
    }

    document.getElementById("modal-stat-total").innerText = state.history.length;
    document.getElementById("modal-stat-avgbias").innerText = avgBias + "%";
  }, 100);
}

function saveArticle(articleId) {
  var article = state.analysedArticles.find(function(a) { return a.id === articleId; });
  if (article && !state.savedArticles.find(function(a) { return a.id === articleId; })) {
    state.savedArticles.push(article);
    saveState();
    showToast("Article saved!", "success");
  } else {
    showToast("Article already saved!", "info");
  }
}

function showToast(message, type, duration) {
  if (!type) type = "success";
  if (!duration) duration = 3000;
  var toast = document.createElement("div");
  toast.className = "toast toast-" + type;
  toast.innerText = message;
  document.body.appendChild(toast);

  setTimeout(function() {
    toast.style.animation = "slideOutRight 0.3s ease-in forwards";
    setTimeout(function() { toast.remove(); }, 300);
  }, duration);
}

function saveState() {
  try {
    localStorage.setItem("biasLensData", JSON.stringify({
      history: state.history,
      savedArticles: state.savedArticles,
      sessionStats: state.sessionStats
    }));
  } catch (e) { }
}

function loadState() {
  try {
    var dat = localStorage.getItem("biasLensData");
    if (dat) {
      var parsed = JSON.parse(dat);
      state.history = parsed.history || [];
      state.savedArticles = parsed.savedArticles || [];
      state.sessionStats = parsed.sessionStats || state.sessionStats;
    }
  } catch (e) { }
}

window.sortArticles = sortArticles;
window.toggleView = toggleView;
window.toggleSummary = toggleSummary;
window.toggleChargedWords = toggleChargedWords;
window.handleCompare = handleCompare;
window.saveArticle = saveArticle;

window.onload = init;
