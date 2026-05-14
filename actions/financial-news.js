"use server";

import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/prisma";

const RSS_FEEDS = [
  "https://www.cnbc.com/id/100003114/device/rss/rss.html", // Markets
  "https://feeds.content.dowjones.io/public/rss/RSSMarketsMain",
  "https://www.marketwatch.com/rss/topstories",
  "https://www.investing.com/rss/news_25.rss", // Stock Market News
];

const CATEGORY_NEWS_KEYWORDS = {
  investments: ["stocks", "equity", "mutual fund", "index", "earnings", "ipo"],
  business: ["business", "corporate", "company", "industry", "startup"],
  travel: ["aviation", "tourism", "oil", "fuel", "airline"],
  transportation: ["auto", "vehicle", "fuel", "oil", "transport"],
  healthcare: ["pharma", "healthcare", "hospital", "drug"],
  groceries: ["inflation", "food prices", "retail", "consumer"],
  food: ["food inflation", "consumer", "retail", "fmcg"],
  shopping: ["retail", "consumer", "e-commerce", "fmcg"],
  utilities: ["power", "electricity", "gas", "energy", "tariff"],
  insurance: ["insurance", "policy", "claims", "insurer"],
  housing: ["real estate", "property", "housing", "mortgage"],
};

const INVESTMENT_KEYWORDS = [
  "stock",
  "stocks",
  "share",
  "shares",
  "equity",
  "market",
  "markets",
  "invest",
  "investment",
  "portfolio",
  "index",
  "indices",
  "nifty",
  "sensex",
  "dow",
  "nasdaq",
  "s&p",
  "earnings",
  "ipo",
  "bond",
  "fed",
  "interest rate",
];

function decodeHtml(value = "") {
  return value
    .replace(/<!\[CDATA\[(.*?)\]\]>/gs, "$1")
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function pickTag(item, tagName) {
  const match = item.match(new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, "i"));
  return match ? decodeHtml(match[1]) : "";
}

function parseRssItems(xml, maxItems = 5) {
  const items = xml.match(/<item[\s\S]*?<\/item>/gi) || [];

  return items.slice(0, maxItems).map((item) => {
    const link = pickTag(item, "link");
    const dateRaw = pickTag(item, "pubDate");
    const parsedDate = dateRaw ? new Date(dateRaw) : null;

    return {
      title: pickTag(item, "title") || "Untitled",
      summary: (pickTag(item, "description") || "No summary available").slice(0, 150) + "...",
      source: link ? new URL(link).hostname.replace("www.", "") : "unknown",
      date: parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString().slice(0, 10) : "",
      link,
    };
  }).filter((n) => n.link);
}

function scoreInvestmentRelevance(item) {
  const text = `${item.title} ${item.summary}`.toLowerCase();
  return INVESTMENT_KEYWORDS.reduce((score, keyword) => {
    return score + (text.includes(keyword) ? 1 : 0);
  }, 0);
}

function scorePreferenceRelevance(item, preferenceKeywords = []) {
  const text = `${item.title} ${item.summary}`.toLowerCase();
  return preferenceKeywords.reduce(
    (score, keyword) => score + (text.includes(keyword.toLowerCase()) ? 2 : 0),
    0
  );
}

function detectMood(text) {
  const t = text.toLowerCase();
  const positive = ["rally", "gain", "surge", "beat", "up", "record high", "bull"];
  const negative = ["fall", "drop", "slump", "miss", "down", "selloff", "bear"];
  const upScore = positive.reduce((n, w) => n + (t.includes(w) ? 1 : 0), 0);
  const downScore = negative.reduce((n, w) => n + (t.includes(w) ? 1 : 0), 0);
  if (upScore > downScore) return "Bullish";
  if (downScore > upScore) return "Bearish";
  return "Neutral";
}

function detectTheme(text) {
  const t = text.toLowerCase();
  if (t.includes("ipo")) return "IPO";
  if (t.includes("earnings") || t.includes("quarter")) return "Earnings";
  if (t.includes("fed") || t.includes("interest rate")) return "Rates";
  if (t.includes("nifty") || t.includes("sensex") || t.includes("india")) return "India";
  if (t.includes("oil") || t.includes("gold") || t.includes("commodity")) return "Commodities";
  return "Markets";
}

export async function getFinancialNews() {
  try {
    const { userId } = await auth();

    let preferenceKeywords = [];
    let topCategories = [];

    if (userId) {
      const user = await db.user.findUnique({
        where: { clerkUserId: userId },
        select: { id: true },
      });

      if (user) {
        const recentTransactions = await db.transaction.findMany({
          where: { userId: user.id },
          select: { category: true },
          orderBy: { date: "desc" },
          take: 100,
        });

        const categoryCount = recentTransactions.reduce((acc, tx) => {
          acc[tx.category] = (acc[tx.category] || 0) + 1;
          return acc;
        }, {});

        topCategories = Object.entries(categoryCount)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([category]) => category);

        preferenceKeywords = topCategories.flatMap(
          (category) => CATEGORY_NEWS_KEYWORDS[category] || [category]
        );
      }
    }

    const results = await Promise.allSettled(
      RSS_FEEDS.map(async (feedUrl) => {
        const res = await fetch(feedUrl, {
          cache: "no-store",
          headers: {
            "User-Agent": "Mozilla/5.0 (compatible; WelthAI/1.0; +http://localhost)",
            Accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
          },
        });

        if (!res.ok) {
          throw new Error(`Failed to fetch feed: ${res.status}`);
        }

        const xml = await res.text();
        return parseRssItems(xml, 5);
      })
    );

    const allNews = results
      .filter((r) => r.status === "fulfilled")
      .flatMap((r) => r.value)
      .map((item) => {
        const text = `${item.title} ${item.summary}`;
        const baseRelevance = scoreInvestmentRelevance(item);
        const userRelevance = scorePreferenceRelevance(item, preferenceKeywords);
        return {
          ...item,
          relevance: baseRelevance + userRelevance,
          personalized: userRelevance > 0,
          mood: detectMood(text),
          theme: detectTheme(text),
        };
      })
      .filter((item) => item.relevance > 0)
      .sort((a, b) => b.relevance - a.relevance)
      .slice(0, 10)
      .map(({ relevance, ...item }) => item);

    if (allNews.length === 0) {
      return {
        success: false,
        error: "Unable to fetch news at this time. Please try again later.",
      };
    }

    return { success: true, news: allNews, topCategories };
  } catch (error) {
    console.error("Error fetching financial news:", error);
    return {
      success: false,
      error: "Failed to fetch financial news. Please try again later.",
    };
  }
}
