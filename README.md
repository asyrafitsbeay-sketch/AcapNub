# Pendekar Fourier

A mathematics game with seven opponents covering Fourier series, the heat and wave equations, and Laplace's equation. Choose Malay, English or Chinese on the title screen.

**Extract the entire folder first.** Open `index.html` to play solo or `Play-Online.html` to join the [existing public game](https://pendekar-fourier.dibawah-naun-2398.chatgpt.site/). For Malay instructions, see [PANDUAN.md](PANDUAN.md).

## Choose how to play

| Entry point | What runs | Where records go |
| --- | --- | --- |
| `index.html` opened from disk | Standalone solo game, including all seven opponents | Local browser storage, if enabled |
| `Play-Online.html` | Existing public game with multiplayer rooms and ranking | Existing public server |
| `Start-Windows.cmd`, `sh start.sh`, or `node start.mjs` | Your own game server with solo, rooms and a leaderboard | SQLite on your computer |
| `npm run dev` | Temporary server for development | Memory only, cleared when the process stops |

The package contains the game code, 3D graphics and sound generators, question bank, interface translations, QR encoder, database schema, server build, launchers and tests. The standalone and self-hosted versions use system fonts and do not download game assets. The public game requires internet access. Each server has separate profiles and rankings. No player records or deployment credentials are bundled.

## Start your own server

Use [Node.js 24](https://nodejs.org/). The Node runtime itself is separate. The game uses built-in modules, so it works without downloading npm packages.

- On Windows, double-click `Start-Windows.cmd`.
- On macOS or Linux, run `sh start.sh` from the extracted folder.
- To run without opening a browser automatically, use `node start.mjs`. The default address is [http://127.0.0.1:5173/](http://127.0.0.1:5173/). If this port is busy, try `node start.mjs --port 5174`.

Keep the terminal open while playing and press **Ctrl+C** to stop. The launcher uses the included build. If the build is missing, it rebuilds it from the source.

### Friends on the same Wi-Fi

1. On the host computer, run `node start.mjs --lan` in the extracted folder.
2. Open the printed **Game URL** on every device. Use the same address on the host so the QR code and invite link work for guests.
3. Choose **Play Together → Room → Create Room**. Share the four-character code, invite link or QR. The host starts the round once everyone has joined.

LAN mode uses plain HTTP on the first private IPv4 adapter. Use it only on a trusted network. Keep the local server off the public internet. If the network isolates devices or the host lacks a private IPv4 adapter, use the public game instead.

### Profiles and backups

The leaderboard refreshes every five seconds while visible. Points are the sum of each player's best winning score against each opponent. A first completed match adds the player to the board. A win earns a numbered position. Use separate browser profiles or devices for different players. Clearing browser storage or changing the hostname or port can create a new player identity.

The first run creates an empty SQLite database in the current user's home directory.

- Windows uses `%USERPROFILE%\.pendekar-fourier\game.sqlite`.
- macOS and Linux use `~/.pendekar-fourier/game.sqlite`.

Stop the server before copying this file for backup. To use another folder, set the environment variable `PF_DATA_DIR` before starting. Keep database files out of public repositories.

## Source and checks

Run the following commands in the folder containing `package.json`.

| Command | Purpose |
| --- | --- |
| `npm start` | Start the persistent server without opening a browser |
| `npm run build` | Regenerate both HTML files and the server bundle after editing the source |
| `npm test` | Rebuild and test rooms, scores, page routing and saved results after a server restart |

The tests use memory and a temporary database. They leave your saved rankings untouched.

| Path | Contents |
| --- | --- |
| `web/game.html` | Source template for the game engine, scenes, graphics, sound, questions and languages |
| `web/static.js` | Browser-only solo records |
| `web/online.js` and `web/online.css` | Player synchronization, rooms and ranking interface |
| `web/qr/` | Bundled QR encoder with original license and notices |
| `worker/index.js` | Server template with result validation and ranking logic |
| `drizzle/0001_fourier.sql` | Schema for players, matches and room members |
| `scripts/` and `test/` | Build tools, server, SQLite adapter and tests |
| `dist/server/index.js` | Ready-to-run server bundle |
| `game-url.json` | Address of the public game for the online launcher and GitHub Pages |
| `wrangler.example.jsonc` | Optional Cloudflare Workers and D1 configuration template |

## GitHub Pages

Keep `index.html` at the top of your publishing folder. On a `github.io` domain, it forwards visitors to the shared public game so that existing rankings and invitations continue to work. Add `?solo=1` to play the standalone version there. On other static hosts, the page starts in solo mode. Changes to this copy do not automatically update the original public game.

For optional hosting with a separate database, follow [the setup guide](PANDUAN.md) and [Cloudflare's D1 guide](https://developers.cloudflare.com/d1/get-started/).

