"use client";

import { useEffect, useState } from "react";
import { getFinancialNews } from "@/actions/financial-news";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Newspaper,
  Loader2,
  AlertCircle,
  ExternalLink,
  PlayCircle,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  BarChart3,
} from "lucide-react";
import { useLanguage } from "@/context/language-context";

const THEME_IMAGE_MAP = {
  IPO: "https://images.unsplash.com/photo-1559526324-593bc073d938?auto=format&fit=crop&w=1200&q=80",
  Earnings:
    "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80",
  Rates:
    "https://images.unsplash.com/photo-1633158829585-23ba8f7c8caf?auto=format&fit=crop&w=1200&q=80",
  India:
    "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1200&q=80",
  Commodities:
    "https://images.unsplash.com/photo-1610375461369-d613b5642d54?auto=format&fit=crop&w=1200&q=80",
  Markets:
    "https://images.unsplash.com/photo-1642790106117-e829e14a795f?auto=format&fit=crop&w=1200&q=80",
};

function getThemeImage(theme = "Markets") {
  return THEME_IMAGE_MAP[theme] || THEME_IMAGE_MAP.Markets;
}

function getVideoSearchLink(item) {
  const query = encodeURIComponent(`${item.title} stock market analysis`);
  return `https://www.youtube.com/results?search_query=${query}`;
}

export function FinancialNews() {
  const { t, language } = useLanguage();
  const tf = (key, fallback) =>
    language === "en" ? t(key) || fallback : t(key) || "";
  const [news, setNews] = useState([]);
  const [topCategories, setTopCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [tab, setTab] = useState("Discover");

  const featured = news.slice(0, 5);
  const active = featured[activeIndex] || null;

  useEffect(() => {
    if (!featured.length) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % featured.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [featured.length]);

  useEffect(() => {
    async function fetchNews() {
      try {
        setLoading(true);
        const result = await getFinancialNews();
        if (result.success) {
          setNews(result.news);
          setTopCategories(result.topCategories || []);
        } else {
          setError(result.error);
        }
      } catch {
        setError(tf("news_error_generic", "Something went wrong. Please try again."));
      } finally {
        setLoading(false);
      }
    }

    fetchNews();
  }, []);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Newspaper className="h-5 w-5" />
            {tf("financial_news", "Financial News")}
          </CardTitle>
          <CardDescription>{tf("news_loading_updates", "Loading latest updates...")}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse space-y-2">
                <div className="h-4 bg-muted rounded w-3/4" />
                <div className="h-3 bg-muted rounded w-full" />
                <div className="h-3 bg-muted rounded w-1/2" />
              </div>
            ))}
          </div>
          <div className="flex items-center justify-center py-4 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" />
            {tf("news_fetching", "Fetching news...")}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Newspaper className="h-5 w-5" />
            {tf("financial_news", "Financial News")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 text-destructive py-4">
            <AlertCircle className="h-5 w-5" />
            <p className="text-sm">{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden border-slate-800 bg-[#111317] text-slate-100">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Newspaper className="h-5 w-5 text-emerald-400" />
          {tf("investment_newsroom", "Investment Newsroom")}
        </CardTitle>
        <CardDescription className="text-slate-300">
          {topCategories.length > 0
            ? `${tf("curated_by_transactions", "Curated based on your transactions")}: ${topCategories.join(", ")}`
            : tf("curated_stock_headlines", "Curated stock market and investment headlines")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-4 flex items-center gap-6 border-b border-slate-800 pb-3">
          {[
            tf("discover", "Discover"),
            tf("watch", "Watch"),
            tf("play", "Play"),
          ].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              className={`text-sm font-medium transition ${tab === item ? "text-cyan-300" : "text-slate-400 hover:text-slate-200"}`}
            >
              {item}
            </button>
          ))}
        </div>

        {active && (
          <div className="mb-5 overflow-hidden rounded-2xl border border-slate-700 bg-[#1a1d23]">
            <div className="relative h-52 sm:h-64">
              <img
                src={getThemeImage(active.theme)}
                alt={active.theme || "Stock market"}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
              <div className="absolute left-4 top-4 flex items-center gap-2">
                <Badge className="bg-cyan-500 text-white hover:bg-cyan-500">
                  {tab} {tf("feed", "Feed")}
                </Badge>
                <Badge variant="outline" className="border-slate-500 text-white">
                  {active.theme || "Markets"}
                </Badge>
              </div>
              <div className="absolute left-4 right-4 bottom-4">
                <p className="text-xs text-white/90 mb-1">{active.source}</p>
                <a
                  href={active.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-sm leading-tight text-white hover:underline inline-flex items-center gap-1"
                >
                  {active.title}
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </a>
              </div>
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) => (prev - 1 + featured.length) % featured.length)
                }
                className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/40 p-2 text-white hover:bg-black/60"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((prev) => (prev + 1) % featured.length)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/40 p-2 text-white hover:bg-black/60"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4">
              <p className="text-sm text-slate-300">{active.summary}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge variant="outline" className="border-slate-600 text-slate-200">
                  {active.theme || "Markets"}
                </Badge>
                <Badge
                  variant={
                    active.mood === "Bullish"
                      ? "default"
                      : active.mood === "Bearish"
                        ? "destructive"
                        : "secondary"
                  }
                >
                  {active.mood || "Neutral"}
                </Badge>
                <a
                  href={getVideoSearchLink(active)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-slate-600 px-3 py-1 text-xs font-medium text-slate-100 hover:bg-slate-800 transition"
                >
                  <PlayCircle className="h-3.5 w-3.5" />
                  {tf("watch_video_analysis", "Watch video analysis")}
                </a>
              </div>
              <div className="mt-3 flex justify-center gap-1">
                {featured.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                  className={`h-1.5 rounded-full transition ${idx === activeIndex ? "w-8 bg-cyan-300" : "w-3 bg-slate-600"}`}
                    aria-label={`${tf("go_to_headline", "Go to headline")} ${idx + 1}`}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          {news.slice(1, 9).map((item, index) => (
            <div
              key={index}
              className="rounded-xl border border-slate-700 bg-[#171a21] p-4 transition hover:shadow-md hover:-translate-y-[1px]"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <Badge variant="secondary" className="text-xs shrink-0 bg-slate-700 text-slate-100">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  {item.source}
                </Badge>
                <p className="text-xs text-slate-400">{item.date}</p>
              </div>

              <a
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-sm leading-tight text-slate-100 hover:underline flex items-center gap-1"
              >
                {item.title}
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>

              <div className="flex items-center gap-2 mb-1">
                <Badge variant="outline" className="text-xs border-slate-600 text-slate-200">{item.theme || "Markets"}</Badge>
                {item.personalized && (
                  <Badge variant="secondary" className="text-xs bg-cyan-700/60 text-cyan-100">For You</Badge>
                )}
                <Badge
                  variant={item.mood === "Bullish" ? "default" : item.mood === "Bearish" ? "destructive" : "secondary"}
                  className="text-xs"
                >
                  {item.mood || "Neutral"}
                </Badge>
              </div>
              <p className="text-sm text-slate-300 mt-1">
                {item.summary}
              </p>

              <div className="mt-3">
                <a
                  href={getVideoSearchLink(item)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-slate-600 px-3 py-1 text-xs font-medium text-slate-100 hover:bg-slate-800 transition"
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  <PlayCircle className="h-3.5 w-3.5" />
                  {tf("related_market_video", "Related market video")}
                </a>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
