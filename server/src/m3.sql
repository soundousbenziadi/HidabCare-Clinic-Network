CREATE SCHEMA IF NOT EXISTS lab;
CREATE TABLE IF NOT EXISTS lab.reports (
  id text PRIMARY KEY,
  state text NOT NULL CHECK (state IN ('matched','queued')),
  hidab_id text, doctor_id text, clinic_id text,
  issued timestamptz, reason text,
  data jsonb,          -- converted report (null if conversion failed)
  raw jsonb NOT NULL   -- exactly what the lab sent
);
