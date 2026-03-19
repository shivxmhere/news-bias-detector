// nlp.js

const POSITIVE_CHARGED = ["breakthrough", "revolutionary", "incredible", "amazing", "triumph", "historic", "landmark", "unprecedented", "sensational", "spectacular", "phenomenal", "remarkable", "outstanding", "heroic", "visionary", "bold", "powerful", "successful", "winning", "leading", "best", "greatest", "perfect", "excellent", "superior"];
const NEGATIVE_CHARGED = ["crisis", "disaster", "catastrophe", "threat", "danger", "alarming", "shocking", "outrageous", "scandalous", "controversial", "failed", "worst", "devastating", "brutal", "harsh", "severe", "exploded", "slammed", "blasted", "accused", "alleged", "claimed", "warned", "feared", "desperate", "chaos", "turmoil", "collapse"];
const OPINION_MARKERS = ["believes", "thinks", "feels", "suggests", "claims", "argues", "insists", "contends", "apparently", "seemingly", "reportedly", "allegedly", "supposedly", "according to", "experts say", "analysts believe", "sources say", "it appears", "it seems", "many feel", "critics say", "supporters claim"];
const FACTUAL_MARKERS = ["according to data", "statistics show", "research confirms", "study finds", "percent", "million", "billion", "confirmed", "announced", "published", "recorded", "measured", "calculated", "verified"];
const INTENSIFIERS = ["very", "extremely", "absolutely", "completely", "totally", "utterly", "deeply", "seriously", "highly", "greatly", "massively", "enormously"];

function tokenize(text) {
  return text.replace(/[^\w\s]/g, ' ').split(/\s+/).filter(w => w.length > 2);
}

function getChargedWords(text, type) {
  const lexicon = type === "positive" ? POSITIVE_CHARGED : NEGATIVE_CHARGED;
  const tokens = tokenize(text.toLowerCase());
  const found = tokens.filter(t => lexicon.includes(t));
  return [...new Set(found)];
}

function getOpinionMarkers(text) {
  const lowerText = text.toLowerCase();
  return OPINION_MARKERS.filter(marker => lowerText.includes(marker));
}

function highlightChargedWords(text, positiveWords, negativeWords) {
  let result = text;
  positiveWords.forEach(word => {
    // using word boundaries and case insensitive
    result = result.replace(new RegExp(`\\b(${word})\\b`, 'gi'), `<mark class="charged-positive">$1</mark>`);
  });
  negativeWords.forEach(word => {
    result = result.replace(new RegExp(`\\b(${word})\\b`, 'gi'), `<mark class="charged-negative">$1</mark>`);
  });
  return result;
}

function extractiveSummarise(text, numSentences = 3) {
  // Step 1: Split into sentences
  const rawSentences = text.split(/(?<=[.!?])\s+/);
  const sentences = rawSentences.filter(s => s.length >= 40 && s.length <= 200).slice(1); // remove first
  
  if (sentences.length <= numSentences) return sentences.length ? sentences : rawSentences.slice(0, numSentences);

  // Step 2: Score each sentence
  const scoreMap = new Map();
  sentences.forEach((sentence, index) => {
    let score = 0;
    const words = tokenize(sentence);
    const lowerSentence = sentence.toLowerCase();
    
    words.forEach(word => {
      const w = word.toLowerCase();
      if (POSITIVE_CHARGED.includes(w)) score += 2;
      if (NEGATIVE_CHARGED.includes(w)) score += 2;
      if (word.length > 7) score += 0.5;
      if (word[0] === word[0].toUpperCase()) score += 1; // Basic capitalization check
    });

    FACTUAL_MARKERS.forEach(marker => {
      if (lowerSentence.includes(marker)) score += 3;
    });

    // Bonuses / Penalties
    if (/\d/.test(sentence)) score += 3;
    if (index < sentences.length * 0.3) score += 2;
    if (/(click|read|subscribe)/i.test(sentence)) score -= 5;
    
    scoreMap.set(sentence, words.length > 0 ? score / words.length : 0);
  });

  // Step 3 & 4
  const sorted = [...sentences].sort((a, b) => scoreMap.get(b) - scoreMap.get(a)).slice(0, numSentences);
  return sentences.filter(s => sorted.includes(s));
}

function calculateBiasScore(text) {
  const tokens = tokenize(text.toLowerCase());
  const lowerText = text.toLowerCase();
  
  const positiveCount = tokens.filter(t => POSITIVE_CHARGED.includes(t)).length;
  const negativeCount = tokens.filter(t => NEGATIVE_CHARGED.includes(t)).length;
  const totalCharged = positiveCount + negativeCount;
  
  const polarity = totalCharged === 0 ? 0 : (positiveCount - negativeCount) / totalCharged;
  
  const chargedDensity = totalCharged / tokens.length;
  const chargedDensityNorm = Math.min(chargedDensity * 10, 1) || 0;
  
  const opinionCount = OPINION_MARKERS.filter(m => lowerText.includes(m)).length;
  const factCount = FACTUAL_MARKERS.filter(m => lowerText.includes(m)).length;
  const total = opinionCount + factCount;
  
  const subjectivity = total === 0 ? 0.5 : opinionCount / total;
  
  const intensifierCount = tokens.filter(t => INTENSIFIERS.includes(t)).length;
  const intensifierBoost = Math.min(intensifierCount * 0.05, 0.2);
  
  const rawBias = (Math.abs(polarity) * 0.3) + (chargedDensityNorm * 0.4) + (subjectivity * 0.3) + intensifierBoost;
  let biasScore = Math.round(rawBias * 100);
  biasScore = Math.min(biasScore, 100);
  
  return {
    score: isNaN(biasScore) ? 0 : biasScore,
    polarity: polarity.toFixed(2),
    subjectivity: subjectivity.toFixed(2),
    chargedWordCount: totalCharged,
    positiveWords: getChargedWords(text, "positive"),
    negativeWords: getChargedWords(text, "negative"),
    opinionMarkers: getOpinionMarkers(text)
  };
}

function getBiasLabel(score) {
  if (score <= 25) return { label: "Neutral", color: "#2d6a4f", emoji: "🟢", description: "Mostly factual language" };
  if (score <= 50) return { label: "Mildly Biased", color: "#e9c46a", emoji: "🟡", description: "Some opinion language" };
  if (score <= 75) return { label: "Moderately Biased", color: "#f4a261", emoji: "🟠", description: "Notable charged language" };
  return { label: "Highly Biased", color: "#c1121f", emoji: "🔴", description: "Strong opinion language" };
}

window.extractiveSummarise = extractiveSummarise;
window.calculateBiasScore = calculateBiasScore;
window.getChargedWords = getChargedWords;
window.getBiasLabel = getBiasLabel;
window.highlightChargedWords = highlightChargedWords;
window.tokenize = tokenize;
