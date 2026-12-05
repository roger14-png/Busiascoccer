package com.busiasoccer.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import java.util.UUID

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme {
                BusiaSoccerApp()
            }
        }
    }
}

private enum class AppTab(val label: String) {
    HOME("Home"),
    TEAMS("Teams"),
    FIXTURES("Fixtures"),
    RESULTS("Scores"),
    STANDINGS("Table"),
    SETTINGS("Settings")
}

@Composable
private fun BusiaSoccerApp() {
    val context = LocalContext.current
    val store = remember { TournamentStore(context.applicationContext) }
    var state by remember { mutableStateOf(store.load()) }
    var category by remember { mutableStateOf(Category.BOYS) }
    var tab by remember { mutableStateOf(AppTab.HOME) }
    var notice by remember { mutableStateOf("") }

    fun save(next: TournamentState) {
        store.save(next)
        state = next
    }

    fun generateGroupStage() {
        try {
            if (state.groups[category]?.isNotEmpty() == true) {
                notice = "Groups have already been generated for ${category.label()}."
                return
            }
            val categoryTeams = state.teams.filter { it.category == category }
            val generatedGroups = TournamentEngine.createGroups(categoryTeams, category)
            val fixtures = TournamentEngine.createGroupFixtures(generatedGroups, category)
            val groupIds = generatedGroups.mapValues { (_, groupTeams) -> groupTeams.map(Team::getId) }
            save(
                state.copy(
                    matches = state.matches + fixtures,
                    groups = state.groups + (category to groupIds)
                )
            )
            notice = "Generated eight groups and 48 matches across three matchdays."
        } catch (error: IllegalArgumentException) {
            notice = error.message ?: "Could not generate the group-stage schedule."
        }
    }

    fun saveResult(match: Match, home: Int, away: Int) {
        if (match.stage != TournamentStage.GROUP && home == away) {
            notice = "Knockout matches must have a winner. Enter the final score after penalties if needed."
            return
        }

        val savedMatches = state.matches.map { current ->
            if (current.id == match.id) current.withResult(home, away) else current
        }.toMutableList()
        val categoryGroups = resolveGroups(state, category)
        while (true) {
            val nextRound = TournamentEngine.generateNextKnockoutFixtures(
                categoryGroups,
                state.teams,
                savedMatches,
                category
            )
            if (nextRound.isEmpty()) break
            savedMatches.addAll(nextRound)
        }
        save(state.copy(matches = savedMatches))
        notice = "Result saved."
    }

    Scaffold(
        bottomBar = {
            NavigationBar {
                AppTab.values().forEach { destination ->
                    NavigationBarItem(
                        selected = tab == destination,
                        onClick = { tab = destination },
                        icon = { Text(destination.label.take(1)) },
                        label = { Text(destination.label) }
                    )
                }
            }
        }
    ) { contentPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(contentPadding)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 16.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Text("BUSIA SOCCER", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Black)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Category.values().forEach { item ->
                    FilterChip(
                        selected = category == item,
                        onClick = { category = item },
                        label = { Text(item.label()) }
                    )
                }
            }
            if (notice.isNotBlank()) {
                Text(notice, color = MaterialTheme.colorScheme.primary)
            }

            when (tab) {
                AppTab.HOME -> HomeScreen(state, category, onNavigate = { tab = it })
                AppTab.TEAMS -> TeamsScreen(
                    state = state,
                    category = category,
                    onAdd = { name, shortName ->
                        val team = Team(
                            UUID.randomUUID().toString(),
                            name.trim(),
                            shortName.trim().uppercase().take(3).ifBlank { name.trim().take(3).uppercase() },
                            category,
                            System.currentTimeMillis()
                        )
                        save(state.copy(teams = state.teams + team))
                        notice = "${team.name} registered in ${category.label()}."
                    },
                    onRemove = { team ->
                        val hasFixtures = state.matches.any {
                            it.homeTeamId == team.id || it.awayTeamId == team.id
                        }
                        if (hasFixtures) {
                            notice = "A team with existing fixtures cannot be removed."
                        } else {
                            save(state.copy(teams = state.teams.filterNot { it.id == team.id }))
                            notice = "${team.name} removed."
                        }
                    }
                )
                AppTab.FIXTURES -> FixturesScreen(state, category, ::generateGroupStage)
                AppTab.RESULTS -> ResultsScreen(state, category, ::saveResult)
                AppTab.STANDINGS -> StandingsScreen(state, category)
                AppTab.SETTINGS -> SettingsScreen(state)
            }
        }
    }
}

