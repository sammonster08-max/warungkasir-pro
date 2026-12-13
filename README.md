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

## Mengunduh APK Android gratis

Setiap push ke branch `main` membangun APK Android gratis melalui GitHub Actions dan menerbitkan versi terbaru di [GitHub Releases](https://github.com/sammonster08-max/warungkasir-pro/releases/tag/android-latest). Buka tautan tersebut dari HP Android, unduh `warungkasir-pro.apk`, lalu buka file untuk memasangnya. Jika diminta, izinkan instalasi aplikasi dari browser atau aplikasi berkas yang digunakan.

APK ini dibangun sebagai aplikasi Android lokal dan menyimpan data di perangkat, sama seperti versi PWA. Build otomatis menggunakan tanda tangan debug tanpa biaya atau keystore rahasia. Karena kunci debug CI dapat berubah antar-build, versi baru mungkin mengharuskan aplikasi lama dihapus sebelum memasang pembaruan; ekspor backup JSON terlebih dahulu agar data tidak hilang. Aplikasi belum diuji pada perangkat Android fisik.

## Data, transaksi, dan waktu

- Produk, transaksi, dan pengaturan disimpan pada IndexedDB di browser/perangkat ini. Tidak ada sinkronisasi antarperangkat.
- Backup JSON dapat diunduh melalui tombol **Backup** atau dipulihkan dari menu **Lainnya**. Pemulihan mengganti seluruh data lokal yang ada.
- Transaksi menyimpan ISO timestamp serta tanggal transaksi untuk zona `Asia/Jakarta`. Riwayat dan struk menampilkan WIB. Akurasi tetap mengikuti jam perangkat.
- Transfer dan QRIS hanya dicatat sebagai metode pembayaran; aplikasi tidak memverifikasi pembayaran. Utang tercatat sebagai transaksi, tetapi pelunasan/piutang belum dikelola.
- Perkiraan laba adalah margin kotor barang dikurangi diskon transaksi; biaya operasional tidak dihitung.
- Hapus data browser, uninstall, atau kerusakan perangkat dapat menghilangkan data lokal. Buat backup rutin dan simpan salinannya di tempat aman.

## Cetak struk thermal

Pilih lebar 58 mm atau 80 mm pada menu **Lainnya**, lalu gunakan **Cetak struk** dari riwayat atau rincian transaksi. Aplikasi membuka dialog cetak browser dengan format kertas yang dipilih. Pada Android, pilih printer/layanan cetak yang tersedia.

Koneksi Bluetooth langsung belum diimplementasikan atau diuji. Tombol **Bagikan via WhatsApp** membuka menu berbagi Android jika tersedia sehingga WhatsApp dapat dipilih; jika tidak, aplikasi membuka WhatsApp melalui tautan berbagi dengan teks struk yang sudah terisi. Kompatibilitas cetak tetap bergantung pada HP, browser, layanan cetak, dan printer; aplikasi ini tidak menjanjikan koneksi Bluetooth langsung.

## Pemakaian harian

Tambahkan barang di menu **Produk**. Stok barang yang masuk diperbarui melalui edit produk. Pada menu **Kasir**, cari dan tambahkan barang, atur jumlah/diskon, pilih metode pembayaran, lalu simpan transaksi. Produk akan berkurang otomatis saat transaksi berhasil disimpan.
