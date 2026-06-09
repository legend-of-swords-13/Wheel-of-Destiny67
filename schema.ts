import { pgTable, text, timestamp, boolean, integer, serial, decimal, jsonb } from 'drizzle-orm/pg-core'

// --- Better Auth required tables -------------------------------------------
// Column names are camelCase to match Better Auth's defaults. Do not rename.

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name'),
  email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expiresAt').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
})

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  accessTokenExpiresAt: timestamp('accessTokenExpiresAt'),
  refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expiresAt').notNull(),
  createdAt: timestamp('createdAt').defaultNow(),
  updatedAt: timestamp('updatedAt').defaultNow(),
})

// --- Wheel of Destiny App Tables -------------------------------------------

export const userProfile = pgTable('userProfile', {
  id: serial('id').primaryKey(),
  userId: text('userId').notNull(),
  nickname: text('nickname'),
  age: integer('age'),
  gender: text('gender'),
  avatar: text('avatar'),
  learningGoals: text('learningGoals'),
  xp: integer('xp').notNull().default(0),
  level: integer('level').notNull().default(1),
  streak: integer('streak').notNull().default(0),
  lastQuizDate: timestamp('lastQuizDate'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const quiz = pgTable('quiz', {
  id: serial('id').primaryKey(),
  subject: text('subject').notNull(),
  topic: text('topic').notNull(),
  difficulty: text('difficulty').notNull(),
  questions: jsonb('questions').notNull(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
})

export const quizAttempt = pgTable('quizAttempt', {
  id: serial('id').primaryKey(),
  userId: text('userId').notNull(),
  quizId: integer('quizId').notNull(),
  answers: jsonb('answers').notNull(),
  score: integer('score').notNull(),
  accuracy: decimal('accuracy', { precision: 5, scale: 2 }).notNull(),
  timeSpent: integer('timeSpent').notNull(),
  xpEarned: integer('xpEarned').notNull().default(0),
  streakBonus: boolean('streakBonus').notNull().default(false),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
})

export const achievement = pgTable('achievement', {
  id: serial('id').primaryKey(),
  userId: text('userId').notNull(),
  badge: text('badge').notNull(),
  title: text('title').notNull(),
  description: text('description'),
  unlockedAt: timestamp('unlockedAt').notNull().defaultNow(),
})

export const leaderboardEntry = pgTable('leaderboardEntry', {
  id: serial('id').primaryKey(),
  userId: text('userId').notNull().unique(),
  totalXp: integer('totalXp').notNull().default(0),
  totalQuizzes: integer('totalQuizzes').notNull().default(0),
  averageAccuracy: decimal('averageAccuracy', { precision: 5, scale: 2 }).notNull().default('0'),
  rank: integer('rank'),
  weeklyXp: integer('weeklyXp').notNull().default(0),
  monthlyXp: integer('monthlyXp').notNull().default(0),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})
