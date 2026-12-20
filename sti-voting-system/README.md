# Voting System (clean build)

Open `index.html` through a local web server (e.g. `python -m http.server`) – data is stored in the browser's IndexedDB.

- First admin sign-in: `admin` / `admin123` (change it in Activity & Settings).
- Start order: Voter Management → Manage courses → Positions → Elections → Partylist & Candidates → Voter Management (add voters) → Elections (Activate).
- Voter ZIP CODE (6 digits, leading zeros kept) is generated on registration; it is the voter's initial password. Stored hashed (PBKDF2) for login and as the assigned ZIP CODE field for admin export.
- Activity & Settings → "Reset all system data" wipes all records (keeps the admin account).

## Added
- **Admin password is saved to disk** (`data/admin.json`, salted hash only) by the StiVoting server, so it survives browser data being cleared. Start the site with `run-voting-system.bat` (or `dotnet run`).
- **Starter data (loaded once on first open):** 115 students in 3 blocks (courses `BSIT-A`, `BSIT-B`, `BSIT-C`), plus positions, 2 partylists, a draft "Student Council Election" and randomly generated candidates. Voter Logins are placeholders (`02000` + block digit + number) and each voter's ZIP CODE credential is random – see Voter Management → export.
