# Oyen & Buih · Splash Legends V4

[Main online](https://oyen-buih-v4.dibawah-naun-2398.chatgpt.site/)

Pilih potret dan litar dalam lobi. Mula Lumba dan Piala Ombak menggunakan tiga lawan komputer. Dalam Online pilih nama samaran, kemudian cipta bilik atau masukkan kod tujuh aksara hos. Dua hingga empat pemain dari profil pelayar berlainan boleh berlumba. Hos tekan Mula Lumba selepas semua masuk. Jika pelumba pilihan diambil, permainan memilih pelumba lain. Lumba online tidak boleh dijeda. Bilik tamat selepas 15 minit. Pastikan game kekal di depan.

Solo Ranking dan bilik kawan menggunakan peraturan sama. Setiap litar menyimpan satu masa terbaik untuk setiap profil pelayar. Ranking memaparkan 50 masa terpantas. Nama samaran dan masa adalah awam. Gunakan nama rekaan. Permainan ini menggunakan profil tetamu, bukan akaun merentas peranti. Memadam data pelayar memutuskan pautan ke profil lama. Rekod lama kekal di pelayan. Bilik luput dibersihkan apabila bilik baharu dicipta.

Kedai memberi 100 syiling permulaan dan 25 setiap perlumbaan selesai. Skin, syiling dan XP disimpan setempat. Pembelian terus memasang skin. Tiada wang sebenar atau kelebihan kelajuan.

A/D untuk belok, W untuk lompat, Space untuk turbo. Tahan S sambil membelok dan lepas untuk boost. Tiga bintang mengaktifkan Mod Panik apabila Turbo ditekan. Tekan Tahap untuk memilih grafik ringan. Telefon menyokong butang sentuh.

## Development

From the oyen-buih-v4 directory, use Node.js 24, Python 3.10+ and Bash. No package installation needed.

- Run npm run dev for the local server on port 4173. Open http://localhost:4173 in two separate browser profiles. Use HTTPS for remote clients.
- Run npm run build then npm test and npm run validate. The build creates index.html and a single ES module with the server and embedded game. The local database is local.sqlite and is ignored by Git.
- Opening the built index.html directly runs offline. The online buttons open the hosted game. A static GitHub Pages deployment alone cannot host the API.
- For a separate Cloudflare deployment bind DB to D1, apply drizzle/0000_ocean.sql once, and deploy dist/server/index.js as a Worker. Change liveURL in client/main.mjs before building if the domain changes. The local build uses .openai/hosting.json only for Sites packaging. Without it create a local placeholder containing {} or run python3 build.py and use worker/index.js directly.
- client/race.mjs contains deterministic physics. The server replays validated inputs in 60 Hz steps, bounded by server time. Positions are exchanged by HTTP polling and interpolated. There is no racer-to-racer contact or matchmaking. This guest game is for informal races. Guest names are not verified. Local cosmetics can be edited by the player.
- Artwork and character models belong to this project. Third party notices for Three.js and Fredoka are in client/.
