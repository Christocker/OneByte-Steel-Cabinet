# Running OneByte Steel Cabinets on the laptop

- `onebyte.service` serves the site on `127.0.0.1:3200`. Only this laptop can reach that address.
- `onebyte-tailscale.service` is a separate Tailscale connection that publishes it. It doesn't touch the ones used by CampusOS, Solis Monitor and Project Kandili.
- Products, stock and photos stay in Supabase, so this copy and the Vercel copy always show the same data. An edit made in either admin page shows on both.

The site is online only while the laptop is on, awake and connected.

## 1. Add the settings

Copy `.env.example` to `.env.local` and fill it in with the same values the Vercel project uses (Vercel → Project → Settings → Environment Variables). Without them the shop would be empty and admin sign-in would not work.

To set or change the admin password, run `deploy/set-admin-password.sh` after installing (step 2). It saves the hash in `.env.local` with every `$` escaped, which Next.js needs, and restarts the site.

`.env.local` is ignored by Git. Never commit it.

## 2. Install

```bash
npm ci
npm run build
cp deploy/*.service ~/.config/systemd/user/
systemctl --user daemon-reload
systemctl --user enable --now onebyte onebyte-tailscale
```

Check that the database is reachable. This should print `{"status":"ok"}`:

```bash
curl http://127.0.0.1:3200/api/health
```

## 3. Publish

Join Tailscale (this prints a link to approve), then publish:

```bash
tailscale --socket=$XDG_RUNTIME_DIR/onebyte-tailscale/tailscaled.sock up --hostname=onebyte
tailscale --socket=$XDG_RUNTIME_DIR/onebyte-tailscale/tailscaled.sock funnel --bg 3200
```

The second command prints the public address.

`SITE_URL` in `.env.local` sets the address used in search results and link previews. Leave it out while the Vercel site is the main one, so Google doesn't see two competing copies. Set it to the laptop's address, then rebuild, only if the laptop becomes the main site.

## After changing the code or `.env.local`

```bash
systemctl --user stop onebyte && npm run build && systemctl --user start onebyte
```

## Logs

```bash
journalctl --user -u onebyte -n 50
```

## Take it offline

```bash
systemctl --user disable --now onebyte onebyte-tailscale
```
