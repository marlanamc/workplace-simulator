# Login identity uniqueness rollout

Apply `20261024-identity-uniqueness.sql` before deploying the new login code.
The migration is transactional and repeatable. It fails if duplicate identities
or badge awards exist; it does not delete or reassign account data.

Inspect duplicates on a backed-up database:

```sql
SELECT lower(trim(display_name)) AS name, upper(trim(class_code)) AS class,
       array_agg(id ORDER BY created_at, id) AS accounts
FROM learners GROUP BY 1, 2 HAVING count(*) > 1;
SELECT learner_id, badge_key, count(*)
FROM badges GROUP BY 1, 2 HAVING count(*) > 1;
```

For each identity collision, have the class owner identify the people involved.
If they are different people, assign distinct agreed login names or class codes
and communicate those names before deployment. If they are duplicate accounts
for one person, inventory completions, badges, writing and teacher notes, opening
replies, skill state, practice attempts and save receipts before choosing a
canonical account. Do not automatically merge PINs, roles or progress. Prefer
renaming the secondary account to an agreed recovery name so its full history
remains accessible until a separately reviewed merge is ready.

For duplicate badges, preserve the earliest award and export the duplicate rows
before removing only redundant awards in a reviewed transaction. No foreign keys
in this repository reference badge IDs. Re-run the queries and then the migration.
If reconciliation cannot be completed, hold deployment; do not bypass the index.

Two people sharing a first name and class code still need distinct login names.
This fix prevents race-created duplicates; it does not redesign classroom identity.
