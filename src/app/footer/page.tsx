export default function Footer() {
    return (
        <footer className="mt-8 py-8 bg-gray-800 text-white ">
            <div className="container mx-auto text-center">
                <p>&copy; {new Date().getFullYear()} Insta Mart. All rights reserved.</p>
            </div>
        </footer>
    );
}