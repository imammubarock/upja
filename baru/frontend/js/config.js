/**
 * Konfigurasi Frontend UPJA Tunas Harapan
 * Otomatis menggunakan endpoint /api pada domain aktif (upja.tegalsari.id / *.workers.dev)
 */
window.UPJA_CONFIG = (function () {
  var isHttp = typeof window !== "undefined" &&
    window.location &&
    (window.location.protocol === "https:" || window.location.protocol === "http:");
  return {
    API_BASE_URL: isHttp ? (window.location.origin + "/api") : "",
    APP_TITLE: "UPJA Tunas Harapan"
  };
})();
