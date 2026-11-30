import Image from "next/image";
import { getUserWishlists } from "@/app/lib/actions-customer";
import { trimCharacters } from "@/app/Helpers/function";
import CartWrapper from "@/app/cart/CartWrapper";
import ProductActions from "@/app/ui/customer/components/product-action";
import PriceSummary from "@/app/cart/price-summary";
import { auth } from "@/app/auth";
import { WishlistItem } from "@/app/lib/definitions";
import Link from "next/link";

export default async function Page() {
    const user = await auth();
    const session = user?.user?.id;
    const wishlists = await getUserWishlists();
    const response = wishlists?.entities.flat() ?? [];
    const serializedResponse = JSON.parse(JSON.stringify(response));
    return (
        <>
            <h3 className="text-2xl font-semibold mb-4">Your Wishlists</h3>

            <div className="flex gap-6 items-start">
                {/* Wishlist - Left Column */}

                <CartWrapper initialCartItems={serializedResponse}>
                    <div className="w-3/5">
                        {(serializedResponse && serializedResponse).map((item: WishlistItem) => (
                            <div className="border rounded-lg p-4 mt-4 bg-white shadow-sm" key={item.product._id}>
                                <div className="flex gap-4 items-center">
                                    <Image
                                        src={`${process.env.NEXT_PUBLIC_CLOUDINARY_URL}${item.product.images}`}
                                        alt="Christmas Sale"
                                        height={100}
                                        width={100}
                                        className="rounded-lg"
                                    />

                                    <div className="flex-1">
                                        <Link href={`/product/${item.product._id}`} className="w-fit">
                                            <h5 className="text-lg font-semibold  w-fit">{item.product.product_name}</h5>
                                        </Link>

                                        <p className="text-sm text-gray-500 mt-1">
                                            {trimCharacters(item.product.product_desc)}
                                        </p>

                                        <div className="flex flex-col gap-3 mt-3 w-full [&_.quantity-input]:!mt-0 [&_.quantity-input]:w-full [&_.quantity-input_label]:text-sm [&_.quantity-input_select]:!w-20 [&_.quantity-input_select]:!py-2 [&_.quantity-input_select]:!text-sm [&_.wrap-btns]:!mt-0 [&_.wrap-btns]:!pt-0 [&_.wrap-btns]:flex [&_.wrap-btns]:flex-row [&_.wrap-btns]:w-full [&_.wrap-btns]:gap-3 [&_.wrap-btns>button]:flex-1 [&_.wrap-btns>a]:flex-1 [&_.wrap-btns>a]:w-auto [&_.wrap-btns_button]:!min-h-[48px] [&_.wrap-btns_button]:!h-12 [&_.wrap-btns_button]:!px-3 [&_.wrap-btns_button]:!py-2 [&_.wrap-btns_button]:!text-sm [&_.wrap-btns_button_svg]:!size-5 [&_.quantity-input]:!flex [&_.quantity-input]:!flex-row [&_.quantity-input]:!items-center [&_.quantity-input]:!gap-3 [&_.quantity-input_label]:!mb-0 [&_.quantity-input_select]:!mt-0">
                                            <ProductActions
                                                id={item.product._id.toString()}
                                                price={item.product.product_price}
                                                isWishlisted={true}
                                                currentQuantity={item.quantity === undefined ? 1 : item.quantity}
                                                from="wishlist"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <PriceSummary from_page="wishlist_page" userId={session} />
                </CartWrapper>
            </div>
        </>
    );
}
