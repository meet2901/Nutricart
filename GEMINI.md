# NutriCart AI — Engineering & Workflow Rules

1. **One Component at a Time:**
   - Build strictly **ONE** requested component, feature, or step at a time.
   - Do not scaffold unrelated future pages, backend folders, or unrequested abstractions prematurely.

2. **Mandatory Build & Runtime Verification After Every UI Change:**
   - Run `npm run build` inside `/client` after every UI edit to verify zero TypeScript/JSX syntax, Vite bundler, or Tailwind CSS errors.
   - Start the Vite dev server and inspect the live application in a real browser, checking the browser console and network tab to confirm **zero** runtime exceptions, React warnings, bundler errors, or failed network requests.

3. **Code Quality & Design Standards:**
   - Maintain a crisp `emerald` and `slate` color palette across all UI components.
   - Keep components focused, modular, and free of duplicated logic.

4. **Backend Architecture & Verification Rules:**
   - Build strictly **ONE** requested backend module or step at a time.
   - Keep all database/storage calls abstracted inside `/server/repositories/` as `async` functions so MongoDB/Mongoose can replace the in-memory store cleanly in Portion 3 without changing routes or services.
   - Run a live Node HTTP verification script against the Express server after every backend step before finishing.
