package com.busiasoccer.app;

public final class Team {
    private final String id;
    private final String name;
    private final String shortName;
    private final Category category;
    private final long addedAt;

    public Team(String id, String name, String shortName, Category category, long addedAt) {
        this.id = id;
        this.name = name;
        this.shortName = shortName;
        this.category = category;
        this.addedAt = addedAt;
    }

    public String getId() { return id; }
    public String getName() { return name; }
    public String getShortName() { return shortName; }
    public Category getCategory() { return category; }
    public long getAddedAt() { return addedAt; }
}
