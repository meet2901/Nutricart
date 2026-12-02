# NutriCart AI — Backend Engineering Rules

1. **One Module at a Time:**
   - Build strictly **ONE** requested backend module, route group, or service per step.
   - Do not scaffold unrelated future models, Mongoose schemas, or endpoints prematurely.

2. **Repository Abstraction (`/server/repositories/`):**
   - Keep all database/storage calls abstracted inside `/server/repositories/` as `async` functions.
   - Routes and services must never access raw arrays or database drivers directly, so MongoDB/Mongoose can replace the in-memory store cleanly in Portion 3.

3. **Mandatory Live HTTP Verification:**
   - After every backend step, start the Express server and run a live Node HTTP verification script covering all newly added endpoints before finishing.
