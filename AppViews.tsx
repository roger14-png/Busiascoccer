
import React, { useState, useEffect, useMemo } from 'react';
import { Layout } from './components/Layout';
import InstallBanner from './components/InstallBanner';
import { ViewState, Team, Match, Standing, Category } from './types';
import { calculateStandings, generateUniqueId } from './services/leagueService';
import {
  createGroupStage,
  getAutomaticKnockoutFixtures,
  getGroupStandings,
  stageLabel,
  TournamentGroups
} from './services/tournamentService';
import { analyzeLeague, predictMatch } from './services/geminiService';
import { 
  Users, Calendar, Trophy, Plus, Trash2, ArrowRight, Save, 
  CheckCircle, AlertCircle, Sparkles, TrendingUp, ClipboardList, Activity,
  Pencil, X, Check, Search, User, Layers, Lock, Settings, Shield, UserPlus, Shirt, MonitorPlay
} from 'lucide-react';



type UserAccount = {
  id?: string;
  user: string;
  pass?: string;
};

// JerseyIcon component (same as original)
const JerseyIcon = ({ color, shortName, size = "md" }: { color: string, shortName: string, size?: "sm" | "md" | "lg" | "xl" }) => {
  const sizeClasses = {
    sm: "w-8 h-8 text-[8px]",
    md: "w-12 h-12 text-[10px]",
    lg: "w-16 h-16 text-xs",
    xl: "w-24 h-24 text-sm"
  };

  return (
    <div className={`${sizeClasses[size as keyof typeof sizeClasses]} relative flex items-center justify-center drop-shadow-lg transform transition-transform hover:scale-105 group`}>
       <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-md" style={{ fill: color }}>
          <path d="M25 25 L15 35 L20 45 L30 40 L30 85 L70 85 L70 40 L80 45 L85 35 L75 25 Q50 35 25 25 Z" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
          <path d="M40 25 Q50 35 60 25" fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth="3" />
       </svg>
       <span className="absolute top-[45%] font-black font-sport text-white tracking-wider mix-blend-overlay opacity-90">{shortName}</span>
       <div className="absolute inset-0 bg-mesh opacity-30 pointer-events-none mask-jersey"></div>
    </div>
  );
};

