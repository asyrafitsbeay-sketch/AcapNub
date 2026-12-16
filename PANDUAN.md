# Pendekar Fourier

[Main online](https://pendekar-fourier.dibawah-naun-2398.chatgpt.site/)

Permainan matematik tentang siri Fourier, persamaan haba, gelombang dan Laplace. Terdapat tujuh lawan dengan pilihan Bahasa Melayu, English dan 中文.

## Terbitkan melalui GitHub Pages

Untuk kekalkan ranking dan bilik multiplayer yang sedia ada, anda hanya perlukan **index.html**. GitHub Pages mengarahkan pemain ke pelayan permainan asal, termasuk apabila pautan mempunyai kod bilik seperti `#bilik-ab12`. Alamat dalam pelayar akan bertukar ke domain permainan.

1. Buka repositori GitHub anda. Untuk projek baharu, pilih nama seperti `pendekar-fourier`.
2. Muat naik `index.html` ke folder paling atas dalam branch `main`. Jika hendak menyimpan kod penuh juga, ekstrak ZIP dan muat naik kandungannya sambil mengekalkan struktur folder. Pastikan `index.html` berada di sebelah `README.md`.
3. Klik **Commit changes**. Buka **Settings → Pages**.
4. Dalam **Build and deployment**, pilih **Deploy from a branch**. Pilih **main**, kemudian **/(root)** dan klik **Save**.
5. Selepas GitHub selesai menerbitkan laman, buka pautan yang dipaparkan dalam **Pages**. Kongsi pautan laman tersebut dengan pemain.

Jika branch utama anda menggunakan nama lain, pilih branch yang mengandungi `index.html`. Jika anda hanya mahu menyimpan kod di GitHub, langkah 1 dan 2 diikuti dengan **Commit changes** sudah memadai.

## Cara skor disimpan

| Cara bermain | Lokasi data |
| --- | --- |
| Pautan GitHub Pages biasa | Pelayan permainan asal. Profil kekal terikat pada pelayar dan domain asal. |
| Buka fail HTML terus atau tambah `?solo=1` pada pautan Pages | Rekod solo tersimpan dalam pelayar jika storan tersedia. Mata ini tidak masuk ke ranking global. |
| Jalankan `npm run dev` | Pangkalan data sementara dalam memori. Data ujian hilang apabila pelayan ujian ditutup. |
| Terbitkan Worker sendiri | Pangkalan data D1 anda sendiri. Ranking baharu bermula kosong. |

Papan ranking online menyemak kemas kini setiap lima saat semasa skrin ranking dibuka. Jumlah mata ialah hasil tambah skor terbaik bagi setiap lawan. Pemain muncul selepas tamat perlawanan dan menerima kedudukan selepas menang. Untuk bermain bersama, pilih **Main Bersama → Bilik → Cipta Bilik** dan kongsi kod, pautan atau QR.

## Main pada komputer sendiri

- Untuk bermain solo tanpa internet, buka `index.html`.
- Untuk bermain di pelayan awam, buka `Play-Online.html`.
- Untuk mengurus ranking sendiri, pasang Node.js 24 dan buka `Start-Windows.cmd` atau jalankan `node start.mjs` dalam folder projek. Pangkalan data kekal di `~/.pendekar-fourier/game.sqlite`.
- Untuk bermain pada rangkaian Wi-Fi peribadi yang sama, jalankan `node start.mjs --lan` dan buka alamat yang dipaparkan pada setiap peranti. Gunakan rangkaian yang dipercayai sahaja. Jangan dedahkan pelayan tempatan ke internet.

## Uji kod pada komputer

Gunakan Node.js 24 dengan npm. Buka terminal dalam folder yang mengandungi `package.json`. Kod permainan menggunakan modul terbina dalam Node.js.

```sh
npm test
npm run dev
```

Buka [http://127.0.0.1:5173/](http://127.0.0.1:5173/). Gunakan dua profil pelayar berasingan untuk menguji dua identiti pemain. Tekan **Ctrl+C** untuk menghentikan pelayan.

## Terbitkan pelayan sendiri jika diperlukan

GitHub Pages menghidangkan fail statik. Untuk menggunakan salinan kod yang telah diubah dengan ranking dan multiplayer sendiri, jalankan Worker dan sambungkannya ke Cloudflare D1. Langkah ini pilihan untuk pengguna pautan asal.

1. Log masuk ke akaun Cloudflare dan cipta pangkalan data D1 baharu. Jalankan arahan dari folder projek.

   ```sh
   npm run build
   npx wrangler@4 login
   npx wrangler@4 d1 create pendekar-fourier-db
   ```

2. Salin `wrangler.example.jsonc` sebagai `wrangler.jsonc` dan gantikan `GANTI_DENGAN_ID_D1_ANDA` dengan nilai `database_id` yang diterima. Kekalkan nama binding `DB`. Jika perlu, tukar nama Worker kepada nama unik dalam akaun anda.
3. Gunakan skema ini sekali untuk pangkalan data baharu yang kosong, kemudian terbitkan Worker.

   ```sh
   npx wrangler@4 d1 execute pendekar-fourier-db --remote --file=./drizzle/0001_fourier.sql
   npx wrangler@4 deploy
   ```

4. Semak pautan HTTPS yang diberikan oleh Wrangler. Buka **Ranking** dan cuba cipta bilik. Untuk mengarahkan GitHub Pages ke pelayan baharu, tukar nilai `url` dalam `game-url.json` kepada URL HTTPS Worker yang berakhir dengan `/`. Jalankan `npm test`, kemudian commit `game-url.json` dan `index.html` yang dijana.
5. Selepas mengubah kod permainan, jalankan `npm test` dan terbitkan semula Worker anda dengan `npx wrangler@4 deploy`. Perubahan di repositori GitHub sahaja tidak mengemas kini pelayan asal.

## Susunan kod

| Fail atau folder | Kegunaan |
| --- | --- |
| `index.html` | Fail siap guna untuk Pages dan mod solo tempatan. Dijana semula oleh `npm run build`. |
| `web/game.html` | Sumber permainan 3D, soalan, animasi, bunyi dan antara muka. |
| `web/online.js` dan `web/online.css` | Profil, penyegerakan keputusan, papan ranking dan lobi. |
| `web/static.js` | Rekod tempatan untuk mod solo. |
| `worker/index.js` | Templat pelayan untuk pengiraan skor dan bilik. Binaan lengkap dihasilkan dalam `dist/server/index.js`. |
| `drizzle/0001_fourier.sql` | Skema jadual pemain, perlawanan dan ahli bilik. |
| `scripts/` dan `test/` | Binaan, pelayan ujian, ujian skor dan semakan pautan. |

Pakej ini mengandungi kod dan skema pangkalan data sahaja. Data pemain sebenar, token akses dan kelayakan pelayan tidak disertakan. Gunakan nama samaran untuk ranking awam. Profil tetamu bergantung pada storan pelayar. Membersihkan data laman atau menggunakan peranti lain boleh menghasilkan profil baharu.

## Rujukan

- [Tetapan sumber GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [Panduan Cloudflare D1 untuk Workers](https://developers.cloudflare.com/d1/get-started/)
- Pengekod QR menggunakan kod daripada `qrcode-terminal`. Lesen dan notis asal terdapat dalam `web/qr/`.
