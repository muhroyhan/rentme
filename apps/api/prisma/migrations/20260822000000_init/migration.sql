-- CreateTable
CREATE TABLE "system_heartbeats" (
    "id" BIGSERIAL NOT NULL,
    "source" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "system_heartbeats_pkey" PRIMARY KEY ("id")
);

