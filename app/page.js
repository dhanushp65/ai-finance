"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useLanguage } from "@/context/language-context";
import { ArrowRight, Sparkles, ShieldCheck, TrendingUp, Zap } from "lucide-react";

const LandingPage = () => {
  const { t } = useLanguage();

  const highlights = [
    {
      icon: <TrendingUp className="h-5 w-5 text-emerald-300" />,
      title: t("analytics_title"),
      desc: t("analytics_desc"),
    },
    {
      icon: <ShieldCheck className="h-5 w-5 text-sky-300" />,
      title: t("budget_title"),
      desc: t("budget_desc"),
    },
    {
      icon: <Zap className="h-5 w-5 text-amber-300" />,
      title: t("insights_title"),
      desc: t("insights_desc"),
    },
  ];

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <style jsx>{`
        @keyframes floatUpDown {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-18px); }
        }

        @keyframes pulseGlow {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 0.95; }
        }

        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(24px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .orb-a {
          animation: floatUpDown 8s ease-in-out infinite, pulseGlow 6s ease-in-out infinite;
        }

        .orb-b {
          animation: floatUpDown 10s ease-in-out infinite reverse, pulseGlow 7s ease-in-out infinite;
        }

        .orb-c {
          animation: floatUpDown 9s ease-in-out infinite, pulseGlow 5s ease-in-out infinite;
        }

        .reveal-1 { animation: fadeSlideUp 0.7s ease-out both; }
        .reveal-2 { animation: fadeSlideUp 0.7s ease-out 0.12s both; }
        .reveal-3 { animation: fadeSlideUp 0.7s ease-out 0.24s both; }
        .reveal-4 { animation: fadeSlideUp 0.7s ease-out 0.36s both; }
      `}</style>

      <section className="relative overflow-hidden pt-32 pb-20 px-4">
        <div className="absolute inset-0 -z-10">
          <div className="orb-a absolute -top-24 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-cyan-500/20 blur-3xl" />
          <div className="orb-b absolute top-56 -left-10 h-72 w-72 rounded-full bg-fuchsia-500/15 blur-3xl" />
          <div className="orb-c absolute top-20 -right-10 h-80 w-80 rounded-full bg-emerald-500/15 blur-3xl" />
        </div>

        <div className="container mx-auto">
          <div className="mx-auto max-w-4xl text-center reveal-1">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/70 px-4 py-2 text-sm text-slate-200 transition hover:scale-105">
              <Sparkles className="h-4 w-4 text-amber-300" />
              {t("hero_title")}
            </div>
            <h1 className="text-4xl md:text-6xl font-black leading-tight">
              {t("hero_title")}
              <span className="block bg-gradient-to-r from-cyan-300 via-emerald-300 to-amber-300 bg-clip-text text-transparent">
                {t("features_title")}
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-300">
              {t("hero_subtitle")}
            </p>
            <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row reveal-2">
              <Link href="/dashboard">
                <Button
                  size="lg"
                  className="h-12 bg-cyan-400 px-8 text-slate-950 transition hover:scale-105 hover:bg-cyan-300"
                >
                  {t("get_started")}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link href="#features">
                <Button
                  size="lg"
                  variant="outline"
                  className="h-12 border-slate-600 bg-slate-900/50 px-8 text-slate-100 transition hover:scale-105 hover:bg-slate-800"
                >
                  {t("nav_features")}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="px-4 pb-20 reveal-2">
        <div className="container mx-auto">
          <div className="mb-10 flex items-center justify-between gap-4">
            <h2 className="text-3xl font-bold">{t("features_title")}</h2>
            <div className="hidden rounded-full border border-slate-700 px-4 py-2 text-sm text-slate-300 md:block">
              {t("insights_title")}
            </div>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {highlights.map((item) => (
              <article
                key={item.title}
                className="group rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-[0_0_0_1px_rgba(255,255,255,0.02)] transition duration-300 hover:-translate-y-2 hover:rotate-[-0.6deg] hover:border-slate-600"
              >
                <div className="mb-4 inline-flex rounded-xl border border-slate-700 bg-slate-800 p-3 transition group-hover:scale-110">
                  {item.icon}
                </div>
                <h3 className="mb-2 text-xl font-semibold">{item.title}</h3>
                <p className="text-slate-300">{item.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 pb-20 reveal-3">
        <div className="container mx-auto">
          <div className="rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 p-8 md:p-12">
            <h2 className="text-3xl font-bold">{t("how_it_works_title")}</h2>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              <div className="rounded-2xl border border-slate-700 bg-slate-900/70 p-6 transition duration-300 hover:-translate-y-1 hover:border-cyan-300/40">
                <p className="mb-2 text-sm uppercase tracking-wider text-cyan-300">
                  01
                </p>
                <h3 className="text-xl font-semibold">{t("step1_title")}</h3>
                <p className="mt-2 text-slate-300">
                  {t("step1_desc")}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-700 bg-slate-900/70 p-6 transition duration-300 hover:-translate-y-1 hover:border-emerald-300/40">
                <p className="mb-2 text-sm uppercase tracking-wider text-emerald-300">
                  02
                </p>
                <h3 className="text-xl font-semibold">{t("step2_title")}</h3>
                <p className="mt-2 text-slate-300">
                  {t("step2_desc")}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-700 bg-slate-900/70 p-6 transition duration-300 hover:-translate-y-1 hover:border-amber-300/40">
                <p className="mb-2 text-sm uppercase tracking-wider text-amber-300">
                  03
                </p>
                <h3 className="text-xl font-semibold">{t("step3_title")}</h3>
                <p className="mt-2 text-slate-300">
                  {t("step3_desc")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="testimonials" className="px-4 pb-24 reveal-4">
        <div className="container mx-auto">
          <h2 className="mb-8 text-3xl font-bold">{t("testimonials_title")}</h2>
          <div className="grid gap-6 md:grid-cols-2">
            <blockquote className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 text-slate-200 transition duration-300 hover:-translate-y-1 hover:border-slate-600">
              <p className="text-lg">
                {t("analytics_desc")}
              </p>
              <footer className="mt-4 text-sm text-slate-400">{t("step1_title")}</footer>
            </blockquote>
            <blockquote className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 text-slate-200 transition duration-300 hover:-translate-y-1 hover:border-slate-600">
              <p className="text-lg">
                {t("insights_desc")}
              </p>
              <footer className="mt-4 text-sm text-slate-400">{t("step3_title")}</footer>
            </blockquote>
          </div>

          <div className="mt-12 rounded-3xl border border-cyan-400/30 bg-cyan-400/10 p-8 text-center transition duration-300 hover:scale-[1.01]">
            <h3 className="text-2xl font-bold">{t("cta_title")}</h3>
            <p className="mx-auto mt-3 max-w-2xl text-slate-200">{t("cta_subtitle")}</p>
            <Link href="/dashboard" className="mt-6 inline-block">
              <Button
                size="lg"
                className="h-12 bg-white px-8 font-semibold text-slate-950 hover:bg-slate-100"
              >
                {t("start_free")}
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
};

export default LandingPage;
