package com.busiasoccer.app

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

class TournamentStore(context: Context) {
    private val preferences = context.getSharedPreferences("busia_soccer", Context.MODE_PRIVATE)

    fun load(): TournamentState {
        val saved = preferences.getString(STATE_KEY, null) ?: return TournamentState()
        return try {
            val root = JSONObject(saved)
            val teams = root.getJSONArray("teams").toTeams()
            val matches = root.getJSONArray("matches").toMatches()
            val groups = root.getJSONObject("groups").toGroups()
            TournamentState(teams, matches, groups)
        } catch (error: Exception) {
            throw IllegalStateException("Saved tournament data could not be loaded.", error)
        }
    }

    fun save(state: TournamentState) {
        val root = JSONObject()
            .put("teams", JSONArray().apply { state.teams.forEach { put(it.toJson()) } })
            .put("matches", JSONArray().apply { state.matches.forEach { put(it.toJson()) } })
            .put("groups", JSONObject().apply {
                state.groups.forEach { (category, groups) ->
                    put(category.name, JSONObject().apply {
                        groups.forEach { (group, teamIds) -> put(group, JSONArray(teamIds)) }
                    })
                }
            })

        if (!preferences.edit().putString(STATE_KEY, root.toString()).commit()) {
            throw IllegalStateException("Tournament data could not be saved to this device.")
        }
    }

    private fun Team.toJson() = JSONObject()
        .put("id", id)
        .put("name", name)
        .put("shortName", shortName)
        .put("category", category.name)
        .put("addedAt", addedAt)

    private fun Match.toJson() = JSONObject()
        .put("id", id)
        .put("round", round)
        .put("homeTeamId", homeTeamId)
        .put("awayTeamId", awayTeamId)
        .put("homeScore", homeScore ?: JSONObject.NULL)
        .put("awayScore", awayScore ?: JSONObject.NULL)
        .put("played", isPlayed)
        .put("category", category.name)
        .put("stage", stage.name)
        .put("group", group ?: JSONObject.NULL)
        .put("matchNumber", matchNumber)

    private fun JSONArray.toTeams(): List<Team> = List(length()) { index ->
        val team = getJSONObject(index)
        Team(
            team.getString("id"),
            team.getString("name"),
            team.getString("shortName"),
            Category.valueOf(team.getString("category")),
            team.getLong("addedAt")
        )
    }

    private fun JSONArray.toMatches(): List<Match> = List(length()) { index ->
        val match = getJSONObject(index)
        Match(
            match.getString("id"),
            match.getInt("round"),
            match.getString("homeTeamId"),
            match.getString("awayTeamId"),
            match.nullableInt("homeScore"),
            match.nullableInt("awayScore"),
            match.getBoolean("played"),
            Category.valueOf(match.getString("category")),
            TournamentStage.valueOf(match.getString("stage")),
            match.nullableString("group"),
            match.getInt("matchNumber")
        )
    }

    private fun JSONObject.toGroups(): Map<Category, Map<String, List<String>>> =
        Category.values().mapNotNull { category ->
            if (!has(category.name)) return@mapNotNull null
            val groupJson = getJSONObject(category.name)
            val parsedGroups = TournamentEngine.GROUP_NAMES.associateWith { group ->
                if (!groupJson.has(group)) emptyList()
                else groupJson.getJSONArray(group).toStringList()
            }
            category to parsedGroups
        }.toMap()

    private fun JSONObject.nullableInt(name: String): Int? =
        if (isNull(name)) null else getInt(name)

    private fun JSONObject.nullableString(name: String): String? =
        if (isNull(name)) null else getString(name)

    private fun JSONArray.toStringList(): List<String> =
        List(length()) { index -> getString(index) }

    private companion object {
        const val STATE_KEY = "tournament_state"
    }
}
