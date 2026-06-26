CREATE TABLE IF NOT EXISTS "ConnectedAccount" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "providerUserId" TEXT,
  "encryptedAccessToken" TEXT,
  "encryptedRefreshToken" TEXT,
  "expiresAt" DATETIME,
  "scopes" TEXT,
  "status" TEXT NOT NULL DEFAULT 'connected',
  "lastSyncAt" DATETIME,
  "historicalSyncTotal" INTEGER,
  "historicalSyncImported" INTEGER NOT NULL DEFAULT 0,
  "lastImportAt" DATETIME,
  "connectionHealth" TEXT NOT NULL DEFAULT 'ready',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "ConnectedAccount_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "ConnectedAccount_userId_provider_key" ON "ConnectedAccount"("userId", "provider");
CREATE INDEX IF NOT EXISTS "ConnectedAccount_provider_providerUserId_idx" ON "ConnectedAccount"("provider", "providerUserId");

CREATE TABLE IF NOT EXISTS "CanonicalActivity" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "externalId" TEXT,
  "startTime" DATETIME NOT NULL,
  "endTime" DATETIME,
  "sport" TEXT NOT NULL,
  "distanceMeters" REAL,
  "durationSeconds" INTEGER,
  "movingSeconds" INTEGER,
  "elapsedSeconds" INTEGER,
  "elevationGainMeters" REAL,
  "avgHr" INTEGER,
  "maxHr" INTEGER,
  "avgPower" INTEGER,
  "avgCadence" REAL,
  "calories" INTEGER,
  "trainingLoad" REAL,
  "gpsPolyline" TEXT,
  "providerMetadata" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "CanonicalActivity_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "CanonicalActivity_userId_startTime_idx" ON "CanonicalActivity"("userId", "startTime");

CREATE TABLE IF NOT EXISTS "ActivitySource" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "connectedAccountId" TEXT,
  "canonicalActivityId" TEXT,
  "provider" TEXT NOT NULL,
  "providerActivityId" TEXT NOT NULL,
  "providerHash" TEXT NOT NULL,
  "externalId" TEXT,
  "startTime" DATETIME NOT NULL,
  "endTime" DATETIME,
  "sport" TEXT NOT NULL,
  "distanceMeters" REAL,
  "durationSeconds" INTEGER,
  "movingSeconds" INTEGER,
  "elapsedSeconds" INTEGER,
  "elevationGainMeters" REAL,
  "avgHr" INTEGER,
  "maxHr" INTEGER,
  "avgPower" INTEGER,
  "avgCadence" REAL,
  "calories" INTEGER,
  "trainingLoad" REAL,
  "gpsPolyline" TEXT,
  "rawJson" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "ActivitySource_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ActivitySource_connectedAccountId_fkey" FOREIGN KEY ("connectedAccountId") REFERENCES "ConnectedAccount" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "ActivitySource_canonicalActivityId_fkey" FOREIGN KEY ("canonicalActivityId") REFERENCES "CanonicalActivity" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "ActivitySource_provider_providerActivityId_key" ON "ActivitySource"("provider", "providerActivityId");
CREATE INDEX IF NOT EXISTS "ActivitySource_userId_startTime_idx" ON "ActivitySource"("userId", "startTime");
CREATE INDEX IF NOT EXISTS "ActivitySource_canonicalActivityId_idx" ON "ActivitySource"("canonicalActivityId");

CREATE TABLE IF NOT EXISTS "SyncJob" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "connectedAccountId" TEXT,
  "provider" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'queued',
  "total" INTEGER,
  "imported" INTEGER NOT NULL DEFAULT 0,
  "error" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "startedAt" DATETIME,
  "finishedAt" DATETIME,
  CONSTRAINT "SyncJob_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "SyncJob_connectedAccountId_fkey" FOREIGN KEY ("connectedAccountId") REFERENCES "ConnectedAccount" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "WebhookEvent" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT,
  "provider" TEXT NOT NULL,
  "eventId" TEXT NOT NULL,
  "payloadHash" TEXT NOT NULL,
  "payload" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'received',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "processedAt" DATETIME,
  CONSTRAINT "WebhookEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "WebhookEvent_provider_eventId_key" ON "WebhookEvent"("provider", "eventId");
