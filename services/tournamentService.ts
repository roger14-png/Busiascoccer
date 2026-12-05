import { Category, Match, Standing, Team, TournamentStage } from '../types';
import { calculateStandings, generateUniqueId } from './leagueService';

export type TournamentGroups = Record<string, string[]>;

const GROUP_NAMES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const KNOCKOUT_STAGES: TournamentStage[] = [
  'ROUND_OF_16',
  'QUARTER_FINAL',
  'SEMI_FINAL',
  'FINAL'
];

export const createGroupStage = (
  teams: Team[],
  category: Category
): { groups: TournamentGroups; matches: Match[] } => {
  if (teams.length !== 32) {
    throw new Error('Register exactly 32 teams in this league before generating groups.');
  }

  const orderedTeams = [...teams].sort(
    (a, b) => a.addedAt - b.addedAt || a.name.localeCompare(b.name) || a.id.localeCompare(b.id)
  );
  const groups: TournamentGroups = Object.fromEntries(GROUP_NAMES.map(group => [group, []]));
  orderedTeams.forEach((team, index) => {
    groups[GROUP_NAMES[index % GROUP_NAMES.length]].push(team.id);
  });
  const matches = GROUP_NAMES.flatMap(group => {
    const groupTeams = groups[group];
    const fixtures: Match[] = [];
    let rotation = [...groupTeams];

    for (let round = 1; round <= 3; round += 1) {
      for (let index = 0; index < 2; index += 1) {
        fixtures.push({
          id: generateUniqueId(),
          round,
          homeTeamId: rotation[index],
          awayTeamId: rotation[rotation.length - 1 - index],
          homeScore: null,
          awayScore: null,
          played: false,
          leg: 1,
          category,
          stage: 'GROUP',
          group,
          matchNumber: fixtures.length + 1
        });
      }

      const fixed = rotation[0];
      const rotating = rotation.slice(1);
      const last = rotating.pop();
      if (last) rotating.unshift(last);
      rotation = [fixed, ...rotating];
    }

    return fixtures;
  });

  return { groups, matches };
};

export const getGroupStandings = (
  groups: TournamentGroups,
  teams: Team[],
  matches: Match[],
  category: Category
): Record<string, Standing[]> => {
  const teamsById = new Map(teams.map(team => [team.id, team]));
  return Object.fromEntries(
    GROUP_NAMES.map(group => {
      const groupTeams = (groups[group] || [])
        .map(teamId => teamsById.get(teamId))
        .filter((team): team is Team => Boolean(team));
      const groupMatches = matches.filter(
        match => match.category === category && match.stage === 'GROUP' && match.group === group
      );
      return [group, calculateStandings(groupTeams, groupMatches)];
    })
  );
};

const createKnockoutMatch = (
  homeTeamId: string,
  awayTeamId: string,
  category: Category,
  stage: TournamentStage,
  matchNumber: number
): Match => ({
  id: generateUniqueId(),
  round: 1,
  homeTeamId,
  awayTeamId,
  homeScore: null,
  awayScore: null,
  played: false,
  leg: 1,
  category,
  stage,
  matchNumber
});

export const getAutomaticKnockoutFixtures = (
  groups: TournamentGroups,
  teams: Team[],
  matches: Match[],
  category: Category
): Match[] => {
  const groupMatches = matches.filter(
    match => match.category === category && match.stage === 'GROUP'
  );
  if (
    groupMatches.length !== 48 ||
    groupMatches.some(match => !match.played || match.homeScore === null || match.awayScore === null)
  ) return [];

  const standings = getGroupStandings(groups, teams, groupMatches, category);
  const roundOf16Pairs = [
    ['A', 0, 'B', 1], ['B', 0, 'A', 1],
    ['C', 0, 'D', 1], ['D', 0, 'C', 1],
    ['E', 0, 'F', 1], ['F', 0, 'E', 1],
    ['G', 0, 'H', 1], ['H', 0, 'G', 1]
  ] as const;
  const roundOf16 = matches.filter(
    match => match.category === category && match.stage === 'ROUND_OF_16'
  );

  if (roundOf16.length === 0) {
    if (GROUP_NAMES.some(group => standings[group].length !== 4)) return [];
    return roundOf16Pairs.map(([group1, position1, group2, position2], index) =>
      createKnockoutMatch(
        standings[group1][position1].teamId,
        standings[group2][position2].teamId,
        category,
        'ROUND_OF_16',
        index + 1
      )
    );
  }

  for (let stageIndex = 0; stageIndex < KNOCKOUT_STAGES.length - 1; stageIndex += 1) {
    const stage = KNOCKOUT_STAGES[stageIndex];
    const nextStage = KNOCKOUT_STAGES[stageIndex + 1];
    const stageMatches = matches
      .filter(match => match.category === category && match.stage === stage)
      .sort((a, b) => (a.matchNumber || 0) - (b.matchNumber || 0));
    if (stageMatches.length === 0 || stageMatches.some(match => !match.played)) continue;
    if (matches.some(match => match.category === category && match.stage === nextStage)) continue;

    const winners = stageMatches.map(match => {
      if (match.homeScore === null || match.awayScore === null || match.homeScore === match.awayScore) {
        return null;
      }
      return match.homeScore > match.awayScore ? match.homeTeamId : match.awayTeamId;
    });
    if (winners.some(winner => winner === null)) return [];

    const qualifiedWinners = winners as string[];
    return Array.from({ length: qualifiedWinners.length / 2 }, (_, index) =>
      createKnockoutMatch(
        qualifiedWinners[index * 2],
        qualifiedWinners[index * 2 + 1],
        category,
        nextStage,
        index + 1
      )
    );
  }

  return [];
};

export const stageLabel = (stage?: TournamentStage): string => {
  switch (stage) {
    case 'GROUP': return 'Group Stage';
    case 'ROUND_OF_16': return 'Round of 16';
    case 'QUARTER_FINAL': return 'Quarter-finals';
    case 'SEMI_FINAL': return 'Semi-finals';
    case 'FINAL': return 'Final';
    default: return 'League';
  }
};
