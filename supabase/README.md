# Supabase setup
1. Create a project. Run `migrations/001_schema.sql` then `002_seed.sql` in the SQL editor (or `supabase db push`).
2. Create the first admin: register on the site, then in SQL: `insert into user_roles(user_id, role) select id,'super_admin' from auth.users where email='YOU@x.com';`
3. Secrets (NEVER in frontend): `supabase secrets set ZARINPAL_MERCHANT_ID=<uuid> SITE_URL=https://your-domain` for online payment, and `SNAPPPAY_BASE_URL SNAPPPAY_CLIENT_ID SNAPPPAY_CLIENT_SECRET SNAPPPAY_USERNAME SNAPPPAY_PASSWORD` for SnappPay (IP whitelist required by SnappPay ops).
4. Deploy: `supabase functions deploy payment-request` and `supabase functions deploy payment-verify --no-verify-jwt`
5. Frontend env: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY (anon key only).
6. Gateway sandbox/active switch: admin panel > تنظیمات > درگاه پرداخت (stored in site_settings.gateway_config; keys stay in secrets).
7. Backups: enable Supabase daily backups/PITR (Pro plan) and export `pg_dump` weekly.
Money: integer Toman everywhere; ×10 only inside functions/_shared/gateway.ts.
