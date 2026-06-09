'use server'

import { getUserId } from '@/lib/server-utils'
import { db } from '@/lib/db'
import { userProfile, quiz, quizAttempt, leaderboardEntry } from '@/lib/db/schema'
import { eq, desc } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { quizBank } from '@/lib/quiz-bank'

export async function getOrCreateUserProfile() {
  const userId = await getUserId()
  let profile = await db
    .select()
    .from(userProfile)
    .where(eq(userProfile.userId, userId))
    .limit(1)
    .then((rows) => rows[0])

  if (!profile) {
    const result = await db
      .insert(userProfile)
      .values({
        userId,
        xp: 0,
        level: 1,
        streak: 0,
      })
      .returning()

    profile = result[0]

    // Create leaderboard entry
    await db
      .insert(leaderboardEntry)
      .values({
        userId,
        totalXp: 0,
        totalQuizzes: 0,
        averageAccuracy: 0,
      })
      .onConflictDoNothing()
  }

  return profile
}

export async function updateUserProfile(data: {
  nickname?: string
  age?: number
  gender?: string
  avatar?: string
  learningGoals?: string
}) {
  const userId = await getUserId()
  const updated = await db
    .update(userProfile)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(userProfile.userId, userId))
    .returning()

  revalidatePath('/dashboard')
  return updated[0]
}

export async function getSubjects() {
  return Object.keys(quizBank)
}

export async function getTopics(subject: string) {
  const subjects = quizBank[subject as keyof typeof quizBank]
  return subjects ? Object.keys(subjects) : []
}

export async function getDifficulties(subject: string, topic: string) {
  const topics = quizBank[subject as keyof typeof quizBank]?.[topic as any]
  return topics ? Object.keys(topics) : []
}

export async function getQuestionsBySelection(
  subject: string,
  topic: string,
  difficulty: string
) {
  const questions =
    quizBank[subject as keyof typeof quizBank]?.[topic as any]?.[difficulty as any]
  return questions || []
}

export async function submitQuizAttempt(
  subject: string,
  topic: string,
  difficulty: string,
  answers: number[],
  timeSpent: number
) {
  const userId = await getUserId()
  const questions = await getQuestionsBySelection(subject, topic, difficulty)

  let score = 0
  let correct = 0
  answers.forEach((answer, index) => {
    if (questions[index] && answer === questions[index].correctAnswer) {
      score++
      correct++
    }
  })

  const accuracy = Math.round((correct / questions.length) * 100)
  const baseXp = difficulty === 'Easy' ? 10 : difficulty === 'Medium' ? 25 : 50

  // Get user profile for streak bonus
  const profile = await db
    .select()
    .from(userProfile)
    .where(eq(userProfile.userId, userId))
    .limit(1)
    .then((r) => r[0])

  const streakBonus = profile?.lastQuizDate ? new Date().toDateString() !== new Date(profile.lastQuizDate).toDateString() : false
  let xpEarned = baseXp
  let newStreak = (profile?.streak || 0) + 1

  if (streakBonus) {
    xpEarned = Math.floor(baseXp * 1.25)
  }

  // Determine new level (1 XP = 1 level point, need 100 points per level)
  const totalXp = (profile?.xp || 0) + xpEarned
  const newLevel = Math.floor(totalXp / 100) + 1

  // Insert quiz attempt
  await db.insert(quizAttempt).values({
    userId,
    quizId: 1, // Placeholder - could generate unique ID
    answers: answers,
    score,
    accuracy: accuracy.toString(),
    timeSpent,
    xpEarned,
    streakBonus,
  })

  // Update user profile
  await db
    .update(userProfile)
    .set({
      xp: totalXp,
      level: newLevel,
      streak: newStreak,
      lastQuizDate: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(userProfile.userId, userId))

  // Update leaderboard
  const leaderEntry = await db
    .select()
    .from(leaderboardEntry)
    .where(eq(leaderboardEntry.userId, userId))
    .limit(1)
    .then((r) => r[0])

  if (leaderEntry) {
    const newTotal = (leaderEntry.totalQuizzes || 0) + 1
    const newAvgAccuracy =
      ((leaderEntry.averageAccuracy || 0) * (newTotal - 1) + accuracy) / newTotal
    await db
      .update(leaderboardEntry)
      .set({
        totalXp,
        totalQuizzes: newTotal,
        averageAccuracy: newAvgAccuracy.toString(),
        updatedAt: new Date(),
      })
      .where(eq(leaderboardEntry.userId, userId))
  }

  revalidatePath('/dashboard')
  return { score, accuracy, xpEarned, newLevel, totalXp }
}

export async function getLeaderboard(timeframe: 'weekly' | 'monthly' | 'allTime' = 'allTime') {
  let orderBy = leaderboardEntry.totalXp
  if (timeframe === 'weekly') {
    orderBy = leaderboardEntry.weeklyXp
  } else if (timeframe === 'monthly') {
    orderBy = leaderboardEntry.monthlyXp
  }

  const entries = await db
    .select()
    .from(leaderboardEntry)
    .orderBy(desc(orderBy))
    .limit(100)

  return entries.map((entry, index) => ({
    ...entry,
    rank: index + 1,
  }))
}

export async function getQuizHistory(limit: number = 10) {
  const userId = await getUserId()
  return db
    .select()
    .from(quizAttempt)
    .where(eq(quizAttempt.userId, userId))
    .orderBy(desc(quizAttempt.createdAt))
    .limit(limit)
}
