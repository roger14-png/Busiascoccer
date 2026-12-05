package com.busiasoccer.app

data class TournamentState(
    val teams: List<Team> = emptyList(),
    val matches: List<Match> = emptyList(),
    val groups: Map<Category, Map<String, List<String>>> = emptyMap()
)
