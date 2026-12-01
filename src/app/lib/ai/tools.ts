import mongoose from "mongoose";

import connectDB from "@/library/db";
import Products from "@/models/products";
import ProductImages from "@/models/product-images";
import Orders from "@/models/orders";

// --------------------------------------------------
// 1. TOOL DEFINITIONS
// --------------------------------------------------

export const chatbotTools = [
    {
        type: "function",
        name: "search_products",
        description: "Search active products by keyword and maximum price.",
        parameters: {
            type: "object",
            properties: {
                keyword: {
                    type: "string",
                    description: "Product name or search keyword",
                },
                maxPrice: {
                    type: ["number", "null"],
                    description: "Maximum price, or null if unspecified",
                },
            },
            required: ["keyword", "maxPrice"],
            additionalProperties: false,
        },
        strict: true,
    },
    {
        type: "function",
        name: "get_product_details",
        description: "Retrieve detailed information about a product using its MongoDB ID.",
        parameters: {
            type: "object",
            properties: {
                productId: {
                    type: "string",
                    description: "MongoDB product ID",
                },
            },
            required: ["productId"],
            additionalProperties: false,
        },
        strict: true,
    },
    {
        type: "function",
        name: "get_my_orders",
        description: "Retrieve the authenticated customer's recent orders and statuses.",
        parameters: {
            type: "object",
            properties: {},
            required: [],
            additionalProperties: false,
        },
        strict: true,
    },
];

// --------------------------------------------------
// 2. HELPER FUNCTIONS
// --------------------------------------------------

function escapeRegex(value: string) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// --------------------------------------------------
// 3. SEARCH PRODUCTS
// --------------------------------------------------

async function searchProducts(args: { keyword: string; maxPrice: number | null }) {
    await connectDB();

    const { keyword, maxPrice } = args;

    const query: Record<string, unknown> = {
        isActive: true,
    };

    if (keyword.trim()) {
        query.product_name = {
            $regex: escapeRegex(keyword.trim()),
            $options: "i",
        };
    }

    if (maxPrice !== null) {
        query.product_price = {
            $lte: maxPrice,
        };
    }

    const productResults = await Products.find(query).select("product_name product_desc product_price").limit(8).lean();

    const productIds = productResults.map((product) => product._id);

    const images = await ProductImages.find({
        product_id: { $in: productIds },
    }).lean();

    return productResults.map((product) => {
        const productImage = images.find((image) => image.product_id?.toString() === String(product._id));

        return {
            id: String(product._id),
            name: product.product_name,
            description: product.product_desc,
            price: product.product_price,
            images: productImage?.images || [],
        };
    });
}

// --------------------------------------------------
// 4. GET PRODUCT DETAILS
// --------------------------------------------------

async function getProductDetails(args: { productId: string }) {
    await connectDB();

    if (!mongoose.Types.ObjectId.isValid(args.productId)) {
        return { error: "Invalid product ID" };
    }

    const product = (await Products.findOne({
        _id: args.productId,
        isActive: true,
    }).lean()) as {
        _id: mongoose.Types.ObjectId;
        product_name: string;
        product_desc: string;
        product_price: number;
    } | null;

    if (!product) {
        return { error: "Product not found" };
    }

    const productId = product._id;

    const images = (await ProductImages.findOne({
        product_id: productId,
    }).lean()) as { images?: unknown[] } | null;

    return {
        id: productId.toString(),
        name: product.product_name,
        description: product.product_desc,
        price: product.product_price,
        images: images?.images || [],
    };
}

// --------------------------------------------------
// 5. GET CUSTOMER ORDERS
// --------------------------------------------------

async function getMyOrders(userId: string | null) {
    if (!userId) {
        return {
            error: "Please log in to view your orders.",
        };
    }

    await connectDB();

    if (!mongoose.Types.ObjectId.isValid(userId)) {
        return {
            error: "Invalid customer session.",
        };
    }

    const orders = await Orders.find({
        user: new mongoose.Types.ObjectId(userId),
    })
        .sort({ createdAt: -1 })
        .limit(10)
        .select("items totalAmount currency orderStatus createdAt")
        .lean();

    return orders.map((order) => ({
        orderId: String(order._id),
        items: order.items,
        totalAmount: order.totalAmount,
        currency: order.currency,
        status: order.orderStatus,
        createdAt: order.createdAt,
    }));
}

// --------------------------------------------------
// 6. EXECUTE AI TOOLS
// --------------------------------------------------

export async function executeChatbotTool(name: string, args: Record<string, unknown>, userId: string | null) {
    switch (name) {
        case "search_products":
            return searchProducts(
                args as {
                    keyword: string;
                    maxPrice: number | null;
                },
            );

        case "get_product_details":
            return getProductDetails(
                args as {
                    productId: string;
                },
            );

        case "get_my_orders":
            return getMyOrders(userId);

        default:
            throw new Error(`Unknown chatbot tool: ${name}`);
    }
}
