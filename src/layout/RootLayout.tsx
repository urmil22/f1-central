import { Outlet, ScrollRestoration } from "react-router";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer/Footer";
import { useFavoriteDriver } from "../hooks/useFavoriteDriver";

export default function RootLayout() {
  const favorite = useFavoriteDriver();

  return (
    <div id="f1-central">
      <ScrollRestoration />
      <header className="fc-head">
        <Navbar />
      </header>
      <div className="fc-body">
        <main>
          <Outlet context={favorite} />
        </main>
        <Footer />
      </div>
    </div>
  );
}
