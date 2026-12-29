/**
 * Client REST API UPJA Tunas Harapan (Cloudflare Worker -> Google Apps Script)
 * Tetap memiliki fallback otomatis ke google.script.run bila dibuka di Apps Script.
 */
window.UPJA_API = (function () {
  function hasWorkerApi() {
    return Boolean(window.UPJA_CONFIG && window.UPJA_CONFIG.API_BASE_URL);
  }

  function hasGasNative() {
    return typeof google !== "undefined" && google.script && google.script.run;
  }

  async function postWorker(action, payload) {
    var baseUrl = window.UPJA_CONFIG.API_BASE_URL;
    var sep = baseUrl.indexOf("?") === -1 ? "?" : "&";
    var resp = await fetch(baseUrl + sep + "action=" + encodeURIComponent(action), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload || {})
    });
    var text = await resp.text();
    var json = null;
    try {
      json = JSON.parse(text);
    } catch (_) {
      throw new Error("Respons server tidak valid (HTTP " + resp.status + ")");
    }
    if (!json || json.status !== "ok") {
      throw new Error((json && json.message) || "Terjadi kesalahan pada server.");
    }
    return json.data;
  }

  function callGasNative(fnName, arg) {
    return new Promise(function (resolve, reject) {
      var runner = google.script.run
        .withSuccessHandler(resolve)
        .withFailureHandler(reject);
      if (arg === undefined) runner[fnName]();
      else runner[fnName](arg);
    });
  }

  return {
    isRemoteAvailable: function () {
      return hasWorkerApi() || hasGasNative();
    },
    getInitialAppData: function () {
      if (hasWorkerApi()) return postWorker("getInitialAppData", {});
      return callGasNative("getInitialAppData");
    },
    verifyAdminPassword: function (password) {
      if (hasWorkerApi()) return postWorker("verifyAdminPassword", { password: password });
      return callGasNative("verifyAdminPassword", password);
    },
    saveTransaction: function (item) {
      if (hasWorkerApi()) return postWorker("saveTransaction", { item: item });
      return callGasNative("saveTransactionToGAS", item);
    },
    updateTransaction: function (item) {
      if (hasWorkerApi()) return postWorker("updateTransaction", { item: item });
      return callGasNative("updateTransactionInGAS", item);
    },
    deleteTransaction: function (id) {
      if (hasWorkerApi()) return postWorker("deleteTransaction", { id: id });
      return callGasNative("deleteTransactionFromGAS", id);
    },
    saveMasterMachines: function (machines) {
      if (hasWorkerApi()) return postWorker("saveMasterMachines", { machines: machines });
      return callGasNative("saveMasterMachinesToGAS", machines);
    },
    saveMasterCategories: function (categories) {
      if (hasWorkerApi()) return postWorker("saveMasterCategories", { categories: categories });
      return callGasNative("saveMasterCategoriesToGAS", categories);
    },
    saveSettings: function (settings) {
      if (hasWorkerApi()) return postWorker("saveSettings", { settings: settings });
      return callGasNative("saveSettingsToGAS", settings);
    },
    saveLoan: function (item) {
      if (hasWorkerApi()) return postWorker("saveLoan", { item: item });
      return callGasNative("saveLoanToGAS", item);
    },
    updateLoan: function (item) {
      if (hasWorkerApi()) return postWorker("updateLoan", { item: item });
      return callGasNative("updateLoanInGAS", item);
    },
    deleteLoan: function (id) {
      if (hasWorkerApi()) return postWorker("deleteLoan", { id: id });
      return callGasNative("deleteLoanFromGAS", id);
    },
    uploadDocument: function (item) {
      if (hasWorkerApi()) return postWorker("uploadDocument", { item: item });
      return callGasNative("saveDocumentToGAS", item);
    },
    updateDocument: function (item) {
      if (hasWorkerApi()) return postWorker("updateDocument", { item: item });
      return callGasNative("updateDocumentInGAS", item);
    },
    deleteDocument: function (id) {
      if (hasWorkerApi()) return postWorker("deleteDocument", { id: id });
      return callGasNative("deleteDocumentFromGAS", id);
    }
  };
})();
