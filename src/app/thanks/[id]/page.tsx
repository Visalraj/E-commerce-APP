import getOrderDetails from "@/app/lib/actions-customer";
import { OrderItem } from "@/app/lib/definitions";
import Icon from "@/app/ui/common/svg-tiles";
import Popper from "@/app/ui/customer/components/popper";

export default async function ThanksPage({ params }: { params: Promise<{ id: string }> }) {
    const {id} = await params;
    const orderDetails = await getOrderDetails(id); 
    return (
        <>
            <Popper />
            <div className="flex flex-col px-8 py-24">
                <div className="inner-section ml-4">
                    <h1 className="text-3xl font-bold mb-4">Thank You!</h1>
                    <p className="text-lg">
                        Order Number:&nbsp;<span className="font-semibold">{id}</span>
                    </p>
                    <p className="text-lg">
                        Your order has been confirmed and you will receive a confirmation email shortly.
                    </p>
                    <div className="mt-6">
                        <button className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded inline-flex items-center gap-2">
                            Print Receipt <Icon name="Arrowright" />
                        </button>
                    </div>
                </div>

                <div className="md:table-fixed py-16 px-4">
                    <table className="table-auto border border-red-300 w-3/4 ">
                        <thead>
                            <tr>
                                <th className="border border-red-300 px-4 py-2">S.I No</th>
                                <th className="border border-red-300 px-4 py-2">Item</th>
                                <th className="border border-red-300 px-4 py-2">Price</th>
                                <th className="border border-red-300 px-4 py-2">Quantity</th>
                                <th className="border border-red-300 px-4 py-2">Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            {orderDetails?.map((item: OrderItem, index: number) => (
                                <tr key={index}>
                                    <td className="border border-red-300 px-4 py-2">{index + 1}</td>
                                    <td className="border border-red-300 px-4 py-2">{item.productName}</td>
                                    <td className="border border-red-300 px-4 py-2">{`${process.env.NEXT_PUBLIC_PLATFORM_CURRENCY_SYMBOL}${item.productPrice.toFixed(2)}`}</td>
                                    <td className="border border-red-300 px-4 py-2">{item.quantity}</td>
                                    <td className="border border-red-300 px-4 py-2">
                                        {`${process.env.NEXT_PUBLIC_PLATFORM_CURRENCY_SYMBOL}${(item.productPrice * item.quantity).toFixed(2)}`}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
}