const express = require("express");
const Product = require("../models/Product");

const router = express.Router();

router.get("/", async (request, response, next) => {
    try {
        const products = await Product.find({ active: true }).sort({ category: 1, name: 1 }).lean();
        response.json({ products });
    } catch (error) {
        next(error);
    }
});

module.exports = router;