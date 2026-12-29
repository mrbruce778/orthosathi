CREATE TABLE IF NOT EXISTS households (
 owner text PRIMARY KEY,
 revision bigint NOT NULL CHECK (revision >= 0),
 payload bytea NOT NULL
);
ALTER TABLE households ENABLE ROW LEVEL SECURITY;
ALTER TABLE households FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS own_household ON households;
CREATE POLICY own_household ON households USING (owner = current_setting('app.subject',true))
 WITH CHECK (owner = current_setting('app.subject',true));
CREATE TABLE IF NOT EXISTS curriculum (id int PRIMARY KEY, content text NOT NULL);
CREATE TABLE IF NOT EXISTS events (kind text NOT NULL, topic int NOT NULL, total bigint NOT NULL, PRIMARY KEY(kind,topic));
REVOKE ALL ON households, curriculum, events FROM PUBLIC;

-- Supabase can grant these roles direct table access by default. All reads
-- and writes go through FastAPI, including curriculum and feedback.
DO $$
DECLARE
  api_role text;
BEGIN
  FOR api_role IN
    SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated', 'service_role')
  LOOP
    EXECUTE format('REVOKE ALL ON households, curriculum, events FROM %I', api_role);
  END LOOP;
END $$;
