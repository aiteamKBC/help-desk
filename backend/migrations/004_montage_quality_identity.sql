-- Keep the deployed general Quality rule intact. Install the narrow exception
-- only on the existing v2 policy or on the fresh-install guard from migration 003.
DO $migration$
DECLARE
    previous text;
    version text;
    guard text;
    replacement text;
BEGIN
    PERFORM set_config('lock_timeout', '3s', true);
    LOCK TABLE public.tickets IN ACCESS EXCLUSIVE MODE;
    FOR guard, version, previous IN
        SELECT conname, obj_description(oid, 'pg_constraint'), pg_get_expr(conbin, conrelid)
          FROM pg_constraint
         WHERE conrelid = 'public.tickets'::regclass AND contype = 'c'
           AND conname IN ('tickets_general_quality_identity_check', 'tickets_learner_or_montage_incident')
    LOOP
        IF version = 'LMS restricted server montage incidents v3' THEN
            CONTINUE;
        END IF;
        IF guard = 'tickets_general_quality_identity_check' THEN
            IF version IS DISTINCT FROM 'LMS general feedback and Quality review ticket identity v2' THEN
                RAISE EXCEPTION 'Unexpected general ticket identity policy';
            END IF;
        ELSE
            -- Replace the first-install exception with the same restricted rule.
            IF previous NOT LIKE '%lms_montage_server%' OR version IS NOT NULL THEN
                RAISE EXCEPTION 'Unexpected montage ticket identity policy';
            END IF;
            previous := 'learner_id IS NOT NULL';
        END IF;
        replacement := format($check$
            ALTER TABLE public.tickets ADD CONSTRAINT %I CHECK (
                (%s) OR (
                    learner_id IS NULL AND submitted_for_learner_id IS NULL
                    AND conversation_id IS NULL AND can_show_conversation IS FALSE
                    AND can_receive_chat IS FALSE AND assigned_team = 'Ai Team'
                    AND COALESCE(
                        metadata->>'source' = 'lms_montage_server'
                        AND metadata->>'assigned_team' = 'Ai Team'
                        AND metadata->>'recommended_operator_id' ~ '^[1-9][0-9]*$'
                        AND metadata->>'lms_ticket_id' ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$',
                        FALSE)
                )
            )
        $check$, guard, previous);
        EXECUTE format('ALTER TABLE public.tickets DROP CONSTRAINT %I', guard);
        EXECUTE replacement;
        EXECUTE format('COMMENT ON CONSTRAINT %I ON public.tickets IS %L',
                       guard, 'LMS restricted server montage incidents v3');
    END LOOP;
END
$migration$;
