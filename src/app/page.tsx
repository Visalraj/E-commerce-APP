'use server';
import Sliders from "./hero-banner/sliders";
import TopDeals from "./top-deals/top-deals";
export default async function Home() {
  return (
    <>
      <Sliders/>
      <TopDeals/>
    </>
  );
}
