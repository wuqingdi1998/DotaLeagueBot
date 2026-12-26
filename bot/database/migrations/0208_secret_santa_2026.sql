CREATE TABLE IF NOT EXISTS santa_2026_assignments (
  giver_id bigint PRIMARY KEY,
  recipient_id bigint NOT NULL UNIQUE,
  announcement_sent boolean NOT NULL DEFAULT false,
  wildberries text NOT NULL DEFAULT '',
  yandex_market text NOT NULL DEFAULT '',
  alternative text NOT NULL DEFAULT '',
  steam text NOT NULL DEFAULT '',
  CHECK (giver_id <> recipient_id)
);
