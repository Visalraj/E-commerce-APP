import { NextResponse } from "next/server";
import connectDB from "@/library/db";
import Products from "@/models/products";
import mongoose from "mongoose";
import Users from "@/models/users";
import { isLoggedIn } from "@/app/Helpers/function";

export async function GET(request: Request, context: { params: Promise<{ id?: string[] }> }) {
    try {
        await connectDB();

        const { id } = await context.params;
        const productId = id?.[0] ?? null;

        const loggedInUser = await isLoggedIn();
        const user_id = loggedInUser?.id ?? null;

        if (productId) {
            if (!mongoose.Types.ObjectId.isValid(productId)) {
                return NextResponse.json({ status: 400, error: "Invalid ID format" }, { status: 400 });
            }

            const product = await Products.aggregate([
                {
                    $match: {
                        _id: new mongoose.Types.ObjectId(productId),
                        isActive: true,
                    },
                },
                {
                    $lookup: {
                        from: "product_images",
                        localField: "_id",
                        foreignField: "product_id",
                        as: "productImages",
                    },
                },
                {
                    $addFields: {
                        images: {
                            $arrayElemAt: ["$productImages.images", 0],
                        },
                    },
                },
                {
                    $project: {
                        productImages: 0,
                    },
                },
                {
                    $lookup: {
                        from: "user_wishlists",
                        let: {
                            productId: "$_id",
                            userId: user_id ? new mongoose.Types.ObjectId(user_id) : null,
                        },
                        pipeline: [
                            {
                                $match: {
                                    $expr: {
                                        $and: [
                                            {
                                                $eq: ["$userId", "$$userId"],
                                            },
                                            {
                                                $gt: [
                                                    {
                                                        $size: {
                                                            $filter: {
                                                                input: {
                                                                    $ifNull: ["$products", []],
                                                                },
                                                                as: "item",
                                                                cond: {
                                                                    $eq: ["$$item.productId", "$$productId"],
                                                                },
                                                            },
                                                        },
                                                    },
                                                    0,
                                                ],
                                            },
                                        ],
                                    },
                                },
                            },
                        ],
                        as: "wishlistInfo",
                    },
                },
                {
                    $addFields: {
                        isInWishlist: {
                            $gt: [
                                {
                                    $size: {
                                        $ifNull: ["$wishlistInfo", []],
                                    },
                                },
                                0,
                            ],
                        },
                        quantity: {
                            $let: {
                                vars: {
                                    wishlistProducts: {
                                        $ifNull: [
                                            {
                                                $arrayElemAt: ["$wishlistInfo.products", 0],
                                            },
                                            [],
                                        ],
                                    },
                                },
                                in: {
                                    $let: {
                                        vars: {
                                            wishlistProduct: {
                                                $arrayElemAt: [
                                                    {
                                                        $filter: {
                                                            input: "$$wishlistProducts",
                                                            as: "item",
                                                            cond: {
                                                                $eq: ["$$item.productId", "$_id"],
                                                            },
                                                        },
                                                    },
                                                    0,
                                                ],
                                            },
                                        },
                                        in: {
                                            $ifNull: ["$$wishlistProduct.quantity", 0],
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
                {
                    $project: {
                        wishlistInfo: 0,
                    },
                },
            ]);

            if (!product.length) {
                return NextResponse.json({ status: 404, error: "Product not found" }, { status: 404 });
            }

            return NextResponse.json({
                status: 200,
                data: product[0],
            });
        }

        const allProducts = await Products.aggregate([
            {
                $match: {
                    isActive: true,
                },
            },
            {
                $lookup: {
                    from: "product_images",
                    localField: "_id",
                    foreignField: "product_id",
                    as: "productImages",
                },
            },
            {
                $lookup: {
                    from: "user_wishlists",
                    let: {
                        productId: "$_id",
                        userId: user_id ? new mongoose.Types.ObjectId(user_id) : null,
                    },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        {
                                            $eq: ["$userId", "$$userId"],
                                        },
                                        {
                                            $gt: [
                                                {
                                                    $size: {
                                                        $filter: {
                                                            input: {
                                                                $ifNull: ["$products", []],
                                                            },
                                                            as: "item",
                                                            cond: {
                                                                $eq: ["$$item.productId", "$$productId"],
                                                            },
                                                        },
                                                    },
                                                },
                                                0,
                                            ],
                                        },
                                    ],
                                },
                            },
                        },
                    ],
                    as: "wishlistInfo",
                },
            },
            {
                $addFields: {
                    images: {
                        $arrayElemAt: ["$productImages.images", 0],
                    },
                    isInWishlist: {
                        $gt: [
                            {
                                $size: {
                                    $ifNull: ["$wishlistInfo", []],
                                },
                            },
                            0,
                        ],
                    },
                    quantity: {
                        $let: {
                            vars: {
                                wishlistProducts: {
                                    $ifNull: [
                                        {
                                            $arrayElemAt: ["$wishlistInfo.products", 0],
                                        },
                                        [],
                                    ],
                                },
                            },
                            in: {
                                $let: {
                                    vars: {
                                        wishlistProduct: {
                                            $arrayElemAt: [
                                                {
                                                    $filter: {
                                                        input: "$$wishlistProducts",
                                                        as: "item",
                                                        cond: {
                                                            $eq: ["$$item.productId", "$_id"],
                                                        },
                                                    },
                                                },
                                                0,
                                            ],
                                        },
                                    },
                                    in: {
                                        $ifNull: ["$$wishlistProduct.quantity", 0],
                                    },
                                },
                            },
                        },
                    },
                },
            },
            {
                $project: {
                    productImages: 0,
                    wishlistInfo: 0,
                },
            },
        ]);

        return NextResponse.json({
            status: 200,
            data: allProducts,
        });
    } catch (error) {
        console.error("Database Error:", error);

        return NextResponse.json({ status: 500, error: "Internal Server Error" }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { type } = body;

        const loggedInUser = await isLoggedIn();
        const userId = loggedInUser?.id;

        if (type === "user_address" && userId) {
            await connectDB();

            const userObjectId = new mongoose.Types.ObjectId(userId);

            const userData = await Users.aggregate([
                {
                    $match: {
                        _id: userObjectId,
                    },
                },
                {
                    $lookup: {
                        from: "users_multiple_addresses",
                        localField: "_id",
                        foreignField: "userId",
                        as: "addresses",
                    },
                },
                {
                    $project: {
                        _id: 0,
                        addresses: 1,
                    },
                },
            ]);

            return NextResponse.json({
                status: 200,
                data: userData[0]?.addresses ?? [],
            });
        }

        if (type === "user_cart" && userId) {
            await connectDB();

            const userObjectId = new mongoose.Types.ObjectId(userId);

            const cartData = await Users.aggregate([
                {
                    $match: {
                        _id: userObjectId,
                    },
                },
                {
                    $lookup: {
                        from: "user_wishlists",
                        localField: "_id",
                        foreignField: "userId",
                        as: "wishlists",
                    },
                },
                {
                    $unwind: {
                        path: "$wishlists",
                        preserveNullAndEmptyArrays: true,
                    },
                },
                {
                    $lookup: {
                        from: "products",
                        let: {
                            products: "$wishlists.products",
                        },
                        pipeline: [
                            {
                                $match: {
                                    $expr: {
                                        $in: [
                                            "$_id",
                                            {
                                                $map: {
                                                    input: {
                                                        $ifNull: ["$$products", []],
                                                    },
                                                    as: "product",
                                                    in: "$$product.productId",
                                                },
                                            },
                                        ],
                                    },
                                },
                            },
                            {
                                $lookup: {
                                    from: "product_images",
                                    localField: "_id",
                                    foreignField: "product_id",
                                    as: "product_images",
                                },
                            },
                            {
                                $sort: {
                                    createdAt: 1,
                                },
                            },
                            {
                                $addFields: {
                                    quantity: {
                                        $let: {
                                            vars: {
                                                wishlistProduct: {
                                                    $arrayElemAt: [
                                                        {
                                                            $filter: {
                                                                input: {
                                                                    $ifNull: ["$$products", []],
                                                                },
                                                                as: "product",
                                                                cond: {
                                                                    $eq: ["$$product.productId", "$_id"],
                                                                },
                                                            },
                                                        },
                                                        0,
                                                    ],
                                                },
                                            },
                                            in: "$$wishlistProduct.quantity",
                                        },
                                    },
                                    images: {
                                        $arrayElemAt: ["$product_images.images", 0],
                                    },
                                    isInWishlist: {
                                        $literal: true,
                                    },
                                },
                            },
                            {
                                $project: {
                                    product_images: 0,
                                },
                            },
                        ],
                        as: "products",
                    },
                },
                {
                    $project: {
                        _id: 0,
                        products: 1,
                    },
                },
            ]);

            return NextResponse.json({
                status: 200,
                data: cartData[0]?.products ?? [],
            });
        }

        return NextResponse.json(
            {
                status: 400,
                error: "Invalid request type or unauthenticated user",
            },
            { status: 400 },
        );
    } catch (error) {
        console.error("POST API Error:", error);

        return NextResponse.json({ status: 500, error: "Internal Server Error" }, { status: 500 });
    }
}
