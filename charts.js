// charts.js

function renderBiasMeter(container, score, color) {
  container.innerHTML = `
    <div class="bias-meter">
      <div class="meter-labels">
        <span>Neutral</span>
        <span>Highly Biased</span>
      </div>
      <div class="meter-track">
        <div class="meter-fill" style="width: 0%; background-color: ${color}">
          <span class="meter-score">${score}%</span>
        </div>
      </div>
      <div class="meter-zones">
        <div style="background-color: #2d6a4f;"></div>
        <div style="background-color: #e9c46a;"></div>
        <div style="background-color: #f4a261;"></div>
        <div style="background-color: #c1121f;"></div>
      </div>
    </div>
  `;
  
  setTimeout(() => {
    const fill = container.querySelector('.meter-fill');
    if (fill) fill.style.width = `${score}%`;
  }, 100);
}

function renderBiasBreakdown(container, biasData) {
  container.innerHTML = `
    <div class="bias-breakdown">
      <span class="stat-pill" style="color: #023e8a; border-color: #023e8a; background: rgba(2,62,138,0.05)">Polarity: ${biasData.polarity > 0 ? '+' : ''}${biasData.polarity}</span>
      <span class="stat-pill" style="color: #6b21a8; border-color: #6b21a8; background: rgba(107,33,168,0.05)">Subjectivity: ${biasData.subjectivity}</span>
      <span class="stat-pill" style="color: #c1121f; border-color: #c1121f; background: rgba(193,18,31,0.05)">Charged Words: ${biasData.chargedWordCount}</span>
    </div>
  `;
}

function renderComparisonChart(container, articleA, articleB) {
  const metrics = [
    { label: "Bias Score", a: articleA.analysis.score, b: articleB.analysis.score, max: 100 },
    { label: "Polarity", a: parseFloat(articleA.analysis.polarity), b: parseFloat(articleB.analysis.polarity), max: 1, isScale: true },
    { label: "Subjectivity", a: parseFloat(articleA.analysis.subjectivity), b: parseFloat(articleB.analysis.subjectivity), max: 1 },
    { label: "Charged Words", a: articleA.analysis.chargedWordCount, b: articleB.analysis.chargedWordCount, max: Math.max(articleA.analysis.chargedWordCount, articleB.analysis.chargedWordCount) || 1 }
  ];

  let html = `<div class="comparison-chart">`;
  
  metrics.forEach(m => {
    let widthA = (Math.abs(m.a) / m.max) * 100 + '%';
    let widthB = (Math.abs(m.b) / m.max) * 100 + '%';
    
    html += `
      <div class="compare-row">
        <div class="compare-label">${m.label}</div>
        <div class="compare-bars">
          <div class="compare-bar-container a">
            <span class="compare-val">${m.a}</span>
            <div class="compare-bar" style="width: 0; background-color: #023e8a;" data-width="${widthA}"></div>
          </div>
          <div class="compare-bar-container b">
            <div class="compare-bar" style="width: 0; background-color: #c1121f;" data-width="${widthB}"></div>
            <span class="compare-val">${m.b}</span>
          </div>
        </div>
      </div>
    `;
  });
  
  html += `</div>`;
  container.innerHTML = html;

  setTimeout(() => {
    container.querySelectorAll('.compare-bar').forEach(bar => {
      bar.style.width = bar.dataset.width;
    });
  }, 100);
}

function renderMediaDietChart(container, history) {
  let thresholds = [0, 0, 0, 0];
  history.forEach(article => {
    const s = article.analysis.score;
    if (s <= 25) thresholds[0]++;
    else if (s <= 50) thresholds[1]++;
    else if (s <= 75) thresholds[2]++;
    else thresholds[3]++;
  });
  
  const total = history.length || 1;
  const p1 = (thresholds[0]/total)*100;
  const p2 = (thresholds[1]/total)*100;
  const p3 = (thresholds[2]/total)*100;
  const p4 = (thresholds[3]/total)*100;

  container.innerHTML = `
    <div class="media-diet-chart">
      <div class="diet-bar">
        <div style="width: ${p1}%; background: #2d6a4f;" title="Neutral: ${Math.round(p1)}%"></div>
        <div style="width: ${p2}%; background: #e9c46a;" title="Mild: ${Math.round(p2)}%"></div>
        <div style="width: ${p3}%; background: #f4a261;" title="Moderate: ${Math.round(p3)}%"></div>
        <div style="width: ${p4}%; background: #c1121f;" title="High: ${Math.round(p4)}%"></div>
      </div>
      <div class="diet-legend">
        <span><span class="legend-dot" style="background:#2d6a4f"></span> Neutral (${Math.round(p1)}%)</span>
        <span><span class="legend-dot" style="background:#e9c46a"></span> Mild (${Math.round(p2)}%)</span>
        <span><span class="legend-dot" style="background:#f4a261"></span> Moderate (${Math.round(p3)}%)</span>
        <span><span class="legend-dot" style="background:#c1121f"></span> High (${Math.round(p4)}%)</span>
      </div>
    </div>
  `;
}

function renderTopicCloud(container, topicsList) {
  const counts = {};
  topicsList.forEach(t => {
    const topic = t.toLowerCase();
    counts[topic] = (counts[topic] || 0) + 1;
  });

  container.innerHTML = `<div class="topic-cloud"></div>`;
  const cloud = container.querySelector('.topic-cloud');
  
  Object.entries(counts).forEach(([topic, count], index) => {
    const el = document.createElement('div');
    el.className = 'cloud-word';
    el.textContent = topic;
    const size = 0.8 + (count * 0.2);
    el.style.fontSize = `${Math.min(size, 2)}rem`;
    el.style.transform = `rotate(${(Math.random() - 0.5) * 10}deg)`;
    el.style.color = index % 2 === 0 ? '#c1121f' : '#023e8a';
    cloud.appendChild(el);
  });
}

window.renderBiasMeter = renderBiasMeter;
window.renderBiasBreakdown = renderBiasBreakdown;
window.renderComparisonChart = renderComparisonChart;
window.renderMediaDietChart = renderMediaDietChart;
window.renderTopicCloud = renderTopicCloud;
