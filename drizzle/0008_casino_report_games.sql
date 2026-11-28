ALTER TABLE casino_reports ADD COLUMN final_half_gp INTEGER NOT NULL DEFAULT 0 CHECK (final_half_gp IN (0, 1));
--> statement-breakpoint
ALTER TABLE casino_reports ADD COLUMN winner INTEGER CHECK (winner BETWEEN 0 AND 3);
