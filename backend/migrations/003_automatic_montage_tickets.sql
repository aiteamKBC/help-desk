-- Upgrades only sites whose original schema still requires a learner on every ticket.
-- Other deployments already allow general tickets and keep their existing policy.
DO $migration$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = current_schema() AND table_name = 'tickets'
          AND column_name = 'learner_id' AND is_nullable = 'NO'
    ) THEN
        ALTER TABLE tickets ALTER COLUMN learner_id DROP NOT NULL;
        ALTER TABLE tickets ADD CONSTRAINT tickets_learner_or_montage_incident
        CHECK (learner_id IS NOT NULL OR (
            COALESCE(metadata->>'source', '') = 'lms_montage_server'
            AND conversation_id IS NULL
            AND submitted_for_learner_id IS NULL
        ));
    END IF;
END
$migration$;