@Composable
private fun HomeScreen(state: TournamentState, category: Category, onNavigate: (AppTab) -> Unit) {
    val categoryTeams = state.teams.count { it.category == category }
    val categoryMatches = state.matches.filter { it.category == category }
    val completed = categoryMatches.count { it.isPlayed }
    Card(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text("${category.label()} league", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
            Text("$categoryTeams teams · $completed/${categoryMatches.size} matches played")
            Text(if (state.groups[category].isNullOrEmpty()) {
                "Register 32 teams to generate eight groups."
            } else {
                "Eight groups are scheduled. Results and standings are stored on this device."
            })
        }
    }
    Button(onClick = { onNavigate(AppTab.TEAMS) }, Modifier.fillMaxWidth()) {
        Text("Manage teams")
    }
    Button(onClick = { onNavigate(AppTab.FIXTURES) }, Modifier.fillMaxWidth()) {
        Text("View tournament fixtures")
    }
    Button(onClick = { onNavigate(AppTab.STANDINGS) }, Modifier.fillMaxWidth()) {
        Text("View group standings")
    }
}

@Composable
private fun TeamsScreen(
    state: TournamentState,
    category: Category,
    onAdd: (String, String) -> Unit,
    onRemove: (Team) -> Unit
) {
    var name by remember { mutableStateOf("") }
    var shortName by remember { mutableStateOf("") }
    val teams = state.teams.filter { it.category == category }.sortedBy { it.addedAt }

    Text("Club roster · ${teams.size}/32", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
    OutlinedTextField(
        value = name,
        onValueChange = { name = it },
        label = { Text("Club name") },
        modifier = Modifier.fillMaxWidth(),
        singleLine = true
    )
    OutlinedTextField(
        value = shortName,
        onValueChange = { shortName = it.take(3) },
        label = { Text("Short tag (optional)") },
        modifier = Modifier.fillMaxWidth(),
        singleLine = true
    )
    Button(
        onClick = {
            if (name.isNotBlank() && teams.size < 32 && state.groups[category].isNullOrEmpty()) {
                onAdd(name, shortName)
                name = ""
                shortName = ""
            }
        },
        enabled = name.isNotBlank() && teams.size < 32 && state.groups[category].isNullOrEmpty(),
        modifier = Modifier.fillMaxWidth()
    ) {
        Text(if (state.groups[category].isNullOrEmpty()) "Register team" else "Tournament roster locked")
    }

    if (teams.isEmpty()) {
        Text("No teams registered in this league yet.")
    } else {
        teams.forEach { team ->
            Card(Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(Modifier.weight(1f)) {
                        Text(team.name, fontWeight = FontWeight.SemiBold)
                        Text(team.shortName, style = MaterialTheme.typography.labelMedium)
                    }
                    TextButton(onClick = { onRemove(team) }) { Text("Remove") }
                }
            }
        }
    }
}

