// news.js

const GNEWS_API_KEY = "YOUR_GNEWS_KEY_HERE";
const GNEWS_BASE = "https://gnews.io/api/v4";

function generateId() {
  return Math.random().toString(36).substr(2, 9);
}

function formatTimeAgo(dateString) {
  const now = new Date();
  const then = new Date(dateString);
  const diff = (now - then) / 1000;
  
  if (diff < 3600) return `${Math.floor(diff/60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff/3600)}h ago`;
  return `${Math.floor(diff/86400)}d ago`;
}

function getDemoArticles(topic) {
  return [
    {
      id: generateId(),
      title: `${topic}: Key Developments and Analysis`,
      source: "Reuters",
      sourceUrl: "#",
      url: "#",
      image: "",
      publishedAt: new Date().toISOString(),
      timeAgo: formatTimeAgo(new Date().toISOString()),
      description: `Detailed factual reporting on ${topic}.`,
      content: `In recent developments regarding ${topic}, statistics show a measured increase of 14 percent in relevant activities. According to data published this morning, approximately 2.4 million participants were recorded in the demographic survey. The newly announced framework includes verified steps aiming at sustainable growth. Researchers calculated the effects and confirmed the baseline projections. This study finds that previous findings align with these new facts. The verified records represent a major milestone.`
    },
    {
      id: generateId(),
      title: `${topic}: What Experts Are Saying`,
      source: "BBC News",
      sourceUrl: "#",
      url: "#",
      image: "",
      publishedAt: new Date().toISOString(),
      timeAgo: formatTimeAgo(new Date().toISOString()),
      description: `Analysis from industry experts.`,
      content: `The situation concerning ${topic} has evolved. Analysts believe that these changes could impact the market. Sources suggest that a shift in strategy is likely. Expert opinions vary, but many feel optimistic. It seems that the upcoming quarter will be decisive. According to experts, the timeline remains flexible. Some critics say the approach is unconventional, but supporters claim it's necessary.`
    },
    {
      id: generateId(),
      title: `The Shocking Truth About ${topic}`,
      source: "OpinionPost",
      sourceUrl: "#",
      url: "#",
      image: "",
      publishedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
      timeAgo: formatTimeAgo(new Date(Date.now() - 3600000 * 2).toISOString()),
      description: `An alarming look into the subject.`,
      content: `This is an absolute crisis regarding ${topic}. The shocking reality is that authorities are failing to act. Devastating consequences await if we ignore this danger. Experts warn that the current trajectory is a catastrophe. This alarming trend is a severe threat to our ongoing stability. Critics have blasted the outrageously controversial decisions made recently. It is a desperate situation that requires brutal honesty.`
    },
    {
      id: generateId(),
      title: `${topic}: A Complete Disaster`,
      source: "PoliticalBlog",
      sourceUrl: "#",
      url: "#",
      image: "",
      publishedAt: new Date(Date.now() - 3600000 * 5).toISOString(),
      timeAgo: formatTimeAgo(new Date(Date.now() - 3600000 * 5).toISOString()),
      description: `Highly critical opinion piece.`,
      content: `The response to ${topic} is totally and utterly disastrous. Completely scandalous choices have caused extreme chaos and turmoil. The worst possible outcome is now a deeply terrifying reality. The alleged solution has failed massively. Highly critical voices have slammed the utterly desperate attempts to restore order. The catastrophic collapse is seriously devastating. Many strongly contend that everything is ruined, absolutely terrible.`
    },
    {
      id: generateId(),
      title: `${topic}: India's Perspective`,
      source: "The Hindu",
      sourceUrl: "#",
      url: "#",
      image: "",
      publishedAt: new Date().toISOString(),
      timeAgo: formatTimeAgo(new Date().toISOString()),
      description: `Factual developments in the Indian context.`,
      content: `In India, progress on ${topic} continues steadily. The ministry announced a budget allocation of 450 million. According to data released by the committee, infrastructure projects have been verified across 12 sectors. Statistics show a 5 percent increase in overall output compared to last year. Researchers confirmed the results of the phase two study. The measured approach aims for long-term resilience.`
    },
    {
      id: generateId(),
      title: `${topic}: Latest Updates`,
      source: "NDTV",
      sourceUrl: "#",
      url: "#",
      image: "",
      publishedAt: new Date(Date.now() - 3600000).toISOString(),
      timeAgo: formatTimeAgo(new Date(Date.now() - 3600000).toISOString()),
      description: `Breaking news and context.`,
      content: `Latest developments on ${topic} showcase mixed reactions. Analysts believe the government's move could spark debate. While some sources say it is a massive step forward, others warn of unforeseen challenges. The market recorded a slight dip initially. Supporters claim the long-term benefits are clear, but opposition leaders blasted the hurried roll-out. Seemingly, more consultations are scheduled.`
    }
  ];
}

function parseGNewsArticle(article) {
  return {
    id: generateId(),
    title: article.title,
    description: article.description || "",
    content: article.content || article.description || "",
    source: article.source.name,
    sourceUrl: article.source.url,
    url: article.url,
    image: article.image || "",
    publishedAt: article.publishedAt,
    timeAgo: formatTimeAgo(article.publishedAt)
  };
}

async function searchNews(topic, maxResults = 10) {
  if (GNEWS_API_KEY === "YOUR_GNEWS_KEY_HERE" || !GNEWS_API_KEY) {
    return getDemoArticles(topic);
  }
  try {
    const url = `${GNEWS_BASE}/search?q=${encodeURIComponent(topic)}&token=${GNEWS_API_KEY}&lang=en&max=${maxResults}&sortby=publishedAt`;
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.articles && data.articles.length > 0) {
      return data.articles.map(parseGNewsArticle);
    } else {
      return getDemoArticles(topic);
    }
  } catch (err) {
    console.error(err);
    return getDemoArticles(topic);
  }
}

async function fetchRSSFallback(feedUrl) {
  try {
    const proxy = "https://api.allorigins.win/get?url=";
    const response = await fetch(proxy + encodeURIComponent(feedUrl));
    const data = await response.json();
    const xml = new DOMParser().parseFromString(data.contents, "text/xml");
    const items = xml.querySelectorAll("item");
    
    return Array.from(items).slice(0, 10).map(item => ({
      id: generateId(),
      title: item.querySelector("title")?.textContent || "",
      description: item.querySelector("description")?.textContent || "",
      content: item.querySelector("description")?.textContent || "",
      source: "BBC News",
      url: item.querySelector("link")?.textContent || "",
      image: "",
      publishedAt: item.querySelector("pubDate")?.textContent || new Date().toISOString(),
      timeAgo: "Recently"
    }));
  } catch (err) {
    return [];
  }
}

window.searchNews = searchNews;
window.getDemoArticles = getDemoArticles;
window.fetchRSSFallback = fetchRSSFallback;
window.formatTimeAgo = formatTimeAgo;
window.generateId = generateId;
