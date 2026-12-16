import "./App.css";
import { createBrowserRouter, RouterProvider } from "react-router";
import "./pages/Calendar/calendar.css";
import RootLayout from "./layout/RootLayout";
import Drivers from "./pages/Drivers/Drivers";
import Constructors from "./pages/Constructors/Constructors";

import Progression from "./pages/Progression/Progression";

const router = createBrowserRouter([
  {
    path: "/",
    element: <RootLayout />,
    children: [
      {
        index: true,
        lazy: {
          Component: async () => (await import("./pages/Home/Home")).default,
        },
      },
      {
        path: "calendar/:season?",
        lazy: {
          Component: async () =>
            (await import("./pages/Calendar/Calendar")).default,
        },
      },
      {
        path: "calendar/:season/:round",
        lazy: {
          Component: async () =>
            (await import("./pages/Race/RaceWeekendPage")).RaceWeekendPage,
        },
      },
      {
        path: "results/latest",
        lazy: {
          Component: async () =>
            (await import("./pages/Race/RaceWeekendPage")).LatestResult,
        },
      },
      { path: "drivers/progression/:season?", element: <Progression /> },
      { path: "drivers", element: <Drivers /> },
      { path: "constructors", element: <Constructors /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
