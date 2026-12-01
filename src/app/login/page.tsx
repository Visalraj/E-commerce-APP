'use server'
import Loginform from "../ui/Home/login-form";
export default async function Page() {
    return (
        <>
            <div className="rounded-md m-auto relative ">
                <Loginform />
            </div>
        </>
    )
}