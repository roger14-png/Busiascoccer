package com.busiasoccer.app;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.Arrays;
import java.util.stream.Collectors;

public final class TournamentEngine {
    public static final List<String> GROUP_NAMES = Arrays.asList("A", "B", "C", "D", "E", "F", "G", "H");
    private static final List<TournamentStage> KNOCKOUT_STAGES = Arrays.asList(
            TournamentStage.ROUND_OF_16,
            TournamentStage.QUARTER_FINAL,
            TournamentStage.SEMI_FINAL,
            TournamentStage.FINAL
    );

    private TournamentEngine() {}

    public static Map<String, List<Team>> createGroups(List<Team> teams, Category category) {
        if (teams.size() != 32) {
            throw new IllegalArgumentException("Register exactly 32 teams before generating groups.");
        }

        List<Team> ordered = new ArrayList<>(teams);
        ordered.sort(Comparator.comparingLong(Team::getAddedAt)
                .thenComparing(Team::getName)
                .thenComparing(Team::getId));

        Map<String, List<Team>> groups = new LinkedHashMap<>();
        for (String name : GROUP_NAMES) groups.put(name, new ArrayList<>());
        for (int index = 0; index < ordered.size(); index++) {
            groups.get(GROUP_NAMES.get(index % GROUP_NAMES.size())).add(ordered.get(index));
        }
        return groups;
    }

    public static List<Match> createGroupFixtures(Map<String, List<Team>> groups, Category category) {
        List<Match> matches = new ArrayList<>();
        for (String group : GROUP_NAMES) {
            List<Team> rotation = new ArrayList<>(groups.getOrDefault(group, Collections.emptyList()));
            if (rotation.size() != 4) {
                throw new IllegalArgumentException("Group " + group + " must contain exactly four teams.");
            }

            for (int round = 1; round <= 3; round++) {
                for (int index = 0; index < 2; index++) {
                    Team home = rotation.get(index);
                    Team away = rotation.get(rotation.size() - 1 - index);
                    matches.add(new Match(
                            UUID.randomUUID().toString(),
                            round,
                            home.getId(),
                            away.getId(),
                            null,
                            null,
                            false,
                            category,
                            TournamentStage.GROUP,
                            group,
                            1 + (round - 1) * 2 + index
                    ));
                }

                Team fixed = rotation.get(0);
                Team last = rotation.remove(rotation.size() - 1);
                rotation.add(1, last);
                rotation.set(0, fixed);
            }
        }
        return matches;
    }

    public static List<Standing> calculateStandings(List<Team> teams, List<Match> matches) {
        Map<String, MutableStanding> table = new LinkedHashMap<>();
        for (Team team : teams) table.put(team.getId(), new MutableStanding(team));

        for (Match match : matches) {
            if (!match.isPlayed() || match.getHomeScore() == null || match.getAwayScore() == null) continue;
            MutableStanding home = table.get(match.getHomeTeamId());
            MutableStanding away = table.get(match.getAwayTeamId());
            if (home == null || away == null) continue;

            int homeScore = match.getHomeScore();
            int awayScore = match.getAwayScore();
            home.played++;
            away.played++;
            home.goalsFor += homeScore;
            home.goalsAgainst += awayScore;
            away.goalsFor += awayScore;
            away.goalsAgainst += homeScore;

            if (homeScore > awayScore) {
                home.won++;
                home.points += 3;
                away.lost++;
            } else if (homeScore < awayScore) {
                away.won++;
                away.points += 3;
                home.lost++;
            } else {
                home.drawn++;
                away.drawn++;
                home.points++;
                away.points++;
            }
        }

        List<Standing> result = new ArrayList<>();
        for (MutableStanding row : table.values()) result.add(row.toStanding());
        result.sort(Comparator.comparingInt(Standing::getPoints).reversed()
                .thenComparing(Comparator.comparingInt(Standing::getGoalDifference).reversed())
                .thenComparing(Comparator.comparingInt(Standing::getGoalsFor).reversed())
                .thenComparing(Standing::getTeamName));
        return result;
    }

    public static Map<String, List<Standing>> groupStandings(
            Map<String, List<Team>> groups,
            List<Match> matches,
            Category category
    ) {
        Map<String, List<Standing>> result = new LinkedHashMap<>();
        for (String group : GROUP_NAMES) {
            List<Match> groupMatches = matches.stream()
                    .filter(match -> match.getCategory() == category)
                    .filter(match -> match.getStage() == TournamentStage.GROUP)
                    .filter(match -> group.equals(match.getGroup()))
                    .collect(Collectors.toList());
            result.put(group, calculateStandings(groups.getOrDefault(group, Collections.emptyList()), groupMatches));
        }
        return result;
    }

