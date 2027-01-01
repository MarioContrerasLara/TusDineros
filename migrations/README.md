# Migrations

Numbered SQL files for the database, applied in order before each deployment.

- Never edit one that is already on `main`. Add a new one.
- Take the next number. If another pull request with that number is merged first, rename yours to the next one. A test checks this.
- The previous version of the app must keep working after it: add first, remove in a later version.
- No real data. Every environment runs the same files.