const TeamsView = ({
  teams, setTeams, matches, category, isAdmin
}: {
  teams: Team[];
  setTeams: React.Dispatch<React.SetStateAction<Team[]>>;
  matches: Match[];
  category: 'ALL' | Category;
  isAdmin: boolean;
}) => {
  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const selectedCategory: Category = category === 'ALL' ? 'BOYS' : category;
  const visibleTeams = teams.filter(team => category === 'ALL' || !team.category || team.category === category);

  const addTeam = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!isAdmin || !trimmedName) return;
    setTeams(current => [...current, {
      id: generateUniqueId(),
      name: trimmedName,
      shortName: shortName.trim().slice(0, 3).toUpperCase() || trimmedName.slice(0, 3).toUpperCase(),
      primaryColor: '#10b981',
      addedAt: Date.now(),
      category: selectedCategory
    }]);
    setName('');
    setShortName('');
  };

  const removeTeam = (team: Team) => {
    if (matches.some(match => match.homeTeamId === team.id || match.awayTeamId === team.id)) {
      window.alert('This team already has fixtures and cannot be removed.');
      return;
    }
    if (window.confirm(`Remove ${team.name}?`)) {
      setTeams(current => current.filter(item => item.id !== team.id));
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <h1 className="font-sport text-3xl font-black uppercase italic text-white">Club Management</h1>
        <p className="mt-1 text-sm text-slate-400">Register 32 clubs in each league to create eight groups of four.</p>
      </header>
      {isAdmin ? (
        <form onSubmit={addTeam} className="grid gap-3 rounded-2xl border border-white/10 bg-slate-900 p-5 sm:grid-cols-[1fr_9rem_auto]">
          <label className="sr-only" htmlFor="team-name">Team name</label>
          <input id="team-name" value={name} onChange={event => setName(event.target.value)} required maxLength={60}
            placeholder="Club name" className="rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none focus:border-emerald-400" />
          <label className="sr-only" htmlFor="team-short-name">Short name</label>
          <input id="team-short-name" value={shortName} onChange={event => setShortName(event.target.value)} maxLength={3}
            placeholder="Tag" className="rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-white uppercase outline-none focus:border-emerald-400" />
          <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 font-bold text-slate-950 hover:bg-emerald-400">
            <Plus size={18} /> Register {selectedCategory}
          </button>
        </form>
      ) : <p className="rounded-xl border border-yellow-400/20 bg-yellow-500/10 p-4 text-sm text-yellow-100">Only an administrator can manage clubs.</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {visibleTeams.map(team => (
          <div key={team.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-900/80 p-4">
            <div className="flex min-w-0 items-center gap-3">
              <JerseyIcon color={team.primaryColor} shortName={team.shortName} size="sm" />
              <div className="min-w-0">
                <p className="truncate font-bold text-white">{team.name}</p>
                <p className="text-xs uppercase tracking-wider text-slate-500">{team.category || selectedCategory} · {team.shortName}</p>
              </div>
            </div>
            {isAdmin && <button type="button" onClick={() => removeTeam(team)} aria-label={`Remove ${team.name}`}
              className="rounded-lg p-2 text-slate-500 hover:bg-red-500/10 hover:text-red-400"><Trash2 size={17} /></button>}
          </div>
        ))}
        {visibleTeams.length === 0 && <p className="rounded-xl border border-white/10 p-8 text-center text-slate-500 sm:col-span-2">No clubs registered yet.</p>}
      </div>
    </div>
  );
};

const TournamentFixtures = ({
  teams, matches, setMatches, groups, setGroups, category, isAdmin
}: {
  teams: Team[];
  matches: Match[];
  setMatches: React.Dispatch<React.SetStateAction<Match[]>>;
  groups: Record<Category, TournamentGroups>;
  setGroups: React.Dispatch<React.SetStateAction<Record<Category, TournamentGroups>>>;
  category: 'ALL' | Category;
  isAdmin: boolean;
}) => {
  const categories: Category[] = category === 'ALL' ? ['BOYS', 'GIRLS'] : [category];
  const [error, setError] = useState('');

  const generateGroups = (league: Category) => {
    const leagueTeams = teams.filter(team => !team.category || team.category === league);
    if (Object.keys(groups[league] || {}).length > 0) return;
    try {
      const tournament = createGroupStage(leagueTeams, league);
      setGroups(current => ({ ...current, [league]: tournament.groups }));
      setMatches(current => [
        ...current,
        ...tournament.matches.filter(match => !current.some(existing => existing.id === match.id))
      ]);
      setError('');
    } catch (generationError) {
      setError(generationError instanceof Error ? generationError.message : 'Unable to generate group fixtures.');
    }
  };

  const teamById = new Map(teams.map(team => [team.id, team]));
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <h1 className="font-sport text-3xl font-black uppercase italic text-white">Tournament Fixtures</h1>
        <p className="mt-1 text-sm text-slate-400">Automatic round-robin scheduling, followed by a seeded knockout bracket.</p>
      </header>
      {error && <p role="alert" className="rounded-xl border border-red-400/20 bg-red-500/10 p-4 text-sm text-red-200">{error}</p>}
      {categories.map(league => {
        const leagueMatches = matches.filter(match => match.category === league);
        const groupMatches = leagueMatches.filter(match => match.stage === 'GROUP');
        const orderedMatches = [...leagueMatches].filter(match => match.stage).sort(
          (a, b) => (a.stage === b.stage ? a.round - b.round || (a.matchNumber || 0) - (b.matchNumber || 0) : (a.stage || '').localeCompare(b.stage || ''))
        );
        const registeredCount = teams.filter(team => !team.category || team.category === league).length;
        return (
          <section key={league} className="space-y-4 rounded-2xl border border-white/10 bg-slate-900/70 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-sport text-xl font-black uppercase italic text-emerald-300">{league} Tournament</h2>
                <p className="text-sm text-slate-400">{registeredCount}/32 teams · {groupMatches.length ? `${groupMatches.length} group fixtures generated` : 'No group fixtures yet'}</p>
              </div>
              {isAdmin && Object.keys(groups[league] || {}).length === 0 && (
                <button type="button" onClick={() => generateGroups(league)}
                  className="rounded-xl bg-emerald-500 px-4 py-3 text-sm font-black text-slate-950 hover:bg-emerald-400">
                  Generate groups & schedule
                </button>
              )}
            </div>
            {Object.keys(groups[league] || {}).length === 0 && registeredCount !== 32 && (
              <p className="text-sm text-slate-500">Register exactly 32 teams before scheduling the eight groups.</p>
            )}
            {orderedMatches.length > 0 && (
              <div className="space-y-4">
                {Array.from(new Set(orderedMatches.map(match => match.stage))).map(stage => {
                  const stageMatches = orderedMatches.filter(match => match.stage === stage);
                  return (
                    <div key={stage}>
                      <h3 className="mb-2 text-xs font-black uppercase tracking-widest text-slate-400">{stageLabel(stage)}</h3>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {stageMatches.map(match => (
                          <div key={match.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-950/70 px-4 py-3 text-sm">
                            <span className="text-xs font-bold uppercase text-slate-500">
                              {match.stage === 'GROUP' ? `Group ${match.group} · Matchday ${match.round}` : `Match ${match.matchNumber}`}
                            </span>
                            <span className="min-w-0 truncate text-right font-semibold text-white">
                              {teamById.get(match.homeTeamId)?.name || 'TBD'} <span className="text-slate-500">vs</span> {teamById.get(match.awayTeamId)?.name || 'TBD'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
};

const ResultsView = ({
  teams, matches, setMatches, category, isAdmin
}: {
  teams: Team[];
  matches: Match[];
  setMatches: React.Dispatch<React.SetStateAction<Match[]>>;
  category: 'ALL' | Category;
  isAdmin: boolean;
}) => {
  const [scores, setScores] = useState<Record<string, { home: string; away: string }>>({});
  const teamById = new Map(teams.map(team => [team.id, team]));
  const pending = matches.filter(match =>
    !match.played && (category === 'ALL' || match.category === category)
  );

  const saveScore = (match: Match) => {
    const score = scores[match.id];
    if (!score || score.home === '' || score.away === '') return;
    const homeScore = Number(score.home);
    const awayScore = Number(score.away);
    if (!Number.isInteger(homeScore) || homeScore < 0 || !Number.isInteger(awayScore) || awayScore < 0) return;
    if (match.stage && match.stage !== 'GROUP' && homeScore === awayScore) {
      window.alert('Knockout matches must have a winner. Enter the final score after any extra time or penalties.');
      return;
    }
    setMatches(current => current.map(item => item.id === match.id
      ? { ...item, homeScore, awayScore, played: true }
      : item
    ));
    setScores(current => {
      const next = { ...current };
      delete next[match.id];
      return next;
    });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <h1 className="font-sport text-3xl font-black uppercase italic text-white">Enter Match Results</h1>
        <p className="mt-1 text-sm text-slate-400">Group tables and the knockout bracket update from saved scores.</p>
      </header>
      {!isAdmin && <p className="rounded-xl border border-yellow-400/20 bg-yellow-500/10 p-4 text-sm text-yellow-100">Only an administrator can enter match scores.</p>}
      {pending.map(match => {
        const score = scores[match.id] || { home: '', away: '' };
        return (
          <div key={match.id} className="grid items-center gap-4 rounded-2xl border border-white/10 bg-slate-900 p-4 md:grid-cols-[1fr_auto_1fr_auto]">
            <div className="text-right font-bold text-white">{teamById.get(match.homeTeamId)?.name || 'Unknown team'}</div>
            <div className="text-center text-xs font-black uppercase text-slate-500">
              {match.stage === 'GROUP' ? `Group ${match.group} · MD ${match.round}` : `${stageLabel(match.stage)} · ${match.matchNumber}`}
            </div>
            <div className="flex items-center justify-center gap-2">
              <input aria-label={`${teamById.get(match.homeTeamId)?.name || 'Home'} score`} type="number" min="0" step="1" value={score.home}
                disabled={!isAdmin} onChange={event => setScores(current => ({ ...current, [match.id]: { ...score, home: event.target.value } }))}
                className="w-16 rounded-lg border border-white/10 bg-slate-950 p-2 text-center font-bold text-white disabled:opacity-50" />
              <span className="text-slate-500">-</span>
              <input aria-label={`${teamById.get(match.awayTeamId)?.name || 'Away'} score`} type="number" min="0" step="1" value={score.away}
                disabled={!isAdmin} onChange={event => setScores(current => ({ ...current, [match.id]: { ...score, away: event.target.value } }))}
                className="w-16 rounded-lg border border-white/10 bg-slate-950 p-2 text-center font-bold text-white disabled:opacity-50" />
            </div>
            <button type="button" disabled={!isAdmin || score.home === '' || score.away === ''} onClick={() => saveScore(match)}
              className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40">Save</button>
          </div>
        );
      })}
      {pending.length === 0 && <p className="rounded-xl border border-white/10 p-10 text-center text-slate-400">No pending matches for this league.</p>}
    </div>
  );
};

const StandingsView = ({
  teams, matches, groups, category
}: {
  teams: Team[];
  matches: Match[];
  groups: Record<Category, TournamentGroups>;
  category: 'ALL' | Category;
}) => {
  const categories: Category[] = category === 'ALL' ? ['BOYS', 'GIRLS'] : [category];
  const teamById = new Map(teams.map(team => [team.id, team]));
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <h1 className="font-sport text-3xl font-black uppercase italic text-white">Group Standings</h1>
        <p className="mt-1 text-sm text-slate-400">Ranked by points, goal difference, then goals scored. Top two qualify.</p>
      </header>
      {categories.map(league => {
        const standings = getGroupStandings(groups[league] || {}, teams, matches, league);
        const hasGroups = Object.keys(groups[league] || {}).length > 0;
        const groupMatches = matches.filter(match => match.category === league && match.stage === 'GROUP');
        const groupStageComplete = groupMatches.length === 48 && groupMatches.every(
          match => match.played && match.homeScore !== null && match.awayScore !== null
        );
        return (
          <section key={league} className="space-y-4">
            <h2 className="font-sport text-xl font-black uppercase italic text-emerald-300">{league} League</h2>
            {!hasGroups && <p className="rounded-xl border border-white/10 p-6 text-slate-500">Generate the group-stage schedule to see standings.</p>}
            {hasGroups && Object.entries(standings).map(([group, rows]) => (
              <div key={group} className="overflow-hidden rounded-xl border border-white/10 bg-slate-900">
                <h3 className="border-b border-white/5 bg-slate-950/60 px-4 py-3 font-bold text-white">Group {group}</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-[10px] uppercase tracking-wider text-slate-500">
                      <tr><th className="px-4 py-3">Pos</th><th className="px-4 py-3">Team</th><th className="px-3 py-3">P</th><th className="px-3 py-3">GD</th><th className="px-3 py-3">Pts</th><th className="px-4 py-3">Status</th></tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {rows.map((row, index) => (
                        <tr key={row.teamId}>
                          <td className="px-4 py-3 text-slate-500">{index + 1}</td>
                          <td className="px-4 py-3 font-semibold text-white">{teamById.get(row.teamId)?.name || row.teamName}</td>
                          <td className="px-3 py-3 text-slate-400">{row.played}</td>
                          <td className="px-3 py-3 text-slate-400">{row.gd > 0 ? `+${row.gd}` : row.gd}</td>
                          <td className="px-3 py-3 font-black text-white">{row.points}</td>
                          <td className="px-4 py-3 text-xs font-bold uppercase">
                            {index < 2
                              ? <span className="text-emerald-400">{groupStageComplete ? 'Qualified' : 'Top-two place'}</span>
                              : <span className="text-slate-600">—</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
};

// DashboardView
const DashboardView = ({
  teams,
  matches,
  category,
  setView
}: {
  teams: Team[];
  matches: Match[];
  category: 'ALL' | Category;
  setView: (v: ViewState) => void;
}) => {
  const categoryMatches = useMemo(
    () => category === 'ALL' ? matches : matches.filter(match => match.category === category),
    [category, matches]
  );
  const standings = useMemo(
    () => calculateStandings(teams, categoryMatches),
    [teams, categoryMatches]
  );
  const completedMatches = categoryMatches.filter(
    match => match.played && match.homeScore !== null && match.awayScore !== null
  );
  const upcomingMatches = categoryMatches
    .filter(match => !match.played)
    .sort((a, b) => a.round - b.round || a.leg - b.leg)
    .slice(0, 3);
  const recentMatches = [...completedMatches]
    .sort((a, b) => b.round - a.round || b.leg - a.leg)
    .slice(0, 3);
  const leader = standings.find(team => team.played > 0);
  const progress = categoryMatches.length
    ? Math.round((completedMatches.length / categoryMatches.length) * 100)
    : 0;
  const teamById = new Map(teams.map(team => [team.id, team]));
  const categoryLabel = category === 'ALL' ? 'All Leagues' : `${category} League`;
  const accent = category === 'GIRLS' ? 'rose' : 'emerald';

  const TeamBadge = ({ teamId }: { teamId: string }) => {
    const team = teamById.get(teamId);
    const initials = team?.shortName || team?.name.slice(0, 3) || 'TBD';

    return (
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border bg-slate-950 text-xs font-black uppercase tracking-wide"
        style={{
          color: team?.primaryColor || '#34d399',
          borderColor: `${team?.primaryColor || '#34d399'}55`
        }}
        aria-label={team?.name || 'Team to be determined'}
        title={team?.name || 'Team to be determined'}
      >
        {initials}
      </span>
    );
  };

  const Matchup = ({ match, result = false }: { match: Match; result?: boolean }) => {
    const home = teamById.get(match.homeTeamId);
    const away = teamById.get(match.awayTeamId);

    return (
      <div className="flex items-center gap-3">
        <TeamBadge teamId={match.homeTeamId} />
        <span className="min-w-0 flex-1 truncate text-right text-sm font-bold text-white">
          {home?.name || 'Home team'}
        </span>
        <span className={`shrink-0 rounded-lg px-3 py-1.5 font-sport text-sm font-black ${result ? 'bg-slate-950 text-white' : 'bg-white/5 text-slate-500'}`}>
          {result ? `${match.homeScore} - ${match.awayScore}` : 'VS'}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-bold text-white">
          {away?.name || 'Away team'}
        </span>
        <TeamBadge teamId={match.awayTeamId} />
      </div>
    );
  };

  const StatCard = ({
    label,
    value,
    note,
    icon: Icon,
    onClick
  }: {
    label: string;
    value: string | number;
    note: string;
    icon: React.ElementType;
    onClick?: () => void;
  }) => {
    const content = (
      <>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-500">{label}</p>
            <p className="mt-2 truncate font-sport text-3xl font-black italic text-white">{value}</p>
          </div>
          <span className={`rounded-xl border border-${accent}-400/20 bg-${accent}-400/10 p-2.5 text-${accent}-300`}>
            <Icon size={19} aria-hidden="true" />
          </span>
        </div>
        <p className="mt-3 text-xs font-medium text-slate-500">{note}</p>
      </>
    );
    const className = "rounded-2xl border border-white/10 bg-slate-900/80 p-5 text-left shadow-lg transition hover:border-white/20";

    return onClick ? (
      <button type="button" onClick={onClick} className={`${className} w-full`}>
        {content}
      </button>
    ) : (
      <div className={className}>{content}</div>
    );
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 pt-12 md:pt-8">
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-slate-900 px-6 py-7 shadow-2xl md:px-9 md:py-8">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(16,185,129,0.2),transparent_55%)]" />
        <div className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full border border-white/5" />
        <div className="pointer-events-none absolute -right-2 -top-12 h-48 w-48 rounded-full border border-white/5" />
        <div className="relative flex flex-col gap-7 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className={`rounded-full border border-${accent}-400/20 bg-${accent}-400/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-${accent}-300`}>
                {categoryLabel}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">League operations</span>
            </div>
            <h1 className="font-sport text-3xl font-black uppercase italic tracking-tight text-white md:text-5xl">
              Matchday <span className={`text-${accent}-400`}>Command Center</span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-400">
              Your season at a glance: fixtures, form, and the race for the top of the table.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setView(ViewState.FIXTURES)}
            className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-${accent}-500 px-5 py-3 text-sm font-black uppercase tracking-wide text-slate-950 transition hover:bg-${accent}-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-${accent}-300`}
          >
            View fixtures <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </section>

      <section aria-label="League statistics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Registered clubs"
          value={teams.length}
          note="Across the league"
          icon={Users}
          onClick={() => setView(ViewState.TEAMS)}
        />
        <StatCard
          label="Season complete"
          value={`${progress}%`}
          note={`${completedMatches.length} of ${categoryMatches.length} fixtures played`}
          icon={Activity}
        />
        <StatCard
          label="Table leaders"
          value={leader?.teamName || '—'}
          note={leader ? `${leader.points} points · ${leader.played} played` : 'No results recorded yet'}
          icon={Trophy}
        />
        <StatCard
          label="Upcoming fixtures"
          value={categoryMatches.filter(match => !match.played).length}
          note={upcomingMatches[0] ? `Next up · Matchday ${upcomingMatches[0].round}` : 'No fixtures scheduled'}
          icon={Calendar}
          onClick={() => setView(ViewState.FIXTURES)}
        />
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/80 xl:col-span-3">
          <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-emerald-400">The schedule</p>
              <h2 className="mt-1 font-sport text-xl font-black uppercase italic text-white">Next fixtures</h2>
            </div>
            <button type="button" onClick={() => setView(ViewState.FIXTURES)} className="text-xs font-bold text-slate-400 transition hover:text-white">
              Full schedule <ArrowRight className="ml-1 inline" size={14} aria-hidden="true" />
            </button>
          </div>
          <div className="divide-y divide-white/5">
            {upcomingMatches.length ? upcomingMatches.map(match => (
              <div key={match.id} className="px-5 py-4">
                <div className="mb-3 flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-slate-500">
                  <span>Matchday {match.round} · Leg {match.leg}</span>
                  <span className="rounded-full bg-emerald-400/10 px-2.5 py-1 text-emerald-300">Upcoming</span>
                </div>
                <Matchup match={match} />
              </div>
            )) : (
              <div className="px-5 py-10 text-center">
                <Calendar className="mx-auto mb-3 text-slate-600" size={24} aria-hidden="true" />
                <p className="text-sm font-bold text-slate-300">No upcoming fixtures</p>
                <p className="mt-1 text-xs text-slate-500">The schedule will appear here when fixtures are added.</p>
              </div>
            )}
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/80 xl:col-span-2">
          <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-amber-400">Full time</p>
              <h2 className="mt-1 font-sport text-xl font-black uppercase italic text-white">Latest results</h2>
            </div>
            <button type="button" onClick={() => setView(ViewState.RESULTS)} className="text-xs font-bold text-slate-400 transition hover:text-white">
              All results <ArrowRight className="ml-1 inline" size={14} aria-hidden="true" />
            </button>
          </div>
          <div className="divide-y divide-white/5">
            {recentMatches.length ? recentMatches.map(match => (
              <div key={match.id} className="px-5 py-4">
                <div className="mb-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                  Matchday {match.round} · Leg {match.leg}
                </div>
                <Matchup match={match} result />
              </div>
            )) : (
              <div className="px-5 py-10 text-center">
                <ClipboardList className="mx-auto mb-3 text-slate-600" size={24} aria-hidden="true" />
                <p className="text-sm font-bold text-slate-300">No results yet</p>
                <p className="mt-1 text-xs text-slate-500">Final scores will show here after matchday.</p>
              </div>
            )}
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/80">
        <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-amber-400">The race</p>
            <h2 className="mt-1 font-sport text-xl font-black uppercase italic text-white">League table</h2>
          </div>
          <button type="button" onClick={() => setView(ViewState.STANDINGS)} className="text-xs font-bold text-slate-400 transition hover:text-white">
            Full table <ArrowRight className="ml-1 inline" size={14} aria-hidden="true" />
          </button>
        </div>
        {standings.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left">
              <thead className="bg-black/20 text-[10px] uppercase tracking-widest text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-bold">Pos</th>
                  <th className="px-5 py-3 font-bold">Club</th>
                  <th className="px-5 py-3 text-center font-bold">Played</th>
                  <th className="px-5 py-3 text-center font-bold">GD</th>
                  <th className="px-5 py-3 text-right font-bold">Pts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {standings.slice(0, 5).map((standing, index) => (
                  <tr key={standing.teamId} className="text-sm">
                    <td className="px-5 py-3.5">
                      <span className={`flex h-7 w-7 items-center justify-center rounded-lg font-sport text-xs font-black ${index === 0 ? 'bg-amber-400 text-slate-950' : 'bg-white/5 text-slate-400'}`}>
                        {index + 1}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <TeamBadge teamId={standing.teamId} />
                        <span className="font-bold text-white">{standing.teamName}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-center text-slate-400">{standing.played}</td>
                    <td className={`px-5 py-3.5 text-center font-bold ${standing.gd > 0 ? 'text-emerald-400' : standing.gd < 0 ? 'text-rose-400' : 'text-slate-400'}`}>
                      {standing.gd > 0 ? `+${standing.gd}` : standing.gd}
                    </td>
                    <td className="px-5 py-3.5 text-right font-sport text-lg font-black text-white">{standing.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-5 py-10 text-center">
            <Trophy className="mx-auto mb-3 text-slate-600" size={24} aria-hidden="true" />
            <p className="text-sm font-bold text-slate-300">No clubs in the table yet</p>
            <button type="button" onClick={() => setView(ViewState.TEAMS)} className="mt-3 text-xs font-bold uppercase tracking-widest text-emerald-400 hover:text-emerald-300">
              Add clubs <ArrowRight className="ml-1 inline" size={14} aria-hidden="true" />
            </button>
          </div>
        )}
      </section>
    </div>
  );
};

// SettingsView
const SettingsView = (props: {
  currentUser: string;
  users: UserAccount[];
  updateCredentials: (u: string, p: string) => Promise<{ success: boolean; message?: string }>;
  addUser: (u: string, p: string) => Promise<boolean>;
  deleteUser: (u: string) => void;
}) => {
  const { currentUser } = props;
  return <div className="p-8 text-center text-slate-400">Settings stub</div>;
};

interface AppViewsProps {
  currentUser: string;
  users: UserAccount[];
  updateCredentials: (u: string, p: string) => Promise<{ success: boolean; message?: string }>;
  addUser: (u: string, p: string) => Promise<boolean>;
  deleteUser: (u: string) => void;
  onLogout: () => void;
}

export const AppViews: React.FC<AppViewsProps> = ({ currentUser, users, updateCredentials, addUser, deleteUser, onLogout }) => {
  const [currentView, setCurrentView] = useState<ViewState>(ViewState.DASHBOARD);
  const [activeCategory, setActiveCategory] = useState<'ALL' | Category>('ALL');
  const isAdmin = currentUser.toLowerCase() === 'admin';

  const [teams, setTeams] = useState<Team[]>(() => {
    const saved = localStorage.getItem('fm_teams');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [matches, setMatches] = useState<Match[]>(() => {
    const saved = localStorage.getItem('fm_matches');
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    return parsed.map((m: any) => ({
      ...m,
      category: m.category || 'BOYS'
    }));
  });

  const [tournamentGroups, setTournamentGroups] = useState<Record<Category, TournamentGroups>>(() => {
    const saved = localStorage.getItem('fm_tournament_groups');
    return saved ? JSON.parse(saved) : { BOYS: {}, GIRLS: {} };
  });

  useEffect(() => {
    localStorage.setItem('fm_teams', JSON.stringify(teams));
  }, [teams]);

  useEffect(() => {
    localStorage.setItem('fm_matches', JSON.stringify(matches));
  }, [matches]);

  useEffect(() => {
    localStorage.setItem('fm_tournament_groups', JSON.stringify(tournamentGroups));
  }, [tournamentGroups]);

  useEffect(() => {
    (['BOYS', 'GIRLS'] as const).forEach(category => {
      const generated = getAutomaticKnockoutFixtures(
        tournamentGroups[category] || {},
        teams,
        matches,
        category
      );
      if (generated.length === 0) return;

      const nextStage = generated[0].stage;
      setMatches(current => current.some(
        match => match.category === category && match.stage === nextStage
      ) ? current : [...current, ...generated]);
    });
  }, [matches, teams, tournamentGroups]);

  const renderView = () => {
    switch (currentView) {
      case ViewState.TEAMS:
        return <TeamsView teams={teams} setTeams={setTeams} matches={matches} category={activeCategory} isAdmin={isAdmin} />;
      case ViewState.FIXTURES:
        return <TournamentFixtures
          teams={teams}
          matches={matches}
          setMatches={setMatches}
          groups={tournamentGroups}
          setGroups={setTournamentGroups}
          category={activeCategory}
          isAdmin={isAdmin}
        />;
      case ViewState.RESULTS:
        return <ResultsView teams={teams} matches={matches} setMatches={setMatches} category={activeCategory} isAdmin={isAdmin} />;
      case ViewState.STANDINGS:
        return <StandingsView teams={teams} matches={matches} groups={tournamentGroups} category={activeCategory} />;
      case ViewState.SETTINGS:
        return <SettingsView 
            currentUser={currentUser}
            users={users}
            updateCredentials={updateCredentials} 
            addUser={addUser}
            deleteUser={deleteUser}
        />;
      case ViewState.DASHBOARD:
      case ViewState.AI_ASSISTANT:
      default:
        return <DashboardView teams={teams} matches={matches} category={activeCategory} setView={setCurrentView} />;
    }
  };

  return (
    <>
      <Layout currentView={currentView} setView={setCurrentView} onLogout={onLogout}>
        <InstallBanner />
        {currentView !== ViewState.SETTINGS && (
          <div className="absolute top-4 right-4 md:right-8 z-50">
            <div className="bg-black/60 backdrop-blur-md p-1.5 rounded-full shadow-[0_0_20px_rgba(0,0,0,0.5)] border border-white/10 flex items-center">
              <button 
                onClick={() => setActiveCategory('BOYS')}
                className={`px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${
                  activeCategory === 'BOYS' 
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/50 scale-105' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Boys
              </button>
              <button 
                onClick={() => setActiveCategory('GIRLS')}
                className={`px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${
                  activeCategory === 'GIRLS' 
                    ? 'bg-rose-600 text-white shadow-lg shadow-rose-900/50 scale-105' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Girls
              </button>
              <div className="w-px h-4 bg-white/10 mx-2"></div>
              <button 
                onClick={() => setActiveCategory('ALL')}
                className={`px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${
                  activeCategory === 'ALL' 
                    ? 'bg-slate-700 text-white shadow-lg ring-1 ring-white/20' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                All
              </button>
            </div>
          </div>
        )}
        {renderView()}
      </Layout>
    </>
  );
};


