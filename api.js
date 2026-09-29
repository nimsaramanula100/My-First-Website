(() => {
    const configuredUrl = String(window.SINGHARAJA_API_URL || "").trim();
    const defaultUrl = window.location.protocol === "file:" || window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
        ? "http://localhost:3000"
        : window.location.origin;
    const apiBase = `${(configuredUrl || defaultUrl).replace(/\/$/, "")}/api`;

    async function request(path, options = {}) {
        let response;
        try {
            response = await fetch(`${apiBase}${path}`, {
                ...options,
                headers: { "Content-Type": "application/json", ...options.headers }
            });
        } catch {
            throw new Error("The store API is unavailable. Check the backend deployment and API URL.");
        }
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.error || `Store request failed (${response.status}).`);
        return payload;
    }

    window.SingharajaAPI = {
        getProducts: () => request("/products"),
        createOrder: order => request("/orders", { method: "POST", body: JSON.stringify(order) }),
        getOrder: id => request(`/orders/${encodeURIComponent(id)}`)
    };
})();