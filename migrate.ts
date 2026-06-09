import { Pool } from 'pg'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

async function migrate() {
  const client = await pool.connect()
  try {
    console.log('Starting database migration...')

    // Better Auth tables
    await client.query(`
      CREATE TABLE IF NOT EXISTS "user" (
        id TEXT PRIMARY KEY,
        name TEXT,
        email TEXT UNIQUE NOT NULL,
        "emailVerified" BOOLEAN NOT NULL DEFAULT FALSE,
        image TEXT,
        "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `)

    await client.query(`
      CREATE TABLE IF NOT EXISTS "session" (
        id TEXT PRIMARY KEY,
        "expiresAt" TIMESTAMP NOT NULL,
        token TEXT NOT NULL UNIQUE,
        "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "ipAddress" TEXT,
        "userAgent" TEXT,
        "userId" TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE
      );
    `)

    await client.query(`
      CREATE TABLE IF NOT EXISTS "account" (
        id TEXT PRIMARY KEY,
        "accountId" TEXT NOT NULL,
        "providerId" TEXT NOT NULL,
        "userId" TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
        "accessToken" TEXT,
        "refreshToken" TEXT,
        "idToken" TEXT,
        "accessTokenExpiresAt" TIMESTAMP,
        "refreshTokenExpiresAt" TIMESTAMP,
        scope TEXT,
        password TEXT,
        "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `)

    await client.query(`
      CREATE TABLE IF NOT EXISTS "verification" (
        id TEXT PRIMARY KEY,
        identifier TEXT NOT NULL,
        value TEXT NOT NULL,
        "expiresAt" TIMESTAMP NOT NULL,
        "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `)

    // App tables
    await client.query(`
      CREATE TABLE IF NOT EXISTS "userProfile" (
        id SERIAL PRIMARY KEY,
        "userId" TEXT NOT NULL UNIQUE,
        nickname TEXT,
        age INTEGER,
        gender TEXT,
        avatar TEXT,
        "learningGoals" TEXT,
        xp INTEGER NOT NULL DEFAULT 0,
        level INTEGER NOT NULL DEFAULT 1,
        streak INTEGER NOT NULL DEFAULT 0,
        "lastQuizDate" TIMESTAMP,
        "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `)

    await client.query(`
      CREATE TABLE IF NOT EXISTS "quiz" (
        id SERIAL PRIMARY KEY,
        subject TEXT NOT NULL,
        topic TEXT NOT NULL,
        difficulty TEXT NOT NULL,
        questions JSONB NOT NULL,
        "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `)

    await client.query(`
      CREATE TABLE IF NOT EXISTS "quizAttempt" (
        id SERIAL PRIMARY KEY,
        "userId" TEXT NOT NULL,
        "quizId" INTEGER NOT NULL,
        answers JSONB NOT NULL,
        score INTEGER NOT NULL,
        accuracy NUMERIC(5, 2) NOT NULL,
        "timeSpent" INTEGER NOT NULL,
        "xpEarned" INTEGER NOT NULL DEFAULT 0,
        "streakBonus" BOOLEAN NOT NULL DEFAULT FALSE,
        "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `)

    await client.query(`
      CREATE TABLE IF NOT EXISTS "achievement" (
        id SERIAL PRIMARY KEY,
        "userId" TEXT NOT NULL,
        badge TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        "unlockedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE("userId", badge)
      );
    `)

    await client.query(`
      CREATE TABLE IF NOT EXISTS "leaderboardEntry" (
        id SERIAL PRIMARY KEY,
        "userId" TEXT NOT NULL UNIQUE,
        "totalXp" INTEGER NOT NULL DEFAULT 0,
        "totalQuizzes" INTEGER NOT NULL DEFAULT 0,
        "averageAccuracy" NUMERIC(5, 2) NOT NULL DEFAULT 0,
        rank INTEGER,
        "weeklyXp" INTEGER NOT NULL DEFAULT 0,
        "monthlyXp" INTEGER NOT NULL DEFAULT 0,
        "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `)

    // Create indexes
    await client.query(`CREATE INDEX IF NOT EXISTS idx_quizAttempt_userId ON "quizAttempt"("userId");`)
    await client.query(`CREATE INDEX IF NOT EXISTS idx_quizAttempt_createdAt ON "quizAttempt"("createdAt");`)
    await client.query(`CREATE INDEX IF NOT EXISTS idx_achievement_userId ON "achievement"("userId");`)
    await client.query(`CREATE INDEX IF NOT EXISTS idx_leaderboardEntry_totalXp ON "leaderboardEntry"("totalXp" DESC);`)

    console.log('✓ Database migration completed successfully')
  } catch (error) {
    console.error('✗ Migration failed:', error)
    throw error
  } finally {
    await client.release()
    await pool.end()
  }
}

migrate()
