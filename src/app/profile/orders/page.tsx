import { getOrders } from "@/app/lib/actions-customer";
import Image from "next/image";
import { trimCharacters } from "@/app/Helpers/function";
import Link from "next/link";

export default async function Page() {
    const orders = await getOrders();

    return (
        <>
            <h3 className="text-2xl font-semibold mb-4">Your Orders</h3>

            <div className="flex gap-6 items-start">
                <div className="w-3/5">
                    {(orders ?? []).map((item, index) => (
                        <div
                            className="border rounded-lg p-4 mt-4 bg-white shadow-sm"
                            key={`${item.productId}-${index}`}
                        >
                            <div className="flex gap-4 items-center">
                                <Image
                                    src={`${process.env.NEXT_PUBLIC_CLOUDINARY_URL}${item.productImage}`}
                                    alt={item.productName}
                                    height={100}
                                    width={100}
                                    className="rounded-lg object-cover"
                                />

                                <div className="flex-1">
                                    <Link href={`/product/${item.productId}`} className="w-fit">
                                        <h5 className="text-lg font-semibold">{item.productName}</h5>
                                    </Link>

                                    <p className="text-sm text-gray-500 mt-1">
                                        {trimCharacters(item.productDescription)}
                                    </p>

                                    <p className="font-semibold mt-2">£{Number(item.amountPaid).toFixed(2)}</p>

                                    <p className="text-sm mt-1">
                                       Quantity: <span className="font-medium capitalize">{item.quantity}</span>
                                    </p>

                                    <p className="text-sm mt-1">
                                        Order status: <span className="font-medium capitalize">{item.orderStatus}</span>
                                    </p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </>
    );
}
