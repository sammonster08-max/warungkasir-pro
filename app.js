(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const state = { products: [], sales: [], settings: {}, cart: new Map(), activeSale: null, toastTimer: null, installPrompt: null };
  const DEFAULT_SETTINGS = { storeName: "WarungKasir Pro", storeAddress: "", storePhone: "", paperWidth: "58", defaultMinStock: 3 };
  const formatter = new Intl.NumberFormat("id-ID");
  const rupiah = value => `Rp${formatter.format(Math.round(Number(value) || 0))}`;
  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  const dateParts = date => Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(date).filter(part => part.type !== "literal").map(part => [part.type, part.value]));
  const wibDate = date => {
    const part = dateParts(date);
    return `${part.year}-${part.month}-${part.day}`;
  };
  const formatDate = date => new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta", day: "2-digit", month: "2-digit", year: "numeric"
  }).format(date);
  const formatDateTime = date => new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta", day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
  }).format(date);
  const getSetting = (key, fallback) => state.settings[key] ?? fallback;
  const getMinStock = product => Number.isFinite(Number(product.minStock))
    ? Number(product.minStock) : Number(getSetting("defaultMinStock", DEFAULT_SETTINGS.defaultMinStock));

  function toast(message) {
    const element = $("toast");
    element.textContent = message;
    element.style.display = "block";
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => { element.style.display = "none"; }, 3200);
  }

  function showPage(page) {
    document.querySelectorAll(".page").forEach(section => section.classList.toggle("active", section.id === page));
    document.querySelectorAll(".tab").forEach(tab => tab.classList.toggle("active", tab.dataset.page === page));
    if (page === "cashier") renderChoices();
    if (page === "products") renderProducts();
    if (page === "reports") renderReports();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function refresh() {
    [state.products, state.sales] = await Promise.all([WarungDB.getProducts(), WarungDB.getSales()]);
    state.settings = Object.fromEntries((await WarungDB.getSettings()).map(item => [item.key, item.value]));
    renderAll();
  }

  function renderAll() {
    $("today").textContent = `${new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta", weekday: "long", day: "numeric", month: "long", year: "numeric"
    }).format(new Date())} • WIB`;
    $("headerStoreName").textContent = getSetting("storeName", DEFAULT_SETTINGS.storeName);
    renderDashboard();
    renderChoices();
    renderCart();
    renderProducts();
    renderReports();
    fillSettings();
  }

  function saleProfit(sale) {
    const margin = sale.items.reduce((sum, item) => sum + (item.price - item.cost) * item.quantity, 0);
    return margin - Number(sale.discount || 0);
  }

  function renderDashboard() {
    const today = wibDate(new Date());
    const sales = state.sales.filter(sale => sale.wibDate === today);
    $("salesToday").textContent = rupiah(sales.reduce((sum, sale) => sum + sale.total, 0));
    $("countToday").textContent = formatter.format(sales.length);
    $("profitToday").textContent = rupiah(sales.reduce((sum, sale) => sum + saleProfit(sale), 0));
    $("productCount").textContent = formatter.format(state.products.length);
    const lowStock = state.products.filter(product => product.stock <= getMinStock(product)).sort((a, b) => a.stock - b.stock);
    $("lowStockList").innerHTML = lowStock.length ? lowStock.map(product =>
      `<div class="product-row"><span><strong>${escapeHtml(product.name)}</strong><small>${escapeHtml(product.code || product.category || "Tanpa kode")}</small></span><strong class="stock-warning">${formatter.format(product.stock)} ${escapeHtml(product.unit)}</strong></div>`
    ).join("") : '<div class="empty">Semua stok masih mencukupi.</div>';
  }

  function renderChoices() {
    const query = $("productSearch").value.trim().toLocaleLowerCase("id");
    const products = state.products.filter(product => product.name.toLocaleLowerCase("id").includes(query)
      || String(product.code || "").toLocaleLowerCase("id").includes(query))
      .sort((a, b) => a.name.localeCompare(b.name, "id")).slice(0, 40);
    $("productChoices").innerHTML = products.length ? products.map(product =>
      `<div class="choice"><span><strong>${escapeHtml(product.name)}</strong><small>${rupiah(product.sellPrice)} / ${escapeHtml(product.unit)} · Stok ${formatter.format(product.stock)}</small></span><button class="secondary" type="button" data-add="${escapeHtml(product.id)}" ${product.stock <= 0 ? "disabled" : ""}>Tambah</button></div>`
    ).join("") : '<div class="empty">Produk tidak ditemukan. Tambahkan produk melalui menu Produk.</div>';
  }

  function cartTotals() {
    const subtotal = [...state.cart.values()].reduce((sum, line) => sum + line.product.sellPrice * line.quantity, 0);
    const discount = Math.min(subtotal, Math.max(0, Math.floor(Number($("discount").value) || 0)));
    return { subtotal, discount, total: subtotal - discount };
  }

  function renderCart() {
    $("cartList").innerHTML = state.cart.size ? [...state.cart.values()].map(({ product, quantity }) =>
      `<div class="cart-row"><span><strong>${escapeHtml(product.name)}</strong><small>${rupiah(product.sellPrice)} × ${quantity} = ${rupiah(product.sellPrice * quantity)}</small></span><span class="qty"><button type="button" aria-label="Kurangi" data-qty="${escapeHtml(product.id)}" data-delta="-1">−</button><b>${quantity}</b><button type="button" aria-label="Tambah" data-qty="${escapeHtml(product.id)}" data-delta="1">＋</button></span></div>`
    ).join("") : '<div class="empty">Belum ada barang di keranjang.</div>';
    const totals = cartTotals();
    $("cartSubtotal").textContent = rupiah(totals.subtotal);
    $("cartTotal").textContent = rupiah(totals.total);
    const received = Number($("cashReceived").value) || 0;
    $("change").textContent = rupiah(Math.max(0, received - totals.total));
  }

  function renderProducts() {
    const query = $("manageSearch").value.trim().toLocaleLowerCase("id");
    const products = state.products.filter(product =>
      [product.name, product.code, product.category].some(value => String(value || "").toLocaleLowerCase("id").includes(query)))
      .sort((a, b) => a.name.localeCompare(b.name, "id"));
    $("productTable").innerHTML = products.length ? products.map(product =>
      `<div class="product-row"><span><strong>${escapeHtml(product.name)}</strong><small>${escapeHtml(product.code || "Tanpa kode")} · ${escapeHtml(product.category || "Tanpa kategori")} · Beli ${rupiah(product.buyPrice)} / Jual ${rupiah(product.sellPrice)} · Min ${getMinStock(product)}</small><small class="${product.stock <= getMinStock(product) ? "stock-warning" : ""}">Stok: ${formatter.format(product.stock)} ${escapeHtml(product.unit)}</small></span><span class="product-actions"><button class="secondary" type="button" data-edit="${escapeHtml(product.id)}">Edit</button><button class="danger" type="button" data-delete="${escapeHtml(product.id)}">Hapus</button></span></div>`
    ).join("") : '<div class="empty">Belum ada produk yang cocok.</div>';
  }

  function periodStart(period) {
    const today = wibDate(new Date());
    if (period === "day") return today;
    const [year, month, day] = today.split("-").map(Number);
    if (period === "month") return `${year}-${String(month).padStart(2, "0")}-01`;
    const date = new Date(Date.UTC(year, month - 1, day - 6));
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
  }

  function selectedPeriodSales() {
    const start = periodStart($("reportPeriod").value);
    const end = wibDate(new Date());
    return state.sales.filter(sale => sale.wibDate >= start && sale.wibDate <= end);
  }

  function renderReports() {
    if (!$("reportPeriod")) return;
    const periodSales = selectedPeriodSales();
    $("allSales").textContent = rupiah(periodSales.reduce((sum, sale) => sum + sale.total, 0));
    $("allProfit").textContent = rupiah(periodSales.reduce((sum, sale) => sum + saleProfit(sale), 0));
    $("allCount").textContent = formatter.format(periodSales.length);
    const best = new Map();
    periodSales.forEach(sale => sale.items.forEach(item => best.set(item.name, (best.get(item.name) || 0) + item.quantity)));
    const leader = [...best.entries()].sort((a, b) => b[1] - a[1])[0];
    $("bestSeller").textContent = leader ? `${leader[0]} (${formatter.format(leader[1])})` : "—";

    const query = $("historySearch").value.trim().toLocaleLowerCase("id");
    const sales = [...state.sales].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).filter(sale =>
      [sale.id, sale.wibDate, sale.wibDate.split("-").reverse().join("/"), sale.customerName]
        .some(value => String(value || "").toLocaleLowerCase("id").includes(query)));
    $("salesHistory").innerHTML = sales.length ? sales.map(sale =>
      `<div class="sale-row"><strong>${escapeHtml(sale.number)}</strong><small>${escapeHtml(formatDateTime(new Date(sale.createdAt)))} WIB · ${sale.items.length} jenis barang · ${escapeHtml(sale.paymentMethod)}</small><div class="sale-actions"><b>${rupiah(sale.total)}</b><button class="secondary" type="button" data-detail="${escapeHtml(sale.id)}">Rincian</button><button class="secondary" type="button" data-print="${escapeHtml(sale.id)}">Cetak struk</button></div></div>`
    ).join("") : '<div class="empty">Belum ada transaksi yang cocok.</div>';
  }

  function fillSettings() {
    $("storeName").value = getSetting("storeName", DEFAULT_SETTINGS.storeName);
    $("storeAddress").value = getSetting("storeAddress", "");
    $("storePhone").value = getSetting("storePhone", "");
    $("paperWidth").value = getSetting("paperWidth", DEFAULT_SETTINGS.paperWidth);
    $("defaultMinStock").value = getSetting("defaultMinStock", DEFAULT_SETTINGS.defaultMinStock);
  }

  function resetProductForm() {
    $("pId").value = "";
    $("pName").value = $("pCode").value = $("pCategory").value = "";
    $("pBuy").value = $("pSell").value = $("pStock").value = "";
    $("pMin").value = getSetting("defaultMinStock", DEFAULT_SETTINGS.defaultMinStock);
    $("productFormTitle").textContent = "Tambah Produk";
    $("saveProduct").textContent = "Simpan Produk";
    $("cancelEdit").classList.add("hidden");
  }

  function editProduct(id) {
    const product = state.products.find(item => item.id === id);
    if (!product) return;
    $("pId").value = product.id;
    $("pName").value = product.name;
    $("pCode").value = product.code || "";
    $("pCategory").value = product.category || "";
    $("pUnit").value = product.unit || "pcs";
    $("pBuy").value = product.buyPrice;
    $("pSell").value = product.sellPrice;
    $("pStock").value = product.stock;
    $("pMin").value = getMinStock(product);
    $("productFormTitle").textContent = "Edit Produk";
    $("saveProduct").textContent = "Simpan Perubahan";
    $("cancelEdit").classList.remove("hidden");
    $("pName").focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveProduct() {
    const name = $("pName").value.trim();
    const code = $("pCode").value.trim();
    const numbers = ["pBuy", "pSell", "pStock", "pMin"].map(id => Number($(id).value));
    if (!name) return toast("Nama barang wajib diisi.");
    if (numbers.some(value => !Number.isFinite(value) || value < 0 || !Number.isInteger(value))) return toast("Harga, stok, dan batas minimum harus berupa bilangan bulat 0 atau lebih.");
    const [buyPrice, sellPrice, stock, minStock] = numbers;
    const id = $("pId").value || crypto.randomUUID();
    if (code && state.products.some(item => item.code && item.code.toLocaleLowerCase("id") === code.toLocaleLowerCase("id") && item.id !== id)) {
      return toast("Kode barang tersebut sudah digunakan.");
    }
    const previous = state.products.find(item => item.id === id);
    const product = {
      id, name, code, category: $("pCategory").value.trim(), unit: $("pUnit").value,
      buyPrice, sellPrice, stock, minStock, createdAt: previous?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    await WarungDB.saveProduct(product);
    resetProductForm();
    await refresh();
    toast("Produk berhasil disimpan.");
  }

  function addToCart(id) {
    const product = state.products.find(item => item.id === id);
    if (!product) return toast("Produk tidak ditemukan.");
    const current = state.cart.get(id)?.quantity || 0;
    if (current >= product.stock) return toast(`Stok ${product.name} tidak mencukupi.`);
    state.cart.set(id, { product, quantity: current + 1 });
    renderCart();
  }

  function updatePaymentFields() {
    const cash = $("paymentMethod").value === "Tunai";
    $("cashFields").classList.toggle("hidden", !cash);
    $("paymentNote").classList.toggle("hidden", cash);
    if (!cash) {
      $("paymentNote").textContent = $("paymentMethod").value === "Utang"
        ? "Pembayaran dicatat sebagai utang; pelunasan belum dikelola aplikasi."
        : "Metode dicatat saja; pembayaran tidak diverifikasi otomatis.";
    }
    renderCart();
  }

  async function completeSale() {
    if (!state.cart.size) return toast("Keranjang masih kosong.");
    const totals = cartTotals();
    const paymentMethod = $("paymentMethod").value;
    const received = paymentMethod === "Tunai" ? Math.floor(Number($("cashReceived").value) || 0) : (paymentMethod === "Utang" ? 0 : totals.total);
    if (paymentMethod === "Tunai" && received < totals.total) return toast("Uang diterima belum mencukupi.");
    const now = new Date();
    const date = wibDate(now).replaceAll("-", "");
    const sameDayCount = state.sales.filter(sale => sale.wibDate === wibDate(now)).length;
    const sale = {
      id: crypto.randomUUID(),
      number: `WK-${date}-${String(sameDayCount + 1).padStart(4, "0")}`,
      createdAt: now.toISOString(), wibDate: wibDate(now),
      customerName: $("customerName").value.trim(),
      items: [...state.cart.values()].map(({ product, quantity }) => ({
        productId: product.id, name: product.name, unit: product.unit, quantity,
        price: product.sellPrice, cost: product.buyPrice, subtotal: product.sellPrice * quantity
      })),
      subtotal: totals.subtotal, discount: totals.discount, total: totals.total,
      paymentMethod, amountReceived: received, change: paymentMethod === "Tunai" ? received - totals.total : 0
    };
    $("completeSale").disabled = true;
    try {
      await WarungDB.saveSale(sale);
      state.cart.clear();
      $("discount").value = "0";
      $("cashReceived").value = "";
      $("customerName").value = "";
      await refresh();
      toast(`Transaksi ${sale.number} berhasil disimpan.`);
      openSale(sale.id);
    } finally {
      $("completeSale").disabled = false;
    }
  }

  function openSale(id) {
    const sale = state.sales.find(item => item.id === id);
    if (!sale) return toast("Transaksi tidak ditemukan.");
    state.activeSale = sale;
    $("dialogTitle").textContent = `Transaksi ${sale.number}`;
    $("saleDetail").innerHTML = saleDetailHtml(sale);
    $("saleDialog").showModal();
  }

  function saleDetailHtml(sale) {
    return `<p class="detail-meta">${escapeHtml(formatDateTime(new Date(sale.createdAt)))} WIB · ${escapeHtml(sale.paymentMethod)}${sale.customerName ? ` · ${escapeHtml(sale.customerName)}` : ""}</p>`
      + sale.items.map(item => `<div class="detail-line"><span>${escapeHtml(item.name)}<br><small>${item.quantity} ${escapeHtml(item.unit)} × ${rupiah(item.price)}</small></span><strong>${rupiah(item.subtotal)}</strong></div>`).join("")
      + `<div class="detail-line"><span>Subtotal</span><strong>${rupiah(sale.subtotal)}</strong></div>`
      + `<div class="detail-line"><span>Diskon</span><strong>− ${rupiah(sale.discount)}</strong></div>`
      + `<div class="detail-line"><strong>Total</strong><strong>${rupiah(sale.total)}</strong></div>`
      + `<div class="detail-line"><span>Uang diterima</span><strong>${rupiah(sale.amountReceived)}</strong></div>`
      + `<div class="detail-line"><span>Kembalian</span><strong>${rupiah(sale.change)}</strong></div>`;
  }

  function printSale(sale) {
    const width = getSetting("paperWidth", DEFAULT_SETTINGS.paperWidth) === "80" ? "80mm" : "58mm";
    const store = escapeHtml(getSetting("storeName", DEFAULT_SETTINGS.storeName));
    const address = escapeHtml(getSetting("storeAddress", ""));
    const phone = escapeHtml(getSetting("storePhone", ""));
    const itemMarkup = sale.items.map(item => `<div class="item"><div>${escapeHtml(item.name)}</div><div class="row"><span>${item.quantity} x ${rupiah(item.price)}</span><span>${rupiah(item.subtotal)}</span></div></div>`).join("");
    const receipt = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>${escapeHtml(sale.number)}</title><style>
      @page{size:${width} auto;margin:3mm}*{box-sizing:border-box}body{width:100%;margin:0;color:#000;font:12px/1.35 monospace}
      h1{font-size:16px;text-align:center;margin:0 0 3px}p{text-align:center;margin:2px 0}.meta{margin:8px 0;border-top:1px dashed #000;border-bottom:1px dashed #000;padding:5px 0}
      .item{padding:4px 0;border-bottom:1px dotted #777}.row{display:flex;justify-content:space-between;gap:8px}
      .totals{margin-top:5px}.grand{font-weight:bold;font-size:14px}.footer{text-align:center;margin-top:12px}
      @media screen{body{max-width:${width};margin:12px auto;padding:8px}}
    </style></head><body><h1>${store}</h1>${address ? `<p>${address}</p>` : ""}${phone ? `<p>${phone}</p>` : ""}
      <div class="meta">No: ${escapeHtml(sale.number)}<br>${escapeHtml(formatDateTime(new Date(sale.createdAt)))} WIB<br>Kasir: —</div>${itemMarkup}
      <div class="totals"><div class="row"><span>Subtotal</span><span>${rupiah(sale.subtotal)}</span></div><div class="row"><span>Diskon</span><span>− ${rupiah(sale.discount)}</span></div>
      <div class="row grand"><span>TOTAL</span><span>${rupiah(sale.total)}</span></div><div class="row"><span>Metode</span><span>${escapeHtml(sale.paymentMethod)}</span></div>
      <div class="row"><span>Diterima</span><span>${rupiah(sale.amountReceived)}</span></div><div class="row"><span>Kembalian</span><span>${rupiah(sale.change)}</span></div></div>
      <p class="footer">Terima kasih telah berbelanja</p><script>window.onload=()=>window.print();window.onafterprint=()=>window.close();</script></body></html>`;
    const printWindow = window.open("", "_blank");
    if (!printWindow) return toast("Popup cetak diblokir. Izinkan popup untuk aplikasi ini lalu coba lagi.");
    printWindow.document.open();
    printWindow.document.write(receipt);
    printWindow.document.close();
  }

  function receiptText(sale) {
    const width = getSetting("paperWidth", DEFAULT_SETTINGS.paperWidth) === "80" ? 48 : 32;
    const center = value => value.length >= width ? value : " ".repeat(Math.floor((width - value.length) / 2)) + value;
    const line = "-".repeat(width);
    const money = value => `Rp${formatter.format(Math.round(Number(value) || 0))}`;
    const rows = [
      center(getSetting("storeName", DEFAULT_SETTINGS.storeName)),
      center(getSetting("storeAddress", "")),
      center(getSetting("storePhone", "")),
      line,
      `No: ${sale.number}`,
      `${formatDateTime(new Date(sale.createdAt))} WIB`,
      sale.customerName ? `Pelanggan: ${sale.customerName}` : "",
      line
    ];
    sale.items.forEach(item => {
      rows.push(item.name);
      rows.push(`${item.quantity} ${item.unit} x ${money(item.price)}${" ".repeat(Math.max(1, width - `${item.quantity} ${item.unit} x ${money(item.price)}${money(item.subtotal)}`.length))}${money(item.subtotal)}`);
    });
    rows.push(line, `Subtotal${" ".repeat(Math.max(1, width - `Subtotal${money(sale.subtotal)}`.length))}${money(sale.subtotal)}`, `Diskon${" ".repeat(Math.max(1, width - `Diskon${money(sale.discount)}`.length))}${money(sale.discount)}`, `TOTAL${" ".repeat(Math.max(1, width - `TOTAL${money(sale.total)}`.length))}${money(sale.total)}`, `Metode: ${sale.paymentMethod}`, `Diterima${" ".repeat(Math.max(1, width - `Diterima${money(sale.amountReceived)}`.length))}${money(sale.amountReceived)}`, `Kembalian${" ".repeat(Math.max(1, width - `Kembalian${money(sale.change)}`.length))}${money(sale.change)}`, "", center("Terima kasih"), center("telah berbelanja"), "", "");
    return rows.filter(Boolean).join("\n");
  }

  async function shareSale(sale) {
    const text = receiptText(sale);
    if (navigator.share) {
      try {
        await navigator.share({ title: `Struk ${sale.number}`, text });
        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }
    downloadFile(`struk-${sale.number}.txt`, text, "text/plain;charset=utf-8");
    toast("Struk disimpan sebagai teks. Pilih aplikasi pencetak melalui bagikan file atau RawBT.");
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = filename; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function backup() {
    const data = {
      app: "WarungKasir Pro", version: 1, exportedAt: new Date().toISOString(),
      products: state.products, sales: state.sales,
      settings: Object.entries(state.settings).map(([key, value]) => ({ key, value }))
    };
    downloadFile(`warungkasir-backup-${wibDate(new Date())}.json`, JSON.stringify(data, null, 2), "application/json");
    toast("File backup berhasil dibuat.");
  }

  function validBackup(data) {
    if (!data || data.app !== "WarungKasir Pro" || !Array.isArray(data.products) || !Array.isArray(data.sales) || !Array.isArray(data.settings)) {
      throw new Error("Struktur file backup tidak dikenali.");
    }
    for (const product of data.products) {
      if (!product.id || !product.name || !Number.isFinite(Number(product.stock)) || Number(product.stock) < 0
        || !Number.isFinite(Number(product.buyPrice)) || !Number.isFinite(Number(product.sellPrice))) {
        throw new Error("Data produk pada backup tidak valid.");
      }
    }
    for (const sale of data.sales) {
      if (!sale.id || !sale.number || !sale.createdAt || !Array.isArray(sale.items) || !Number.isFinite(sale.total)) throw new Error("Data transaksi pada backup tidak valid.");
    }
    for (const setting of data.settings) {
      if (typeof setting.key !== "string" || !("value" in setting)) throw new Error("Data pengaturan pada backup tidak valid.");
    }
  }

  async function restore(file) {
    let data;
    try {
      data = JSON.parse(await file.text());
      validBackup(data);
    } catch (error) {
      toast(error.message || "File backup tidak dapat dibaca.");
      return;
    }
    if (!window.confirm(`Pulihkan ${data.products.length} produk dan ${data.sales.length} transaksi? Data lokal saat ini akan diganti.`)) return;
    await WarungDB.replaceAll(data);
    state.cart.clear();
    await refresh();
    toast("Data berhasil dipulihkan.");
  }

  function exportCsv() {
    const sales = selectedPeriodSales();
    const rows = [["Nomor", "Tanggal WIB", "Metode", "Nama pelanggan", "Nama barang", "Jumlah", "Satuan", "Harga satuan", "Subtotal barang", "Diskon transaksi", "Total transaksi", "Estimasi laba kotor"]];
    sales.sort((a, b) => a.createdAt.localeCompare(b.createdAt)).forEach(sale => sale.items.forEach((item, index) => rows.push([
      sale.number, formatDateTime(new Date(sale.createdAt)), sale.paymentMethod, sale.customerName || "",
      item.name, item.quantity, item.unit, item.price, item.subtotal, index === 0 ? sale.discount : 0,
      index === 0 ? sale.total : 0, index === 0 ? saleProfit(sale) : 0
    ])));
    const csv = rows.map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\r\n");
    downloadFile(`laporan-warungkasir-${wibDate(new Date())}.csv`, `\uFEFF${csv}`, "text/csv;charset=utf-8");
    toast("Laporan CSV berhasil diekspor.");
  }

  async function saveSettings() {
    const minStock = Number($("defaultMinStock").value);
    if (!Number.isInteger(minStock) || minStock < 0) return toast("Batas stok minimum harus bilangan bulat 0 atau lebih.");
    const settings = {
      storeName: $("storeName").value.trim() || DEFAULT_SETTINGS.storeName,
      storeAddress: $("storeAddress").value.trim(),
      storePhone: $("storePhone").value.trim(),
      paperWidth: $("paperWidth").value,
      defaultMinStock: minStock
    };
    await Promise.all(Object.entries(settings).map(([key, value]) => WarungDB.saveSetting({ key, value })));
    await refresh();
    toast("Pengaturan berhasil disimpan.");
  }

  function bindEvents() {
    document.querySelectorAll(".tab").forEach(button => button.addEventListener("click", () => showPage(button.dataset.page)));
    document.querySelectorAll("[data-goto]").forEach(button => button.addEventListener("click", () => showPage(button.dataset.goto)));
    $("productSearch").addEventListener("input", renderChoices);
    $("productSearch").addEventListener("keydown", event => {
      if (event.key !== "Enter") return;
      const code = $("productSearch").value.trim().toLocaleLowerCase("id");
      if (!code) return;
      const exact = state.products.find(product => String(product.code || "").toLocaleLowerCase("id") === code);
      if (exact) {
        event.preventDefault();
        addToCart(exact.id);
        $("productSearch").value = "";
        renderChoices();
      }
    });
    $("manageSearch").addEventListener("input", renderProducts);
    $("historySearch").addEventListener("input", renderReports);
    $("reportPeriod").addEventListener("change", renderReports);
    $("discount").addEventListener("input", renderCart);
    $("cashReceived").addEventListener("input", renderCart);
    $("paymentMethod").addEventListener("change", updatePaymentFields);
    $("saveProduct").addEventListener("click", () => saveProduct().catch(error => toast(error.message)));
    $("cancelEdit").addEventListener("click", resetProductForm);
    $("completeSale").addEventListener("click", () => completeSale().catch(error => toast(error.message)));
    $("saveSettings").addEventListener("click", () => saveSettings().catch(error => toast(error.message)));
    $("backupBtn").addEventListener("click", () => backup().catch(error => toast(error.message)));
    $("exportCsv").addEventListener("click", exportCsv);
    $("restoreBtn").addEventListener("click", () => $("restoreFile").click());
    $("restoreFile").addEventListener("change", event => {
      const file = event.target.files[0];
      if (file) restore(file).catch(error => toast(error.message));
      event.target.value = "";
    });
    $("clearBtn").addEventListener("click", async () => {
      if (!window.confirm("Hapus semua produk, transaksi, dan pengaturan di perangkat ini? Tindakan ini tidak dapat dibatalkan.")) return;
      try {
        await WarungDB.clearAll();
        state.cart.clear();
        resetProductForm();
        await refresh();
        toast("Semua data lokal telah dihapus.");
      } catch (error) { toast(error.message); }
    });
    $("closeDialog").addEventListener("click", () => $("saleDialog").close());
    $("saleDialog").addEventListener("click", event => { if (event.target === $("saleDialog")) $("saleDialog").close(); });
    $("printSale").addEventListener("click", () => { if (state.activeSale) printSale(state.activeSale); });
    $("shareSale").addEventListener("click", () => {
      if (state.activeSale) shareSale(state.activeSale).catch(error => toast(error.message));
    });
    $("installApp").addEventListener("click", async () => {
      if (!state.installPrompt) return;
      state.installPrompt.prompt();
      await state.installPrompt.userChoice;
      state.installPrompt = null;
      $("installApp").classList.add("hidden");
    });
    window.addEventListener("beforeinstallprompt", event => {
      event.preventDefault();
      state.installPrompt = event;
      $("installApp").classList.remove("hidden");
    });
    window.addEventListener("appinstalled", () => {
      state.installPrompt = null;
      $("installApp").classList.add("hidden");
      toast("WarungKasir Pro berhasil dipasang.");
    });
    document.body.addEventListener("click", async event => {
      const target = event.target.closest("button");
      if (!target) return;
      if (target.dataset.add) addToCart(target.dataset.add);
      if (target.dataset.qty) {
        const line = state.cart.get(target.dataset.qty);
        const quantity = line.quantity + Number(target.dataset.delta);
        if (quantity <= 0) state.cart.delete(target.dataset.qty);
        else if (quantity <= line.product.stock) line.quantity = quantity;
        else toast(`Stok ${line.product.name} tidak mencukupi.`);
        renderCart();
      }
      if (target.dataset.edit) editProduct(target.dataset.edit);
      if (target.dataset.delete) {
        const product = state.products.find(item => item.id === target.dataset.delete);
        if (product && window.confirm(`Hapus produk "${product.name}"? Riwayat transaksi tidak akan dihapus.`)) {
          try { await WarungDB.deleteProduct(product.id); await refresh(); toast("Produk berhasil dihapus."); }
          catch (error) { toast(error.message); }
        }
      }
      if (target.dataset.detail) openSale(target.dataset.detail);
      if (target.dataset.print) {
        const sale = state.sales.find(item => item.id === target.dataset.print);
        if (sale) printSale(sale);
      }
    });
  }

  async function init() {
    bindEvents();
    updatePaymentFields();
    try {
      await WarungDB.open();
      await refresh();
      if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
        navigator.serviceWorker.register("./service-worker.js").catch(error => console.error("Service worker gagal didaftarkan:", error));
      }
    } catch (error) {
      console.error(error);
      toast(`Penyimpanan lokal gagal dibuka: ${error.message}`);
    }
  }

  init();
})();
