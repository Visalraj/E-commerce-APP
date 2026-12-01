'use server';
import connectDB from '@/library/db';
import { signIn } from '../auth';
import { AuthError } from 'next-auth';
import { z } from 'zod';
import Users from '@/models/users';
import { createUniqueUsername, encryptString, isLoggedIn } from '../Helpers/function';
import { generateRandomString } from '../Helpers/function';
import mongoose from "mongoose";
import { NextResponse } from 'next/server';
import { redirect } from 'next/navigation';
import UserWishlist from '@/models/user-wishlist';
import { AuthState } from './definitions';
import usersMultipleAddress from '@/models/user-multiple-address';
import { revalidatePath } from "next/cache";
import Transactions from '@/models/transactions';
import { auth } from '../auth';

export async function authenticate( prevState: AuthState | undefined, formData: FormData ): Promise<AuthState | undefined> {    
    const FormSchema = z.object({
        customer_email: z.string().email().min(1, "Email is required"),
        customer_password: z.string().min(1, "Password is required"),
    });

    const validation = FormSchema.safeParse({
        customer_email: formData.get("email"),
        customer_password: formData.get("password"),
    });
   if (!validation.success)
       return {errors: validation.error.flatten().fieldErrors, };
   
    try {
        formData.append('redirectTo', '/profile/dashboard');
        await signIn('credentials', formData);
    } catch (error) {
        if (error instanceof AuthError) {
            switch (error.type) {
                case 'CredentialsSignin':
          return { message: "Invalid credentials" };
           default:
                return { message: "Something went wrong" };
            }
        }
        throw error;
    }
}

export async function createCustomer(formData: FormData) {
    const FormSchema = z.object({
        id: z.string(),
        customer_fname: z.string().min(1, "Firstname is required"),
        customer_lname: z.string().min(1, "Lastname is required"),
        customer_age: z.coerce.number().int().min(1, "Age is required"),
        customer_email: z.string().email().min(1, "Email is required"),
        customer_addr_one: z.string().min(5, "Address Line 1 is required"),
        customer_addr_two: z.string().min(5, "Address Line 2 is required"),
        customer_city: z.string().min(3, "City is required"),
        customer_county: z.string().min(3, "County is required"),
        customer_country: z.string().min(3, "Country is required"),
        customer_postcode: z.string().min(6, "Postcode is required"),
        customer_phone: z.string().min(10, "Phone is required")
    });
    
    const CreateCustomer = FormSchema.omit({ id: true });
    
    const validation = CreateCustomer.safeParse({
        customer_fname: formData.get("customer_fname"),
        customer_lname: formData.get("customer_lname"),
        customer_age: formData.get("customer_age"),
        customer_email: formData.get("customer_email"),
        customer_addr_one: formData.get("customer_addr_one"),
        customer_addr_two: formData.get("customer_addr_two"),
        customer_city: formData.get("customer_city"),
        customer_county: formData.get("customer_county"),
        customer_country: formData.get("customer_country"),
        customer_postcode: formData.get("customer_postcode"),
        customer_phone: formData.get("customer_phone"),
    });

    if (!validation.success) {
        return {success: false,  errors: validation.error.flatten().fieldErrors,  };
    }

    const { customer_fname, customer_lname,customer_age,  customer_email,customer_addr_one, customer_addr_two, customer_city, customer_county,
        customer_country, customer_postcode, customer_phone
    } = validation.data;


    const email = await encryptString(customer_email as string);
    const password = await encryptString(await generateRandomString({ length: 10 }));
    const username = await createUniqueUsername(customer_fname + customer_lname);

    try {
        if (await connectDB()) {
            
            const user = await Users.create({
                firstname: customer_fname,
                lastname: customer_lname,
                age: customer_age,
                email: email,
                password: password,
                address_line_one: customer_addr_one,
                address_line_two: customer_addr_two,
                city: customer_city,
                county: customer_county,
                country: customer_country,
                postcode: customer_postcode,
                phone: customer_phone,
                isActive: false,
                username: username,
            });

            await usersMultipleAddress.create({
                 userId: user._id,
                 firstname: customer_fname,
                 lastname: customer_lname,
                 email: customer_email,
                 phone: customer_phone,
                 customer_addr_one: customer_addr_one,
                 customer_addr_two: customer_addr_two,
                 customer_city: customer_city,
                 customer_county: customer_county,
                 customer_country: customer_country,
                 customer_postcode: customer_postcode,
            });
            console.log("User created successfully");
            return { status: 200,  redirectUrl:   process.env.NEXT_PUBLIC_BASE_URL +    "/login",};
        } else {
            return { status: 500, redirectUrl: `${process.env.NEXT_PUBLIC_BASE_URL}` };
        }
    } catch (error) {
        console.error("Validation error:", error);
        return {  success: false,errors: { general: ["Invalid input data"] },
        };
    }
}

