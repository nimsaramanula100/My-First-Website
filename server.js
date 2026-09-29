require("dotenv").config();

const path = require("node:path");
const cors = require("cors");
const express = require("express");
const mongoose = require("mongoose");
const Product = require("./models/Product");
const productCatalog = require("./data/products");
const productsRouter = require("./routes/products");
const ordersRouter = require("./routes/orders");

const app = express();
const allowedOrigins = (process.env.FRONTEND_ORIGIN || "http://localhost:5500,http://127.0.0.1:5500,http://localhost:5173")
    .split(",")
    .map(origin => origin.trim())
    .filter(Boolean);

app.use(cors({
    origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
        return callback(new Error("Origin is not allowed by CORS."));
    }
}));
app.use(express.json({ limit: "32kb" }));
app.use("/api/products", productsRouter);
app.use("/api/orders", ordersRouter);
app.get("/api/health", (request, response) => response.json({ status: "ok", database: mongoose.connection.readyState === 1 ? "connected" : "disconnected" }));

app.use((error, request, response, next) => {
    if (response.headersSent) return next(error);
    if (error.name === "ValidationError" || error.name === "CastError") {
        return response.status(400).json({ error: "The submitted data is invalid." });
    }
    if (error.code === 11000) return response.status(409).json({ error: "A record with that value already exists." });
    if (error.message === "Origin is not allowed by CORS.") return response.status(403).json({ error: error.message });
    console.error(error);
    return response.status(500).json({ error: "The request could not be completed." });
});

async function start() {
    if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required.");
    await mongoose.connect(process.env.MONGODB_URI);
    await Promise.all(productCatalog.map(product => Product.updateOne(
        { sku: product.sku },
        { $set: product, $setOnInsert: { active: true } },
        { upsert: true, runValidators: true }
    )));
    const port = Number(process.env.PORT) || 3000;
    app.listen(port, "0.0.0.0", () => console.log(`Singharaja API listening on port ${port}`));
}

if (require.main === module) {
    start().catch(error => {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    });
}

module.exports = app;