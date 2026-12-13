# Agent instructions

## 1. After every successful change, commit and push

Do this after each completed change, without waiting to be asked:

1. **Check it.** In each part you changed (`backend`, `frontend` or both), run:

   ```bash
   npm run typecheck
   npm test
   npm run build
   ```

   Changes to documentation only do not need these checks.
2. **If anything fails, do not push.** Fix it and run the checks again. If you cannot fix it,
   stop and report the error.
3. **Review what will be committed.** Run `git status` and `git diff`. Stage only the files that
   belong to this change, by name.
4. **Commit** with a clear message (see section 3).
5. **Push** with `git push origin main`.
6. **Confirm** with `git status -sb` that the branch matches `origin/main`, then report the commit
   and the check results.

If the push is rejected, run `git pull --rebase origin main`, repeat the checks and push again.
If there are conflicts you cannot safely resolve, stop and ask.

### Never

- Force-push, or rewrite commits that are already pushed.
- Skip, delete or weaken a test to make the checks pass.
- Commit `.env` files, passwords, tokens or personal information. This repository is public.

## 2. Write the test first

For new behaviour and bug fixes:

1. **Red:** write a test, run it, see it fail for the right reason, and commit it.
2. **Green:** write the least code that passes, and commit it.
3. **Refactor:** tidy up with the tests still passing, and commit separately if anything changed.

Commit the red step locally, and push it together with the green step, so that the latest commit
on GitHub always passes.

## 3. Commit messages

- Use `feat:`, `fix:`, `test:`, `refactor:`, `docs:` or `chore:`, with `(frontend)` where it
  applies. End test-first commits with `(red)` or `(green)`.
- Keep each commit to one change.
- Name the AI tool as co-author in a `Co-Authored-By:` trailer on every AI-assisted commit.

## 4. Code

- **Backend:** routes handle HTTP, services hold the business rules, repositories hold the SQL.
- **Database:** use parameterised SQL. Add a new migration instead of editing an existing one.
- **Bookings:** keep the row locks in booking and cancellation. They prevent overselling and
  returning seats twice.
- **Tests:** backend tests need PostgreSQL running, and use only the database named in
  `TEST_DATABASE_URL`.
- **Documentation:** update `README.md` when setup, the API or a business rule changes.
- Leave the "Reflection" section of `README.md` for the author to write.
- Do not edit or summarise the chat history in `prompts/`.