export async function addToCart({ id, quantity }: { id?: string; quantity: number }) {
    const productId = id || 'unknown';
    if (!mongoose.Types.ObjectId.isValid(productId)) {
        return NextResponse.json(
            { status: 400, error: "Invalid ID format" },
            { status: 400 },
        );
    }
    const user = await isLoggedIn();
    if (!user) return redirect("/login");
    try {
        await connectDB();
        await UserWishlist.findOneAndUpdate(
            { userId: new mongoose.Types.ObjectId(user.id) },
            {
                $push: {
                    products: {
                        productId: new mongoose.Types.ObjectId(productId),
                        quantity: quantity,
                    },
                },
            },
            {
                upsert: true,
                new: true,
            },
        );

        console.log("Product added to wishlist successfully");
        return { status: true, message: "Product added to wishlist" };      
    } catch (error) {
        console.error("Error adding product to wishlist:", error);
        return { status: false, error: "Failed to add product to wishlist" };
       
    }
}

export async function removeFromCart({ id,from="wishlist" }: { id?: string;from?:string }) {
    const productId = id || 'unknown';

    if (!mongoose.Types.ObjectId.isValid(productId)) {
        return NextResponse.json(
            { status: 400, error: "Invalid ID format" },
            { status: 400 },
        );
    }
    const user = await isLoggedIn();
    if (!user) return redirect("/login");
    try {
       await connectDB();
       const wishlist = await UserWishlist.findOneAndUpdate(
           {
               userId: new mongoose.Types.ObjectId(user.id),
           },
           {
               $pull: {
                   products: {
                       productId: new mongoose.Types.ObjectId(productId),
                   },
               },
           },
           {
               new: true,
           },
       );


       if (wishlist && wishlist.products.length === 0) {
           await UserWishlist.deleteOne({
               _id: wishlist._id,
           });
       }

        console.log("Product removed from wishlist successfully");
        if (from === "wishlist")
            revalidatePath("/wishlist");
        return { status: true, message: "Product removed from wishlist" };      
    } catch (error) {
        console.error("Error removing product from wishlist:", error);
        return { status: false, error: "Failed to remove product from wishlist" };
    }
}

export async function buyProduct({ id }: { id?: string }) {
     const productId = id || "unknown";
     if (!mongoose.Types.ObjectId.isValid(productId)) {
         return NextResponse.json(
             { status: 400, error: "Invalid ID format" },
             { status: 400 },
         );
     }
}

export async function createCustomerMultipleAddress(formData: FormData) {
    const FormSchema = z.object({
        id: z.string(),
        firstname: z.string().min(1, "Firstname is required"),
        lastname: z.string().min(1, "Lastname is required"),
        email: z.string().email().min(1, "Email is required"),
        phone: z.string().min(1, "Phone is required"),
        add_line_one: z.string().min(3, "Address Line 1 is required"),
        add_line_two: z.string().min(5, "Address Line 2 is required").optional(),
        city: z.string().min(3, "City is required"),
        county: z.string().min(3, "County is required"),
        country: z.string().min(2, "Country is required"),
        postcode: z.string().min(6, "Postcode is required"),
    });
    const CreateCustomerMultipleAddress = FormSchema.omit({ id: true });
    
    const validation = CreateCustomerMultipleAddress.safeParse({
        firstname: formData.get("firstname"),
        lastname: formData.get("lastname"),
        email: formData.get("email"),
        phone: formData.get("phone"),
        add_line_one: formData.get("add_line_one"),
        add_line_two: formData.get("add_line_two"),
        city: formData.get("city"),
        county: formData.get("county"),
        country: formData.get("country"),
        postcode: formData.get("postcode"),
    });
    if (!validation.success) {
        return {success: false,  errors: validation.error.flatten().fieldErrors,  };
    }

    const { firstname, lastname, email, phone, add_line_one, add_line_two, city, county, country,postcode} = validation.data;

    const cust_email = await encryptString(email as string);
    
    const userId = await isLoggedIn();
    if(!userId) return{status:false};

    try {
        if (await connectDB()) {
            console.log(userId.id)
            await usersMultipleAddress.create({
                userId: userId?.id,
                firstname: firstname,
                lastname: lastname,
                email: cust_email,
                phone: phone,
                customer_addr_one: add_line_one,
                customer_addr_two: add_line_two,
                customer_city: city,
                customer_county: county,
                customer_country: country,
                customer_postcode: postcode,
            });
            console.log("User's Multiple Address created successfully");
            return {status: true,};
        } else {
            return {
                status: false,
                redirectUrl: `${process.env.NEXT_PUBLIC_BASE_URL}`,
            };
        }
    } catch (error) {
        console.error("error:", error);
        return {
            success: false,
            errors: { general: ["Invalid input data"] },
        };
    }
} 

