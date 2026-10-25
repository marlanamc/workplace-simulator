-- Stops safely on pre-existing duplicates. Reconcile them using
-- docs/identity-migration.md before retrying; never delete learner history here.
BEGIN;
CREATE UNIQUE INDEX IF NOT EXISTS learners_login_identity_uq
  ON learners (lower(trim(display_name)), upper(trim(class_code)));
CREATE UNIQUE INDEX IF NOT EXISTS badges_learner_key_uq ON badges (learner_id, badge_key);
COMMIT;
