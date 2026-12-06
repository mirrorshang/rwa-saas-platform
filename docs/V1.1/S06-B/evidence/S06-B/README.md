# S06-B evidence index

Final evidence: browser-session.json, browser-validation.json, checks.json, vm-checks.json, source-build-evidence-sha256.json and worktree-status.json.
The browser has 85 logged steps plus one close command. Production services are NOT VERIFIED.

Current screenshot IDs are the snapshot commands in browser-commands.json. S06B-02 is an earlier development capture before the final confirmation and is not used as PASS evidence. DEV-01 shows the preview defect discovered during development. browser-development-attempt-* and attempt-* retain earlier attempts, including failures; they do not replace final evidence.

private-chrome-profile/ is private, ignored and not committed. It is not required for reproducing the scripted run.

Test fixture preparation is explicit in the isolated test console. Normal and transfer settlement fixtures contain only valid prior obligations/payments; actual registry settlement, Token disposal and completion were clicked in formal Issuer UI. Browser storage reads are evidence only.

Actual console noise is retained. HTTP errors are favicon.png 404; failed external font requests result from the local host CSP.

worktree-status.json was captured before the documentation commit; its S06-B untracked-documents entry is a capture-time fact, not the final delivery state. Final clean status is verified after the handoff commit and reported in the final reply. Raw tool *.txt files intentionally preserve diagnostic whitespace; the scoped attributes exclude only those raw logs from whitespace lint.