export async function getUserWishlists(){
    const session = await auth();
    const user_id = session?.user?.id
    try{
        if(await connectDB()){
            const userWishlists = await UserWishlist.aggregate([
                {
                    $match: {
                        userId: new mongoose.Types.ObjectId(user_id),
                    },
                },
                {
                    $unwind: "$products",
                },
                {
                    $lookup: {
                        from: "products",
                        localField: "products.productId",
                        foreignField: "_id",
                        as: "productInfo",
                    },
                },
                {
                    $lookup: {
                        from: "product_images",
                        let: {
                            productId: "$products.productId",
                        },
                        pipeline: [
                            {
                                $match: {
                                    $expr: {
                                        $eq: ["$product_id", "$$productId"],
                                    },
                                },
                            },
                            {
                                $project: {
                                    _id: 0,
                                    images: 1,
                                },
                            },
                        ],
                        as: "productImages",
                    },
                },
                {
                    $addFields: {
                        productImages: {
                            $reduce: {
                                input: "$productImages",
                                initialValue: [],
                                in: {
                                    $concatArrays: ["$$value", { $ifNull: ["$$this.images", []] }],
                                },
                            },
                        },
                    },
                },
                {
                    $unwind: "$productInfo",
                },

                {
                    $project: {
                        _id: "$productInfo._id",
                        quantity: "$products.quantity",
                        product_price: "$productInfo.product_price",
                        product: {
                            $mergeObjects: ["$productInfo", { images: "$productImages" }],
                        },
                    },
                },
            ]);
            return { status: 200, entities: userWishlists };
        }
    } catch(err){
        console.log(err)
    }
}

export async function getOrders(){
     const session = await auth();
    const user_id = session?.user?.id
    try{
        if(await connectDB()){
           const transactions = await Transactions.aggregate([
               {
                   $match: {
                       user: new mongoose.Types.ObjectId(user_id),
                   },
               },
               {
                   $lookup: {
                       from: "orders",
                       localField: "order",
                       foreignField: "_id",
                       as: "order",
                   },
               },
               {
                   $unwind: "$order",
               },
               {
                   $unwind: "$order.items",
               },
               {
                   $lookup: {
                       from: "products",
                       localField: "order.items.product",
                       foreignField: "_id",
                       as: "product",
                   },
               },
               {
                   $unwind: "$product",
               },
               {
                   $lookup: {
                       from: "product_images",
                       localField: "product._id",
                       foreignField: "product_id",
                       as: "productImages",
                   },
               },
               {
                   $project: {
                       _id: 0,
                       productId: "$product._id",
                       productImage: {
                           $arrayElemAt: ["$productImages.images", 0],
                       },
                       productName: "$product.product_name",
                       productDescription: "$product.product_desc",
                       amountPaid: "$amount",
                       orderStatus: "$order.orderStatus",
                       quantity: "$order.items.quantity",
                   },
               },
           ]);
           return transactions;
        }
    }catch(err){
        console.log(err)
    }

}

export default async function getOrderDetails(orderId: string) {
    try {
        if (await connectDB()) {
            const orderDetails = await Transactions.aggregate([
                {
                    $match: {
                        order: new mongoose.Types.ObjectId(orderId),
                    },
                },
                {
                    $lookup: {
                        from: "orders",
                        localField: "order",
                        foreignField: "_id",
                        as: "order",
                    },
                },
                {
                    $unwind: "$order",
                },
                {
                    $unwind: "$order.items",
                },
                {
                    $lookup: {
                        from: "products",
                        localField: "order.items.product",
                        foreignField: "_id",
                        as: "product",
                    },
                },
                {
                    $unwind: "$product",
                },
                {
                    $lookup: {
                        from: "product_images",
                        localField: "product._id",
                        foreignField: "product_id",
                        as: "productImages",
                    },
                },
                {
                    $project: {
                        _id: 0,
                        productId: "$product._id",
                        productImage: {
                            $arrayElemAt: ["$productImages.images", 0],
                        },
                        productName: "$product.product_name",
                        productDescription: "$product.product_desc",
                        amountPaid: "$amount",
                        orderStatus: "$order.orderStatus",
                        quantity: "$order.items.quantity",
                        productPrice: "$product.product_price",
                    },
                },
            ]);
            return orderDetails;
        }
    } catch (err) {
        console.log(err);
    }
}