@Composable
private fun FixturesScreen(state: TournamentState, category: Category, onGenerate: () -> Unit) {
    val groupsCreated = state.groups[category].orEmpty().isNotEmpty()
    val matches = state.matches
        .filter { it.category == category }
        .sortedWith(compareBy<Match>({ it.stage.ordinal }, { it.group.orEmpty() }, { it.round }, { it.matchNumber }))

    Text("Tournament fixtures", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
    if (!groupsCreated) {
        Text("${state.teams.count { it.category == category }}/32 teams registered.")
        Button(
            onClick = onGenerate,
            enabled = state.teams.count { it.category == category } == 32,
            modifier = Modifier.fillMaxWidth()
        ) {
            Text("Generate groups and schedule")
        }
    }

    if (matches.isEmpty()) {
        Text("Register 32 teams to create the group-stage schedule.")
    } else {
        matches.forEach { match ->
            MatchCard(match, state.teams)
        }
    }
}

@Composable
private fun ResultsScreen(
    state: TournamentState,
    category: Category,
    onSave: (Match, Int, Int) -> Unit
) {
    val pendingMatches = state.matches.filter { it.category == category && !it.isPlayed }
        .sortedWith(compareBy<Match>({ it.stage.ordinal }, { it.group.orEmpty() }, { it.round }, { it.matchNumber }))
    Text("Enter match scores", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
    if (pendingMatches.isEmpty()) {
        Text("There are no pending matches for ${category.label()}.")
    } else {
        pendingMatches.forEach { match ->
            ScoreCard(match, state.teams, onSave)
        }
    }
}

@Composable
private fun ScoreCard(match: Match, teams: List<Team>, onSave: (Match, Int, Int) -> Unit) {
    var homeScore by remember(match.id) { mutableStateOf("") }
    var awayScore by remember(match.id) { mutableStateOf("") }
    val teamNames = teams.associate { it.id to it.name }
    val isValid = homeScore.toIntOrNull()?.let { it >= 0 } == true &&
        awayScore.toIntOrNull()?.let { it >= 0 } == true

    Card(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(matchDescription(match), style = MaterialTheme.typography.labelMedium)
            Text("${teamNames[match.homeTeamId] ?: "Home team"}  vs  ${teamNames[match.awayTeamId] ?: "Away team"}")
            Row(
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                OutlinedTextField(
                    value = homeScore,
                    onValueChange = { homeScore = it.filter(Char::isDigit).take(2) },
                    label = { Text("Home") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    modifier = Modifier.weight(1f),
                    singleLine = true
                )
                OutlinedTextField(
                    value = awayScore,
                    onValueChange = { awayScore = it.filter(Char::isDigit).take(2) },
                    label = { Text("Away") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    modifier = Modifier.weight(1f),
                    singleLine = true
                )
            }
            Button(
                onClick = { onSave(match, homeScore.toInt(), awayScore.toInt()) },
                enabled = isValid,
                modifier = Modifier.fillMaxWidth()
            ) {
                Text("Save result")
            }
        }
    }
}

@Composable
private fun StandingsScreen(state: TournamentState, category: Category) {
    val assignedGroups = resolveGroups(state, category)
    val groupMatches = state.matches.filter { it.category == category && it.stage == TournamentStage.GROUP }
    val complete = groupMatches.size == 48 &&
        groupMatches.all { it.isPlayed && it.homeScore != null && it.awayScore != null }
    val teamsById = state.teams.associateBy { it.id }

    Text("Group standings", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
    if (assignedGroups.isEmpty()) {
        Text("Generate the group-stage schedule to see standings.")
        return
    }

    TournamentEngine.GROUP_NAMES.forEach { group ->
        val groupTeams = assignedGroups[group].orEmpty()
        val matches = groupMatches.filter { it.group == group }
        val rows = TournamentEngine.calculateStandings(groupTeams, matches)
        Card(Modifier.fillMaxWidth()) {
            Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Group $group", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                rows.forEachIndexed { index, row ->
                    val teamName = teamsById[row.teamId]?.name ?: row.teamName
                    Text(
                        "${index + 1}. $teamName · ${row.points} pts · GD ${row.goalDifference}" +
                            if (index < 2) {
                                if (complete) " · Qualified" else " · Top-two place"
                            } else {
                                ""
                            }
                    )
                }
            }
        }
    }
}

@Composable
private fun MatchCard(match: Match, teams: List<Team>) {
    val teamNames = teams.associate { it.id to it.name }
    Card(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(matchDescription(match), style = MaterialTheme.typography.labelMedium)
            Text(
                "${teamNames[match.homeTeamId] ?: "TBD"}  vs  ${teamNames[match.awayTeamId] ?: "TBD"}",
                fontWeight = FontWeight.SemiBold
            )
            if (match.isPlayed) {
                Text("${match.homeScore} - ${match.awayScore}")
            }
        }
    }
}

@Composable
private fun SettingsScreen(state: TournamentState) {
    Text("Settings", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
    Card(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text("Offline-first tournament storage", fontWeight = FontWeight.SemiBold)
            Text("Teams, fixtures, and results are saved locally on this device.")
            Text("${state.teams.size} teams · ${state.matches.size} matches saved")
        }
    }
}

private fun resolveGroups(state: TournamentState, category: Category): Map<String, List<Team>> {
    val teamsById = state.teams.associateBy { it.id }
    return state.groups[category].orEmpty().mapValues { (_, teamIds) ->
        teamIds.mapNotNull(teamsById::get)
    }
}

private fun matchDescription(match: Match): String = when (match.stage) {
    TournamentStage.GROUP -> "Group ${match.group} · Matchday ${match.round}"
    else -> "${TournamentEngine.stageLabel(match.stage)} · Match ${match.matchNumber}"
}

private fun Category.label(): String = when (this) {
    Category.BOYS -> "Boys"
    Category.GIRLS -> "Girls"
}
