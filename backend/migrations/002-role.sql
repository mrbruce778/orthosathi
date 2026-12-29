-- psql initialization for the bundled Postgres service
\getenv app_password APP_DB_PASSWORD
CREATE ROLE orthosathi_app LOGIN PASSWORD :'app_password' NOSUPERUSER NOBYPASSRLS;
GRANT USAGE ON SCHEMA public TO orthosathi_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON households TO orthosathi_app;
GRANT SELECT, INSERT, UPDATE ON events, curriculum TO orthosathi_app;
