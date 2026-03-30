import React from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router";
import { gamificationAPI } from "../api";
import WellnessScoreRing from "../components/gamification/WellnessScoreRing";
import LevelBadge from "../components/gamification/LevelBadge";
import StreakCounter from "../components/gamification/StreakCounter";
import DailyChallenges from "../components/gamification/DailyChallenges";
import WeeklyChallenges from "../components/gamification/WeeklyChallenges";
import AchievementGrid from "../components/gamification/AchievementGrid";
import Leaderboard from "../components/gamification/Leaderboard";
import DashboardDock from "../components/patient/DashboardDock";

export default function Progress() {
  const navigate = useNavigate();

  const { data: stats, isLoading } = useQuery({
    queryKey: ["gamification-stats"],
    queryFn: () => gamificationAPI.getStats().then((r) => r.data.data),
    staleTime: 10000,
    refetchInterval: 15000,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-background/80 backdrop-blur-xl border-b border-border/40 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center gap-4">
          <button
            onClick={() => navigate("/dashboard")}
            className="p-2 rounded-xl hover:bg-muted/60 transition-colors text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-3xl font-bold text-foreground">Progress</h1>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
        {/* Top row: Wellness Score + Level + Streak */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-xl border border-border/50 bg-card/80 backdrop-blur-sm p-6 flex flex-col items-center gap-3">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Wellness Score</p>
            <WellnessScoreRing score={stats?.wellnessScore || 0} />
          </div>

          <div className="rounded-xl border border-border/50 bg-card/80 backdrop-blur-sm p-6 flex flex-col items-center gap-3">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Level & XP</p>
            <LevelBadge
              level={stats?.level || 1}
              xpProgress={stats?.xpProgress || {}}
            />
          </div>

          <div className="rounded-xl border border-border/50 bg-card/80 backdrop-blur-sm p-6 flex flex-col items-center gap-3">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Activity Streak</p>
            <StreakCounter
              currentStreak={stats?.currentStreak || 0}
              longestStreak={stats?.longestStreak || 0}
              frozen={stats?.streakFrozen || false}
            />
          </div>
        </div>

        {/* Middle row: Daily + Weekly Challenges */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <DailyChallenges challenges={stats?.dailyChallenges || []} />
          <WeeklyChallenges challenges={stats?.weeklyChallenges || []} />
        </div>

        {/* Bottom: Achievements + Leaderboard */}
        <AchievementGrid achievements={stats?.achievements || []} />
        <Leaderboard />
      </div>

      {/* Navigation Dock */}
      <DashboardDock
        activeTab="progress"
        onTabChange={(tabId) => navigate("/dashboard", { state: { tab: tabId } })}
        role="patient"
      />
    </div>
  );
}
