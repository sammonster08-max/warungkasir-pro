# WarungKasir Pro

Aplikasi kasir offline-first untuk warung sembako, dibuat dengan HTML, CSS, JavaScript, IndexedDB, dan Service Worker. Tidak menggunakan layanan berbayar serta tidak mengirim data transaksi ke server.

## Fitur

- Dashboard penjualan, transaksi, perkiraan laba kotor, jumlah produk, dan stok menipis.
- Pengelolaan produk, kode/barcode, kategori, harga beli/jual, stok, satuan, dan batas stok.
- Pencarian kode/barcode dan penambahan cepat dengan Enter pada menu Kasir.
- Tombol instal PWA yang muncul ketika Chrome atau browser Android mendukung pemasangan aplikasi.
- Kasir dengan keranjang, diskon transaksi, metode tunai/transfer/QRIS/utang, serta hitung kembalian.
- Riwayat transaksi, detail, pencarian tanggal/nomor transaksi, dan cetak ulang.
- Laporan hari ini, 7 hari terakhir, bulan ini, estimasi laba, produk terlaris, dan ekspor CSV.
- Profil toko, pilihan kertas 58/80 mm, backup dan pemulihan JSON.
- PWA yang menyimpan shell aplikasi untuk penggunaan offline setelah cache awal berhasil.

## Menerbitkan PWA dengan GitHub Pages

1. Unggah seluruh isi direktori proyek ke repository GitHub (bukan direktori luarnya) pada branch `main`.
2. Pada repository, buka **Settings → Pages** dan ubah **Build and deployment → Source** menjadi **GitHub Actions**.
3. Jalankan workflow **Deploy WarungKasir Pro to GitHub Pages** (otomatis berjalan saat ada push ke `main`). Tunggu sampai job deployment berhasil.
4. Buka URL Pages yang ditampilkan pada hasil workflow. URL harus memakai HTTPS.
5. Buka URL di Chrome Android ketika online setidaknya sekali agar aplikasi dan cache awal dimuat. Dari menu Chrome, pilih **Tambahkan ke layar utama** atau **Instal aplikasi**.

Alternatif untuk uji lokal: jalankan server web lokal dan akses dari `localhost`; membuka `index.html` sebagai `file://` tidak mendukung instalasi PWA/offline.

## Mengemas APK dengan PWABuilder

File PWA yang dibutuhkan (`manifest.json`, Service Worker, ikon 192/512, halaman HTTPS) sudah disiapkan. GitHub Actions di `.github/workflows/deploy-pages.yml` menerbitkan situs statis ke GitHub Pages agar memiliki URL HTTPS untuk PWABuilder.

1. Terbitkan aplikasi mengikuti langkah di atas dan salin URL HTTPS-nya.
2. Buka [PWABuilder](https://www.pwabuilder.com/), masukkan URL, lalu jalankan pemeriksaan.
3. Pilih **Package for stores → Android** dan ikuti isian/petunjuk PWABuilder untuk menghasilkan APK/AAB.
4. Simpan file signing key/keystore dengan aman dan buat cadangan. Jangan commit keystore atau password-nya ke repository; signing key yang sama diperlukan untuk pembaruan aplikasi.
5. Uji APK pada perangkat sasaran. Proyek ini belum menghasilkan atau menguji APK di perangkat nyata.

PWABuilder membuat paket Android berdasarkan URL aplikasi, jadi file APK tidak dapat dibuat sebelum URL GitHub Pages tersedia. Untuk pengalaman Trusted Web Activity layar penuh, verifikasi Digital Asset Links mungkin memerlukan file `/.well-known/assetlinks.json` dengan package name dan SHA-256 fingerprint sertifikat signing yang dipakai. Nilai tersebut harus diambil dari paket/keystore aktual; jangan menerbitkan file contoh dengan placeholder atau memakai fingerprint yang keliru.

## Data, transaksi, dan waktu

- Produk, transaksi, dan pengaturan disimpan pada IndexedDB di browser/perangkat ini. Tidak ada sinkronisasi antarperangkat.
- Backup JSON dapat diunduh melalui tombol **Backup** atau dipulihkan dari menu **Lainnya**. Pemulihan mengganti seluruh data lokal yang ada.
- Transaksi menyimpan ISO timestamp serta tanggal transaksi untuk zona `Asia/Jakarta`. Riwayat dan struk menampilkan WIB. Akurasi tetap mengikuti jam perangkat.
- Transfer dan QRIS hanya dicatat sebagai metode pembayaran; aplikasi tidak memverifikasi pembayaran. Utang tercatat sebagai transaksi, tetapi pelunasan/piutang belum dikelola.
- Perkiraan laba adalah margin kotor barang dikurangi diskon transaksi; biaya operasional tidak dihitung.
- Hapus data browser, uninstall, atau kerusakan perangkat dapat menghilangkan data lokal. Buat backup rutin dan simpan salinannya di tempat aman.

## Cetak struk thermal

Pilih lebar 58 mm atau 80 mm pada menu **Lainnya**, lalu gunakan **Cetak struk** dari riwayat atau rincian transaksi. Aplikasi membuka dialog cetak browser dengan format kertas yang dipilih. Pada Android, pilih printer/layanan cetak yang tersedia.

Koneksi Bluetooth langsung belum diimplementasikan atau diuji. Tombol **Bagikan ke aplikasi cetak** menyediakan teks struk melalui Web Share atau unduhan teks. Pada Android, pilih RawBT atau layanan pencetak lain yang mendukung teks sebagai penerima. Kompatibilitas aktual bergantung pada HP, browser, layanan cetak, dan printer; aplikasi ini tidak menjanjikan koneksi Bluetooth langsung.

## Pemakaian harian

Tambahkan barang di menu **Produk**. Stok barang yang masuk diperbarui melalui edit produk. Pada menu **Kasir**, cari dan tambahkan barang, atur jumlah/diskon, pilih metode pembayaran, lalu simpan transaksi. Produk akan berkurang otomatis saat transaksi berhasil disimpan.
