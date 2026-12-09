DROP INDEX "tasks_user_id_idx";--> statement-breakpoint
CREATE INDEX "tasks_user_id_completed_at_idx" ON "tasks" USING btree ("user_id","completed_at");