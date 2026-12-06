# Backend: accounts, cloud saves, leaderboard

FRACTURE has no server of its own. The browser talks straight to Supabase Postgres through a small set of functions, using the project's publishable key. That key is meant to be public.

## Security model

- Player data lives in the `fracture` schema, which the Supabase REST API does not expose. The tables also have row level security on with no policies.
- The only things the public key can call are the `public.fracture_*` functions in [`db/schema.sql`](../db/schema.sql). They are `SECURITY DEFINER` with a fixed `search_path`, and each one validates its own input.
- Passwords are hashed with bcrypt (pgcrypto, cost 10) and never leave the database.
- A session token is 32 random bytes. Only its SHA-256 hash is stored, and it expires after 60 days. The browser keeps the token in localStorage.
- Failed logins are rate limited per name (8 in 10 minutes) and per IP (30 in 10 minutes). New names are limited to 6 per IP an hour.
- Saves are capped at about 200 KB. Leaderboard values are self-reported and clamped, so treat the board as an honour system.

## Functions

| Function | Arguments | Returns |
|---|---|---|
| `fracture_register` | `p_name`, `p_pass` | `{ token, name }` |
| `fracture_login` | `p_name`, `p_pass` | `{ token, name, save }` |
| `fracture_logout` | `p_token` | `{ ok }` |
| `fracture_get_save` | `p_token` | `{ save, save_at }` |
| `fracture_put_save` | `p_token`, `p_save` | `{ ok, save_at }` |
| `fracture_submit_run` | `p_token`, `p_run` | `{ ok }` |
| `fracture_leaderboard` | `p_by` (`peak` or `depth`) | `[{ name, best_peak, best_depth, wins }]` |

Errors come back as HTTP 400 with a readable `message`, which the game shows as it is.

## Running your own backend

1. Create a Supabase project and run `db/schema.sql` in its SQL editor.
2. Put the project URL and publishable key in `NET_CONFIG` at the top of `js/net.js`.

To play with no backend at all, set `NET_CONFIG.url` to an empty string. Saves then stay in the browser.
