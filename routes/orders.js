const crypto = require("node:crypto");
const express = require("express");
const Customer = require("../models/Customer");
const Order = require("../models/Order");
const Product = require("../models/Product");

const router = express.Router();
const DELIVERY_FEE = 5;

router.post("/", async (request, response, next) => {
    try {
        const { customer: customerInput, items, paymentMethod } = request.body;
        if (!customerInput || typeof customerInput.name !== "string" || typeof customerInput.email !== "string" || typeof customerInput.address !== "string") {
            return response.status(400).json({ error: "Customer name, email and delivery address are required." });
        }
        const customerName = customerInput.name.trim();
        const customerEmail = customerInput.email.trim().toLowerCase();
        const customerAddress = customerInput.address.trim();
        if (customerName.length < 2 || customerName.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail) || customerAddress.length < 5 || customerAddress.length > 500) {
            return response.status(400).json({ error: "Enter a valid name, email address and delivery address." });
        }
        if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
            return response.status(400).json({ error: "Choose between 1 and 50 distinct product lines." });
        }
        if (!["card", "bank", "cod"].includes(paymentMethod)) {
            return response.status(400).json({ error: "Choose a supported payment method." });
        }

        const normalizedItems = new Map();
        for (const item of items) {
            if (!item || typeof item.id !== "string" || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 50) {
                return response.status(400).json({ error: "Each item needs a valid product id and quantity from 1 to 50." });
            }
            const nextQuantity = (normalizedItems.get(item.id) || 0) + item.quantity;
            if (nextQuantity > 50) return response.status(400).json({ error: "Maximum quantity per product is 50." });
            normalizedItems.set(item.id, nextQuantity);
        }

        const products = await Product.find({ sku: { $in: [...normalizedItems.keys()] }, active: true });
        if (products.length !== normalizedItems.size) {
            return response.status(400).json({ error: "One or more selected products are unavailable." });
        }

        const orderItems = products.map(product => {
            const quantity = normalizedItems.get(product.sku);
            return {
                product: product._id,
                sku: product.sku,
                name: product.name,
                quantity,
                unitPrice: product.price,
                lineTotal: Number((product.price * quantity).toFixed(2))
            };
        });
        const subtotal = Number(orderItems.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2));
        const deliveryFee = DELIVERY_FEE;
        const customer = await Customer.findOneAndUpdate(
            { email: customerEmail },
            { $set: { name: customerName, address: customerAddress } },
            { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
        );
        const order = await Order.create({
            orderId: `SH-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(8).toString("hex").toUpperCase()}`,
            customer: customer._id,
            items: orderItems,
            subtotal,
            deliveryFee,
            totalAmount: Number((subtotal + deliveryFee).toFixed(2)),
            paymentMethod,
            paymentStatus: paymentMethod === "cod" ? "pending" : "paid"
        });

        response.status(201).json({
            order: {
                id: order._id,
                orderId: order.orderId,
                customer: { name: customer.name, email: customer.email, address: customer.address },
                items: order.items,
                subtotal: order.subtotal,
                delivery: order.deliveryFee,
                total: order.totalAmount,
                currency: order.currency,
                paymentMethod: order.paymentMethod,
                paymentStatus: order.paymentStatus,
                createdAt: order.createdAt
            }
        });
    } catch (error) {
        next(error);
    }
});

router.get("/:id", async (request, response, next) => {
    try {
        const lookup = { $or: [{ orderId: request.params.id }] };
        if (/^[a-f\d]{24}$/i.test(request.params.id)) lookup.$or.push({ _id: request.params.id });
        const order = await Order.findOne(lookup).populate("customer", "name email address").lean();
        if (!order) return response.status(404).json({ error: "Order not found." });
        response.json({
            order: {
                id: order._id,
                orderId: order.orderId,
                customer: order.customer,
                items: order.items,
                subtotal: order.subtotal,
                delivery: order.deliveryFee,
                total: order.totalAmount,
                currency: order.currency,
                paymentMethod: order.paymentMethod,
                paymentStatus: order.paymentStatus,
                createdAt: order.createdAt
            }
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;