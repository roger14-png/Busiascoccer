import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, LogIn, Trophy } from 'lucide-react';

const RouteChoice = () => (
  <main className="relative min-h-screen overflow-hidden bg-slate-950 px-6 py-10 text-white">
    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.18),transparent_55%)]" />
    <div className="relative mx-auto flex min-h-[calc(100vh-5rem)] max-w-6xl flex-col">
      <header className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-500/10">
          <Trophy className="h-6 w-6 text-emerald-400" aria-hidden="true" />
        </div>
        <span className="font-sport text-lg font-black uppercase tracking-wide">Busia Soccer</span>
      </header>

      <section className="flex flex-1 flex-col items-center justify-center py-16 text-center">
        <p className="mb-5 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-emerald-300">
          Official Busia County Soccer League
        </p>
        <h1 className="max-w-4xl font-sport text-5xl font-black uppercase italic leading-[1.05] tracking-tight md:text-7xl">
          Your league.
          <span className="block text-emerald-400">Your moment.</span>
        </h1>
        <p className="mt-6 max-w-xl text-base leading-7 text-slate-300 md:text-lg">
          Follow the competition, manage your team, and be part of Busia soccer.
        </p>

        <div className="mt-10 flex w-full flex-col items-center gap-5 sm:w-auto sm:flex-row">
          <Link
            to="/signup"
            className="group inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-xl bg-emerald-500 px-8 py-4 font-bold text-slate-950 shadow-lg shadow-emerald-950/40 transition hover:bg-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300 sm:w-auto"
          >
            Get Started
            <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
          <Link
            to="/login"
            className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-8 py-4 font-semibold text-white transition hover:border-white/30 hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:w-auto"
          >
            <LogIn className="h-5 w-5" aria-hidden="true" />
            Sign In
          </Link>
        </div>
        <p className="mt-5 text-sm text-slate-500">Demo account: admin / admin123</p>
      </section>

      <footer className="border-t border-white/10 py-5 text-center text-xs tracking-wide text-slate-500">
        Busia County Soccer League
      </footer>
    </div>
  </main>
);

export default RouteChoice;

