/* IndexedDB access layer for WarungKasir Pro. */
(() => {
  "use strict";
  const DB_NAME = "warungkasir-pro";
  const DB_VERSION = 1;
  let connection;

  function openDatabase() {
    if (connection) return connection;
    connection = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains("products")) {
          const products = db.createObjectStore("products", { keyPath: "id" });
          products.createIndex("name", "name", { unique: false });
        }
        if (!db.objectStoreNames.contains("sales")) {
          const sales = db.createObjectStore("sales", { keyPath: "id" });
          sales.createIndex("createdAt", "createdAt", { unique: false });
        }
        if (!db.objectStoreNames.contains("settings")) db.createObjectStore("settings", { keyPath: "key" });
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => { db.close(); connection = null; };
        resolve(db);
      };
      request.onerror = () => reject(request.error || new Error("Database tidak dapat dibuka."));
      request.onblocked = () => reject(new Error("Database sedang digunakan tab lain. Tutup tab aplikasi lain lalu coba kembali."));
    });
    connection.catch(() => { connection = null; });
    return connection;
  }

  function requestResult(request) {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("Operasi database gagal."));
    });
  }

  async function getAll(storeName) {
    const db = await openDatabase();
    const tx = db.transaction(storeName, "readonly");
    const result = await requestResult(tx.objectStore(storeName).getAll());
    await transactionDone(tx);
    return result;
  }

  function transactionDone(tx) {
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error("Transaksi database gagal."));
      tx.onabort = () => reject(tx.error || new Error("Transaksi database dibatalkan."));
    });
  }

  async function put(storeName, value) {
    const db = await openDatabase();
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).put(value);
    await transactionDone(tx);
    return value;
  }

  async function remove(storeName, key) {
    const db = await openDatabase();
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).delete(key);
    await transactionDone(tx);
  }

  async function saveSale(sale) {
    const db = await openDatabase();
    const tx = db.transaction(["products", "sales"], "readwrite");
    const products = tx.objectStore("products");
    const sales = tx.objectStore("sales");
    let validationError = null;
    for (const line of sale.items) {
      const product = await requestResult(products.get(line.productId));
      if (!product) {
        validationError = `Produk "${line.name}" sudah tidak tersedia.`;
        break;
      }
      if (product.stock < line.quantity) {
        validationError = `Stok ${product.name} tersisa ${product.stock} ${product.unit}.`;
        break;
      }
      products.put({ ...product, stock: product.stock - line.quantity });
    }
    if (validationError) {
      tx.abort();
      try { await transactionDone(tx); } catch { /* The validation error is reported below. */ }
      throw new Error(validationError);
    }
    sales.add(sale);
    await transactionDone(tx);
    return sale;
  }

  async function replaceAll(data) {
    const db = await openDatabase();
    const tx = db.transaction(["products", "sales", "settings"], "readwrite");
    for (const storeName of ["products", "sales", "settings"]) tx.objectStore(storeName).clear();
    for (const product of data.products) tx.objectStore("products").put(product);
    for (const sale of data.sales) tx.objectStore("sales").put(sale);
    for (const setting of data.settings) tx.objectStore("settings").put(setting);
    await transactionDone(tx);
  }

  async function clearAll() {
    await replaceAll({ products: [], sales: [], settings: [] });
  }

  window.WarungDB = {
    open: openDatabase,
    getProducts: () => getAll("products"),
    getSales: () => getAll("sales"),
    getSettings: () => getAll("settings"),
    saveProduct: product => put("products", product),
    deleteProduct: id => remove("products", id),
    saveSetting: setting => put("settings", setting),
    saveSale,
    replaceAll,
    clearAll
  };
})();
