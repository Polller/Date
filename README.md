# Date invitation site

The invitation is a static page with Vercel serverless API routes. Confirmed dates are saved in Supabase; the private dashboard is available at `/admin`.

## Deploy to Vercel

1. Create a Supabase project.
2. In the Supabase SQL Editor, run the contents of [`supabase/schema.sql`](./supabase/schema.sql).
3. From this folder, run `npx vercel` and follow the prompts to create/link a Vercel project. You can also deploy from a Git repository containing these files. Choose **Other** as the framework preset and leave the build command empty. Vercel serves the static pages and deploys the functions in `api/`.
4. In Vercel project settings, add these environment variables for the Production environment:

   - `SUPABASE_URL` — the project URL from Supabase.
   - `SUPABASE_SERVICE_ROLE_KEY` — the Supabase secret/service-role key. It is only read by server functions; never put it in a browser file or share it publicly.
   - `ADMIN_PASSWORD` — a private password of at least 16 characters.
   - `ADMIN_SESSION_SECRET` — a random secret of at least 32 characters. Generate one with Node.js:

     ```powershell
     node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
     ```

5. Run `npx vercel --prod` from this folder after adding the variables. Send her the site’s main URL. Open `https://your-site.vercel.app/admin` yourself and sign in with `ADMIN_PASSWORD`.

The dashboard checks for new responses every 15 seconds. It shows the latest confirmed date; confirming a different date later replaces the previous choice. Admin sessions expire after 8 hours, and five incorrect password attempts from the same IP trigger a 15-minute lockout.

The Supabase service-role key and admin settings must stay in Vercel environment variables. Do not commit them to this folder. Opening `index.html` directly from disk will not submit a response; use the deployed Vercel URL for submissions. For local testing, run `vercel env pull .env.local` and then `vercel dev`; `.env.local` is ignored by Git and must never be committed.
