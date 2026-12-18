# PlateauRadar

Hevy Labs entry (Best Insight). Connect Hevy (read-only OAuth scopes
`read-workout`, `read-exercise`), get one honest answer per lift:
progressing or plateaued, and what to change next. Estimated 1RM trend
(Epley), 3-week plateau detection, weekly hard-set volume vs
MEV/MAV/MRV landmarks. Analysis runs in the browser; the OAuth client
secret lives only in the token-exchange worker environment, never in
this repo. Demo mode uses synthetic data, labelled as such.

Tests: `node test.js` (7/7).
