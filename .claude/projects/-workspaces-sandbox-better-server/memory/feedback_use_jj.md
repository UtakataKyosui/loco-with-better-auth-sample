---
name: Use jj for version control
description: This project uses jj (Jujutsu) for version control, not git commands
type: feedback
---

Always use `jj` commands instead of `git` for version control operations in this project.

**Why:** User explicitly corrected git usage and requested jj.

**How to apply:** When committing, staging, or any VCS operation — use `jj describe`, `jj new`, `jj commit`, etc. instead of `git add`, `git commit`, etc.
