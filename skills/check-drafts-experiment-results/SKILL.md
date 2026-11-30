---
name: check-drafts-experiment-results
description: Read the results of a Fyxer drafts experiment from BigQuery, as the share of drafts per arm where draft_used is true, with a user-clustered test of each arm against control. Built for per-draft experiments such as draft-model-mv-1 (PR 15255). Use when Joey says "check the drafts experiment results", "how is draft-model-mv-1 doing", "draft_used by arm", or "/check-drafts-experiment-results".
---

# Check drafts experiment results

The goal metric is the share of an arm's drafts where `draft_used` is true. This skill pulls it per arm, tests each test arm against control, and reports. Everything is read-only.

For an older per-user experiment on `int_posthog__send_email_in_thread`, the `drafts-experiment-results` skill still applies. This one is for per-draft experiments, where one user's drafts land in several arms.

## Files in this directory

- `sql/01_drafts_by_arm.sql`: drafts tagged, sent and `draft_used` per arm, plus the latest `sent_at` (data freshness).
- `sql/02_per_user_arm.sql`: one row per (user, arm). Input for the test.
- `sql/03_by_model_actually_used.sql`: each arm split by the model that wrote the draft, to see fallbacks.
- `sql/04_fallback_send_email_in_thread.sql`: the same metric from the PostHog send table, if `dim_email_messages` is missing or stale.
- `cluster_test.py`: cluster-robust difference vs control per arm, with a Bonferroni correction. Standard library only.

Every query has the placeholder `EXPERIMENT_FLAG` (for example `draft-model-mv-1`). Replace it everywhere before running.

## Steps

1. **Get the flag.** If Joey didn't name an experiment, ask which flag. The current one is `draft-model-mv-1` (arms `control`, `gpt-5.6-luna-xhigh`, `gpt-6-luna-xhigh`, `gpt-5.4-high`, `gpt-6.1-sol-high`, live in prod from 2026-10-20 10:45 UTC and switched off on 2026-10-21, so its drafts carry arms from those dates only; the control arm means the fine-tune). `draft-model-mv-flex-1` is its Flex follow-up, if it has shipped.

2. **Run the queries.** `bq` is not on PATH; use the full path, project `fyxer-ai-analytics`, location `EU`, Joey's own login. Work in the scratchpad directory, not here.

   ```bash
   FLAG=draft-model-mv-1
   BQ=/Applications/google-cloud-sdk/bin/bq
   SK=/Users/joey/.claude/skills/check-drafts-experiment-results
   for f in 01_drafts_by_arm 02_per_user_arm 03_by_model_actually_used; do
     sed "s/EXPERIMENT_FLAG/$FLAG/g" $SK/sql/$f.sql > $f.run.sql
     $BQ query --project_id=fyxer-ai-analytics --use_legacy_sql=false --location=EU \
       --max_rows=100000 --format=csv < $f.run.sql > $f.csv
   done
   python3 $SK/cluster_test.py 02_per_user_arm.csv
   ```

   Output holds only counts, never email content. Don't print user ids.

3. **Check the arms first.** `01` should show drafts in about the planned ratio (for `draft-model-mv-1`: 2:1:1:1:1). If an arm is far off, say so before reading any result.

4. **Read the result.**
   - **Main metric:** `rate_of_sent` is `draft_used` true over drafts the user sent. `rate_of_tagged` divides by all tagged drafts, so an arm whose drafts nobody sends can't look better. Report both.
   - **Test:** `cluster_test.py` gives each arm's difference from control in percentage points, a confidence interval and p-value corrected for the number of comparisons (alpha 0.05 divided by the test arms). Say which differences survive the correction.
   - **Edit distance:** the Levenshtein columns (lower is better). Read it beside `draft_used`, not instead of it.

5. **Say what the data can bear.** Report the latest `sent_at` and the date range. Drafts are often sent hours after they are written, so read a day after it ends. One weekday detects about 1.8pp on `draft_used`; the +0.79pp seen in the earlier gpt-6-luna test needs about five weekdays. Fridays run at about 82% of a mid-week day and weekends at about 12%.

6. **Flag fallbacks.** In `03`, a test-arm draft written by another model (the fine-tune after a failure, or base gpt-4.1-mini after a context-length error) keeps its arm label, so arm effects are slightly diluted. Report the share per arm. About 1% of test-arm drafts fell back in the first hour.

## Report format

British English, no em dashes, under 250 words plus one table. Verdict first (does any arm beat or trail control after correction, and is there enough data?), then the table (arm, drafts, sent, `draft_used` rate, difference vs control in pp, corrected CI, p, mean Levenshtein), then the caveats.

## Data notes

- `prod_dbt_models.dim_email_messages` has the `draft_used` boolean and joins to the draft on `available_draft_id = system_created_draft_id`. It is the same definition as `COALESCE(draft_acceptance_score >= 0.5, CASE WHEN cosine_distance IS NOT NULL THEN (1 - LEAST(cosine_distance / 0.2, 1)) >= 0.5 END, FALSE)`.
- The arm lives in `prod_dbt_intermediate.int_firestore__system_created_draft.experiment_variates` (JSON), and the model that wrote the draft in `metadata.modelUsedName`.
- `fct_gb_draft_quality` also has `draft_used`, but only by user, so it can't split per-draft arms.
- Why cluster by user: one user's drafts fall in several arms, and users differ a lot in how often they use drafts (the earlier test measured about 19% of the variation coming from who the user was). The script keeps the within-user link between arms, so the standard errors are not too small.
- A draft's arm is fixed by its draft id, and a regenerated draft keeps its first arm. User-requested drafts, drafts from moving an email to To Respond, first-sync drafts and refreshes carry no arm, so they are not in these results.
- If a query fails with "Not found: Dataset", the project is wrong: use `fyxer-ai-analytics`, not `fxyer-ai`.
