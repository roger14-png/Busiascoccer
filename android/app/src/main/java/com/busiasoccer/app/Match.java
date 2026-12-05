package com.busiasoccer.app;

public final class Match {
    private final String id;
    private final int round;
    private final String homeTeamId;
    private final String awayTeamId;
    private final Integer homeScore;
    private final Integer awayScore;
    private final boolean played;
    private final Category category;
    private final TournamentStage stage;
    private final String group;
    private final int matchNumber;

    public Match(
            String id,
            int round,
            String homeTeamId,
            String awayTeamId,
            Integer homeScore,
            Integer awayScore,
            boolean played,
            Category category,
            TournamentStage stage,
            String group,
            int matchNumber
    ) {
        this.id = id;
        this.round = round;
        this.homeTeamId = homeTeamId;
        this.awayTeamId = awayTeamId;
        this.homeScore = homeScore;
        this.awayScore = awayScore;
        this.played = played;
        this.category = category;
        this.stage = stage;
        this.group = group;
        this.matchNumber = matchNumber;
    }

    public Match withResult(int home, int away) {
        return new Match(id, round, homeTeamId, awayTeamId, home, away, true, category, stage, group, matchNumber);
    }

    public String getId() { return id; }
    public int getRound() { return round; }
    public String getHomeTeamId() { return homeTeamId; }
    public String getAwayTeamId() { return awayTeamId; }
    public Integer getHomeScore() { return homeScore; }
    public Integer getAwayScore() { return awayScore; }
    public boolean isPlayed() { return played; }
    public Category getCategory() { return category; }
    public TournamentStage getStage() { return stage; }
    public String getGroup() { return group; }
    public int getMatchNumber() { return matchNumber; }
}
