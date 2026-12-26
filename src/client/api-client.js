"use strict";

class GameApiClient {
  constructor(baseUrl, getAccessToken) {
    if (!baseUrl || typeof getAccessToken !== "function") {
      throw new TypeError("GameApiClient requer baseUrl e getAccessToken.");
    }
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.getAccessToken = getAccessToken;
  }

  async request(path, options) {
    const requestOptions = options || {};
    const token = this.getAccessToken();
    const headers = new Headers(requestOptions.headers || {});
    if (token) headers.set("authorization", "Bearer " + token);
    if (requestOptions.body && !headers.has("content-type")) {
      headers.set("content-type", "application/json");
    }
    const response = await fetch(this.baseUrl + path, {
      ...requestOptions,
      headers,
    });
    const text = await response.text();
    let data = null;
    if (text) {
      try { data = JSON.parse(text); }
      catch { throw new Error("A API retornou uma resposta inválida."); }
    }
    if (!response.ok) {
      const message = data && data.message ? data.message : "Falha na comunicação com a API.";
      const error = new Error(message);
      error.status = response.status;
      error.code = data && data.error ? data.error : "API_ERROR";
      throw error;
    }
    return data;
  }

  health() {
    return this.request("/health");
  }

  claimOfflineProgress() {
    return this.request("/api/v1/idle/claim", {
      method: "POST",
      body: "{}",
    });
  }

  fuse(targetInstanceId, catalystInstanceId, idempotencyKey) {
    return this.request("/api/v1/forge/fuse", {
      method: "POST",
      body: JSON.stringify({ targetInstanceId, catalystInstanceId, idempotencyKey }),
    });
  }

  createEscrow(input) {
    return this.request("/api/v1/market/escrows", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  purchaseEscrow(escrowId, idempotencyKey) {
    return this.request("/api/v1/market/escrows/" + encodeURIComponent(escrowId) + "/purchase", {
      method: "POST",
      body: JSON.stringify({ idempotencyKey }),
    });
  }

  craft(recipeId, quantity, idempotencyKey) {
    return this.request("/api/v1/crafting/craft", {
      method: "POST",
      body: JSON.stringify({ recipeId, quantity, idempotencyKey }),
    });
  }

  redeemSeasonalCode(code, idempotencyKey) {
    return this.request("/api/v1/seasonal/codes/redeem", {
      method: "POST",
      body: JSON.stringify({ code, idempotencyKey }),
    });
  }
}

if (typeof window !== "undefined") window.GameApiClient = GameApiClient;
if (typeof globalThis !== "undefined") globalThis.GameApiClient = GameApiClient;
