document.addEventListener("DOMContentLoaded", () => {
    const STORAGE_KEY = "singharaja-cart-v1";
    const DELIVERY_FEE = 5;
    const money = amount => new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD"
    }).format(amount);

    const readCart = () => {
        try {
            const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
            return Array.isArray(stored) ? stored.filter(item => item.id && item.name && item.price > 0 && item.quantity > 0) : [];
        } catch {
            return [];
        }
    };

    let cart = readCart();
    const subtotal = () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const itemCount = () => cart.reduce((sum, item) => sum + item.quantity, 0);
    const saveCart = () => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
        render();
    };

    function updateHeader() {
        document.querySelectorAll("a.cart-link").forEach(link => {
            link.href = "cart.html";
            link.setAttribute("aria-label", `Shopping bag, ${itemCount()} item${itemCount() === 1 ? "" : "s"}`);
            if (!link.querySelector("[data-cart-count], #cart-count")) {
                const badge = document.createElement("b");
                badge.className = "cart-badge";
                badge.dataset.cartCount = "";
                link.append(badge);
            }
            if (!link.querySelector("[data-cart-total], #total-price")) {
                const total = document.createElement("span");
                total.className = "cart-header-total";
                total.dataset.cartTotal = "";
                link.append(total);
            }
        });
        document.querySelectorAll("[data-cart-count], #cart-count").forEach(element => {
            element.textContent = itemCount();
        });
        document.querySelectorAll("#total-price, [data-cart-total]").forEach(element => {
            element.textContent = element.id === "total-price" ? subtotal().toFixed(2) : money(subtotal());
        });
    }

    function renderCartPage() {
        const list = document.getElementById("cart-items");
        if (!list) return;

        list.replaceChildren();
        const empty = document.getElementById("cart-empty");
        const checkoutButton = document.getElementById("checkout-button");
        if (empty) empty.hidden = cart.length > 0;
        if (checkoutButton) checkoutButton.disabled = cart.length === 0;

        cart.forEach(item => {
            const row = document.createElement("article");
            row.className = "cart-row";

            const image = document.createElement("img");
            image.src = item.image;
            image.alt = "";
            image.className = "cart-row-image";

            const details = document.createElement("div");
            details.className = "cart-row-details";
            const name = document.createElement("h2");
            name.textContent = item.name;
            const price = document.createElement("p");
            price.textContent = `${money(item.price)} each`;
            details.append(name, price);

            const quantity = document.createElement("div");
            quantity.className = "quantity-control";
            quantity.setAttribute("aria-label", `Quantity for ${item.name}`);
            const decrease = document.createElement("button");
            decrease.type = "button";
            decrease.dataset.action = "decrease";
            decrease.dataset.id = encodeURIComponent(item.id);
            decrease.setAttribute("aria-label", "Decrease quantity");
            decrease.textContent = "-";
            const quantityValue = document.createElement("span");
            quantityValue.textContent = item.quantity;
            const increase = document.createElement("button");
            increase.type = "button";
            increase.dataset.action = "increase";
            increase.dataset.id = encodeURIComponent(item.id);
            increase.setAttribute("aria-label", "Increase quantity");
            increase.textContent = "+";
            quantity.append(decrease, quantityValue, increase);

            const lineTotal = document.createElement("strong");
            lineTotal.className = "cart-line-total";
            lineTotal.textContent = money(item.price * item.quantity);

            const remove = document.createElement("button");
            remove.type = "button";
            remove.className = "text-button remove-item";
            remove.dataset.action = "remove";
            remove.dataset.id = encodeURIComponent(item.id);
            remove.textContent = "Remove";
            row.append(image, details, quantity, lineTotal, remove);
            list.append(row);
        });

        const currentSubtotal = subtotal();
        const fee = cart.length ? DELIVERY_FEE : 0;
        const subtotalElement = document.getElementById("cart-subtotal");
        const feeElement = document.getElementById("delivery-fee");
        const totalElement = document.getElementById("cart-grand-total");
        if (subtotalElement) subtotalElement.textContent = money(currentSubtotal);
        if (feeElement) feeElement.textContent = money(fee);
        if (totalElement) totalElement.textContent = money(currentSubtotal + fee);
    }

    function render() {
        updateHeader();
        renderCartPage();
    }

    function getProductFromCard(productCard) {
        return {
            id: productCard.dataset.id,
            name: productCard.dataset.name || productCard.querySelector("h2, h3")?.textContent.trim() || "Ceylon Tea",
            price: Number(productCard.dataset.price),
            image: productCard.querySelector("img")?.getAttribute("src") || "company.jpeg"
        };
    }

    function addProduct(product, replaceCart = false) {
        if (replaceCart) cart = [];
        const existing = cart.find(item => item.id === product.id);
        if (existing) {
            existing.quantity += 1;
        } else {
            cart.push({ ...product, quantity: 1 });
        }
        saveCart();
    }

    document.addEventListener("click", event => {
        const addButton = event.target.closest(".add-to-cart");
        const buyButton = event.target.closest(".buy-now");
        const button = addButton || buyButton;
        if (!button) return;
        const productCard = button.closest("[data-id][data-price]");
        if (!productCard) return;
        const product = getProductFromCard(productCard);
        if (!product.id || !Number.isFinite(product.price) || product.price <= 0) return;

        addProduct(product, Boolean(buyButton));
        if (buyButton) {
            if (checkoutDialog) checkoutDialog.showModal();
            else window.location.href = "cart.html?checkout=1";
            return;
        }

        const originalText = button.textContent;
        button.textContent = "Added";
        window.setTimeout(() => { button.textContent = originalText; }, 900);
    });

    async function loadCatalogFromApi() {
        if (!window.SingharajaAPI) return;
        const catalog = document.querySelector("[data-product-catalog]");
        const status = document.querySelector("[data-catalog-status]");
        try {
            const { products } = await window.SingharajaAPI.getProducts();
            document.querySelectorAll(".product-card[data-id]").forEach(card => {
                const product = products.find(item => item.sku === card.dataset.id);
                if (!product) return;
                card.dataset.name = product.name;
                card.dataset.price = product.price;
                const image = card.querySelector(".product-image img");
                if (image) {
                    image.src = product.image;
                    image.alt = product.name;
                }
                const category = card.querySelector(".product-type");
                if (category) category.textContent = `${product.category} · ${product.weight}`;
                const price = card.querySelector(".product-buy strong");
                if (price) price.textContent = money(product.price);
            });
            if (catalog) {
                catalog.replaceChildren(...products.map(product => {
                    const card = document.createElement("article");
                    card.className = "product-card";
                    card.dataset.id = product.sku;
                    card.dataset.name = product.name;
                    card.dataset.price = product.price;
                    const imageWrap = document.createElement("div");
                    imageWrap.className = "product-image";
                    const image = document.createElement("img");
                    image.src = product.image;
                    image.alt = product.name;
                    image.loading = "lazy";
                    imageWrap.append(image);
                    const category = document.createElement("p");
                    category.className = "product-type";
                    category.textContent = `${product.category} · ${product.weight}`;
                    const name = document.createElement("h3");
                    name.textContent = product.name;
                    const controls = document.createElement("div");
                    controls.className = "product-buy product-actions";
                    const price = document.createElement("strong");
                    price.textContent = money(product.price);
                    const add = document.createElement("button");
                    add.type = "button";
                    add.className = "add-to-cart";
                    add.textContent = "Add to bag +";
                    const buy = document.createElement("button");
                    buy.type = "button";
                    buy.className = "buy-now";
                    buy.textContent = "Buy now";
                    controls.append(price, add, buy);
                    card.append(imageWrap, category, name, controls);
                    return card;
                }));
            }
            if (status) status.hidden = true;
        } catch (error) {
            if (status) {
                status.textContent = `${error.message} Set the API URL in api-config.js.`;
                status.hidden = false;
            }
        }
    }

    loadCatalogFromApi();

    document.querySelector("[data-nav-toggle]")?.addEventListener("click", event => {
        const nav = document.getElementById("site-nav");
        const expanded = event.currentTarget.getAttribute("aria-expanded") === "true";
        event.currentTarget.setAttribute("aria-expanded", String(!expanded));
        nav?.classList.toggle("is-open", !expanded);
    });

    document.getElementById("cart-items")?.addEventListener("click", event => {
        const button = event.target.closest("button[data-action]");
        if (!button) return;
        const id = decodeURIComponent(button.dataset.id);
        const item = cart.find(entry => entry.id === id);
        if (button.dataset.action === "remove") {
            cart = cart.filter(entry => entry.id !== id);
        } else if (item && button.dataset.action === "increase") {
            item.quantity += 1;
        } else if (item && button.dataset.action === "decrease") {
            item.quantity -= 1;
            if (item.quantity < 1) cart = cart.filter(entry => entry.id !== id);
        }
        saveCart();
    });

    const checkoutDialog = document.getElementById("checkout-modal");
    const receiptDialog = document.getElementById("receipt-modal");
    const checkoutForm = document.getElementById("checkout-form");
    const cardFields = document.getElementById("card-fields");
    const paymentStatus = document.getElementById("payment-status");

    document.getElementById("checkout-button")?.addEventListener("click", () => {
        if (cart.length) checkoutDialog?.showModal();
    });
    if (new URLSearchParams(window.location.search).get("checkout") === "1" && cart.length) {
        checkoutDialog?.showModal();
    }
    document.querySelectorAll("[data-close-dialog]").forEach(button => {
        button.addEventListener("click", () => button.closest("dialog")?.close());
    });

    document.querySelectorAll("input[name='payment-method']").forEach(input => {
        input.addEventListener("change", () => {
            if (cardFields) {
                cardFields.hidden = input.value !== "card" || !input.checked;
                cardFields.disabled = cardFields.hidden;
            }
        });
    });

    document.getElementById("payment-card-number")?.addEventListener("input", event => {
        const digits = event.target.value.replace(/\D/g, "").slice(0, 16);
        event.target.value = digits.replace(/(.{4})/g, "$1 ").trim();
    });
    document.getElementById("payment-expiry")?.addEventListener("input", event => {
        const digits = event.target.value.replace(/\D/g, "").slice(0, 4);
        event.target.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
    });

    function makeReceipt(order, customer, paymentMethod) {
        const receipt = document.getElementById("receipt-content");
        if (!receipt) return;
        const lines = order.items.map(item => {
            const unitPrice = item.unitPrice ?? item.price;
            const lineTotal = item.lineTotal ?? unitPrice * item.quantity;
            return `<tr><td>${escapeHtml(item.name)}</td><td>${item.quantity}</td><td>${money(unitPrice)}</td><td>${money(lineTotal)}</td></tr>`;
        }).join("");
        receipt.innerHTML = `
            <div class="receipt-brand"><img src="company.jpeg" alt=""><div><strong>SINGHARAJA HERITAGE</strong><span>FINEST CEYLON TEA</span></div></div>
            <p class="receipt-kicker">ORDER CONFIRMATION</p>
            <h2>Thank you for your order.</h2>
            <div class="receipt-meta"><p><span>Order ID</span><strong>${escapeHtml(order.orderId || order.id)}</strong></p><p><span>Date</span><strong>${new Date(order.createdAt).toLocaleString()}</strong></p><p><span>Customer</span><strong>${escapeHtml(customer.name)}</strong></p><p><span>Email</span><strong>${escapeHtml(customer.email)}</strong></p><p><span>Delivery address</span><strong>${escapeHtml(customer.address)}</strong></p><p><span>Payment</span><strong>${paymentMethod}</strong></p><p><span>Payment status</span><strong>${escapeHtml(order.paymentStatus || "paid")}</strong></p></div>
            <table class="receipt-table"><thead><tr><th>Item</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead><tbody>${lines}</tbody></table>
            <div class="receipt-totals"><p><span>Subtotal</span><strong>${money(order.subtotal)}</strong></p><p><span>Delivery</span><strong>${money(order.delivery)}</strong></p><p class="receipt-total"><span>Total paid</span><strong>${money(order.total)}</strong></p></div>
            <p class="receipt-note">A little piece of Ceylon, prepared with care.</p>
        `;
        document.getElementById("download-receipt")?.setAttribute("data-order-id", order.id);
    }

    function escapeHtml(value) {
        return String(value).replace(/[&<>"']/g, character => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
        })[character]);
    }

    checkoutForm?.addEventListener("submit", async event => {
        event.preventDefault();
        if (!checkoutForm.reportValidity() || !cart.length) return;

        const method = checkoutForm.querySelector("input[name='payment-method']:checked")?.value || "card";
        if (method === "card") {
            const number = document.getElementById("payment-card-number").value.replace(/\D/g, "");
            const expiry = document.getElementById("payment-expiry").value;
            const cvv = document.getElementById("payment-cvv").value;
            const expiryMatch = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(expiry);
            const expiryDate = expiryMatch ? new Date(2000 + Number(expiryMatch[2]), Number(expiryMatch[1]), 1) : null;
            const currentMonth = new Date();
            currentMonth.setDate(1);
            currentMonth.setHours(0, 0, 0, 0);
            if (number !== "4242424242424242" || !expiryDate || expiryDate <= currentMonth || !/^\d{3,4}$/.test(cvv)) {
                paymentStatus.textContent = "Use demo card 4242 4242 4242 4242, a future MM/YY expiry and a 3-4 digit security code.";
                paymentStatus.hidden = false;
                return;
            }
        }

        const payButton = document.getElementById("pay-button");
        const customer = Object.fromEntries(new FormData(checkoutForm).entries());
        payButton.disabled = true;
        payButton.textContent = "Processing payment...";
        paymentStatus.hidden = true;
        try {
            const { order: createdOrder } = await window.SingharajaAPI.createOrder({
                customer: { name: customer.name, email: customer.email, address: customer.address },
                items: cart.map(item => ({ id: item.id, quantity: item.quantity })),
                paymentMethod: method
            });
            const { order } = await window.SingharajaAPI.getOrder(createdOrder.orderId);
            const paymentLabel = method === "card" ? "Credit / Debit Card (demo)" : method === "bank" ? "Bank transfer (demo)" : "Cash on delivery";
            makeReceipt(order, order.customer, paymentLabel);
            localStorage.setItem("singharaja-last-order", JSON.stringify(order));
            cart = [];
            saveCart();
            checkoutDialog.close();
            checkoutForm.reset();
            if (cardFields) {
                cardFields.hidden = false;
                cardFields.disabled = false;
            }
            receiptDialog?.showModal();
        } catch (error) {
            paymentStatus.textContent = error.message;
            paymentStatus.hidden = false;
        } finally {
            payButton.disabled = false;
            payButton.textContent = "Place order";
        }
    });

    document.getElementById("download-receipt")?.addEventListener("click", async event => {
        const receipt = document.getElementById("receipt-content");
        const orderId = event.currentTarget.dataset.orderId || "Order";
        if (typeof window.html2pdf !== "function") {
            window.print();
            return;
        }
        await window.html2pdf().set({
            margin: 10,
            filename: `Singharaja_Tea_Receipt_${orderId}.pdf`,
            image: { type: "jpeg", quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: "mm", format: "a4", orientation: "portrait" }
        }).from(receipt).save();
    });

    document.getElementById("print-receipt")?.addEventListener("click", () => window.print());
    document.getElementById("contact-form")?.addEventListener("submit", event => {
        event.preventDefault();
        const status = document.getElementById("contact-status");
        status.textContent = "Thanks for getting in touch. This demo does not send messages; please email info@singharajaheritage.com directly.";
        status.hidden = false;
        event.currentTarget.reset();
    });
    window.addEventListener("storage", event => {
        if (event.key === STORAGE_KEY) {
            cart = readCart();
            render();
        }
    });

    render();
});