-- No private ticket text or employee data is copied into the bridge ledger.
CREATE TABLE IF NOT EXISTS khaliduo_work_links (
    ticket_id BIGINT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    house_id UUID NOT NULL,
    request_id UUID NOT NULL UNIQUE,
    team TEXT NOT NULL,
    last_history BIGINT NOT NULL,
    linked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    closed_at TIMESTAMPTZ,
    PRIMARY KEY(ticket_id, house_id)
);