    public static List<Match> generateNextKnockoutFixtures(
            Map<String, List<Team>> groups,
            List<Team> teams,
            List<Match> matches,
            Category category
    ) {
        List<Match> groupMatches = matches.stream()
                .filter(match -> match.getCategory() == category)
                .filter(match -> match.getStage() == TournamentStage.GROUP)
                .collect(Collectors.toList());
        if (groupMatches.size() != 48 || groupMatches.stream().anyMatch(match ->
                !match.isPlayed() || match.getHomeScore() == null || match.getAwayScore() == null)) {
            return Collections.emptyList();
        }

        Map<String, List<Standing>> standings = groupStandings(groups, matches, category);
        List<Match> roundOf16 = stageMatches(matches, category, TournamentStage.ROUND_OF_16);
        if (roundOf16.isEmpty()) {
            for (String group : GROUP_NAMES) {
                if (standings.get(group).size() != 4) return Collections.emptyList();
            }

            String[][] pairings = {
                    {"A", "0", "B", "1"}, {"B", "0", "A", "1"},
                    {"C", "0", "D", "1"}, {"D", "0", "C", "1"},
                    {"E", "0", "F", "1"}, {"F", "0", "E", "1"},
                    {"G", "0", "H", "1"}, {"H", "0", "G", "1"}
            };
            List<Match> fixtures = new ArrayList<>();
            for (int index = 0; index < pairings.length; index++) {
                String[] pairing = pairings[index];
                String homeId = standings.get(pairing[0]).get(Integer.parseInt(pairing[1])).getTeamId();
                String awayId = standings.get(pairing[2]).get(Integer.parseInt(pairing[3])).getTeamId();
                fixtures.add(knockoutMatch(homeId, awayId, category, TournamentStage.ROUND_OF_16, index + 1));
            }
            return fixtures;
        }

        for (int index = 0; index < KNOCKOUT_STAGES.size() - 1; index++) {
            TournamentStage stage = KNOCKOUT_STAGES.get(index);
            TournamentStage nextStage = KNOCKOUT_STAGES.get(index + 1);
            List<Match> completed = stageMatches(matches, category, stage);
            if (completed.isEmpty() || completed.stream().anyMatch(match -> !match.isPlayed())) continue;
            if (!stageMatches(matches, category, nextStage).isEmpty()) continue;

            completed.sort(Comparator.comparingInt(Match::getMatchNumber));
            List<String> winners = new ArrayList<>();
            for (Match match : completed) {
                if (match.getHomeScore() == null || match.getAwayScore() == null
                        || match.getHomeScore().equals(match.getAwayScore())) return Collections.emptyList();
                winners.add(match.getHomeScore() > match.getAwayScore()
                        ? match.getHomeTeamId()
                        : match.getAwayTeamId());
            }

            List<Match> fixtures = new ArrayList<>();
            for (int winnerIndex = 0; winnerIndex + 1 < winners.size(); winnerIndex += 2) {
                fixtures.add(knockoutMatch(
                        winners.get(winnerIndex),
                        winners.get(winnerIndex + 1),
                        category,
                        nextStage,
                        fixtures.size() + 1
                ));
            }
            return fixtures;
        }
        return Collections.emptyList();
    }

    public static List<Match> stageMatches(List<Match> matches, Category category, TournamentStage stage) {
        return matches.stream()
                .filter(match -> match.getCategory() == category && match.getStage() == stage)
                .collect(Collectors.toCollection(ArrayList::new));
    }

    public static String stageLabel(TournamentStage stage) {
        return switch (stage) {
            case GROUP -> "Group Stage";
            case ROUND_OF_16 -> "Round of 16";
            case QUARTER_FINAL -> "Quarter-finals";
            case SEMI_FINAL -> "Semi-finals";
            case FINAL -> "Final";
        };
    }

    private static Match knockoutMatch(
            String homeTeamId,
            String awayTeamId,
            Category category,
            TournamentStage stage,
            int matchNumber
    ) {
        return new Match(
                UUID.randomUUID().toString(),
                1,
                homeTeamId,
                awayTeamId,
                null,
                null,
                false,
                category,
                stage,
                null,
                matchNumber
        );
    }

    private static final class MutableStanding {
        private final Team team;
        private int played;
        private int won;
        private int drawn;
        private int lost;
        private int goalsFor;
        private int goalsAgainst;
        private int points;

        private MutableStanding(Team team) {
            this.team = team;
        }

        private Standing toStanding() {
            return new Standing(
                    team.getId(),
                    team.getName(),
                    played,
                    won,
                    drawn,
                    lost,
                    goalsFor,
                    goalsAgainst,
                    goalsFor - goalsAgainst,
                    points
            );
        }
    }
}
