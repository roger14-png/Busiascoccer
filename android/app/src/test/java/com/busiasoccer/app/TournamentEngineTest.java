package com.busiasoccer.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.junit.Test;

public class TournamentEngineTest {
    @Test
    public void createsEightGroupsAndCompleteRoundRobinSchedule() {
        List<Team> teams = teams();
        Map<String, List<Team>> groups = TournamentEngine.createGroups(teams, Category.BOYS);
        List<Match> matches = TournamentEngine.createGroupFixtures(groups, Category.BOYS);

        assertEquals(8, groups.size());
        for (List<Team> group : groups.values()) assertEquals(4, group.size());
        assertEquals(48, matches.size());
        for (String group : TournamentEngine.GROUP_NAMES) {
            long groupMatches = matches.stream().filter(match -> group.equals(match.getGroup())).count();
            assertEquals(6, groupMatches);
        }
    }

    @Test
    public void createsTheRoundOf16AndAdvancesWinnersThroughTheFinal() {
        List<Team> teams = teams();
        Map<String, List<Team>> groups = TournamentEngine.createGroups(teams, Category.BOYS);
        List<Match> matches = new ArrayList<>();
        for (Match fixture : TournamentEngine.createGroupFixtures(groups, Category.BOYS)) {
            matches.add(fixture.withResult(1, 0));
        }

        assertNextStage(groups, teams, matches, TournamentStage.ROUND_OF_16, 8);
        assertNextStage(groups, teams, matches, TournamentStage.QUARTER_FINAL, 4);
        assertNextStage(groups, teams, matches, TournamentStage.SEMI_FINAL, 2);
        assertNextStage(groups, teams, matches, TournamentStage.FINAL, 1);
        assertTrue(TournamentEngine.generateNextKnockoutFixtures(groups, teams, matches, Category.BOYS).isEmpty());
    }

    private static void assertNextStage(
            Map<String, List<Team>> groups,
            List<Team> teams,
            List<Match> matches,
            TournamentStage stage,
            int expectedCount
    ) {
        List<Match> generated = TournamentEngine.generateNextKnockoutFixtures(groups, teams, matches, Category.BOYS);
        assertEquals(expectedCount, generated.size());
        for (Match match : generated) {
            assertEquals(stage, match.getStage());
            matches.add(match.withResult(1, 0));
        }
    }

    private static List<Team> teams() {
        List<Team> teams = new ArrayList<>();
        for (int index = 0; index < 32; index++) {
            teams.add(new Team("team-" + index, "Team " + index, "T" + index, Category.BOYS, index));
        }
        return teams;
    }
}
