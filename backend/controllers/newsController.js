const News = require("../models/News");

const FINNEWS_API_URL =
  process.env.FINNEWS_API_URL || "http://51.20.2.110:3000/api/v2/article?limit=5";

const inferSentiment = (text = "") => {
  const value = text.toLowerCase();
  if (value.includes("bullish") || value.includes("rise") || value.includes("positive")) {
    return "Positive";
  }
  if (value.includes("bearish") || value.includes("fall") || value.includes("crash")) {
    return "Negative";
  }
  return "Neutral";
};

const mapExternalArticleToNews = (article) => ({
  title: article.title || "Untitled",
  description: article.summary || "No summary available",
  sentiment: inferSentiment(`${article.summary || ""} ${article.title || ""}`),
  source: article.source || "",
  url: article.url || "",
  imageUrl: article.imageUrl || "",
  publishedDate: article.Date || "",
  insights: Array.isArray(article.insights) ? article.insights : [],
});

const syncExternalNews = async (req, res, next) => {
  try {
    const response = await fetch(FINNEWS_API_URL);
    if (!response.ok) {
      throw new Error(`Fin News API failed with status ${response.status}`);
    }

    const payload = await response.json();
    const articles = Array.isArray(payload.articles) ? payload.articles : [];

    const syncResult = await Promise.all(
      articles.map(async (article) => {
        const data = mapExternalArticleToNews(article);
        const doc = await News.findOneAndUpdate(
          { title: data.title, source: data.source },
          data,
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );
        return doc;
      })
    );

    res.json({
      success: true,
      count: syncResult.length,
      message: "Fin News synced successfully",
    });
  } catch (error) {
    next(error);
  }
};

const createNews = async (req, res, next) => {
  try {
    const news = await News.create(req.body);
    res.status(201).json(news);
  } catch (error) {
    next(error);
  }
};

const getNews = async (req, res, next) => {
  try {
    const shouldSync = req.query.sync === "true";

    if (shouldSync) {
      const response = await fetch(FINNEWS_API_URL);
      if (!response.ok) {
        throw new Error(`Fin News API failed with status ${response.status}`);
      }
      const payload = await response.json();
      const articles = Array.isArray(payload.articles) ? payload.articles : [];

      await Promise.all(
        articles.map(async (article) => {
          const data = mapExternalArticleToNews(article);
          await News.findOneAndUpdate(
            { title: data.title, source: data.source },
            data,
            { upsert: true, new: true, setDefaultsOnInsert: true }
          );
        })
      );
    }

    const data = await News.find().sort({ createdAt: -1 }).limit(50);
    res.json(data);
  } catch (error) {
    next(error);
  }
};

module.exports = { createNews, getNews, syncExternalNews };
