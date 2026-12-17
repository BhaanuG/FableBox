import { createBrowserRouter, redirect } from "react-router-dom";
import AppLayout from "../layouts/AppLayout";
import ProtectedRoute from "../layouts/ProtectedRoute";
import SignInPage from "../pages/SignInPage";
import RouteLoader from "../components/common/RouteLoader";
import DownloadsPage from "../pages/DownloadsPage";
import RouteErrorPage from "../components/common/RouteErrorPage";

const lazyPage = (load, select = (module) => module.default) => async () => {
  let module;
  try { module = await load(); }
  catch { await new Promise((resolve) => setTimeout(resolve, 200)); module = await load(); }
  return { Component: select(module) };
};

export const router = createBrowserRouter([
  {
    path: "/Sign-In",
    Component: SignInPage,
    ErrorBoundary: RouteErrorPage,
  },
  {
    Component: ProtectedRoute,
    ErrorBoundary: RouteErrorPage,
    HydrateFallback: RouteLoader,
    children: [
      { path: "/Admin", loader: () => redirect("/Admin/Content") },
      { path: "/Admin/Content", lazy: lazyPage(() => import("../pages/AdminPage")) },
      { path: "/Admin/Content/Add", lazy: lazyPage(() => import("../pages/AdminPage")) },
      { path: "/Admin/Content/Add/:type", lazy: lazyPage(() => import("../pages/AdminPage")) },
      { path: "/Admin/Content/:id", loader: ({ params }) => redirect(`/Admin/Content/${params.id}/View`) },
      { path: "/Admin/Content/:id/View", lazy: lazyPage(() => import("../pages/AdminPage")) },
      { path: "/Admin/Content/:id/Edit", lazy: lazyPage(() => import("../pages/AdminPage")) },
      { path: "/Admin/Content/:id/Upload", lazy: lazyPage(() => import("../pages/AdminPage")) },
      { path: "/Admin/Users", lazy: lazyPage(() => import("../pages/AdminPage")) },
      {
        path: "/",
        Component: AppLayout,
        children: [
          { index: true, loader: () => redirect("/Home") },
          {
            path: "Home",
            lazy: lazyPage(() => import("../pages/HomePage")),
          },
          {
            path: "Movies",
            lazy: lazyPage(() => import("../pages/CatalogPages"), (module) => module.MoviesPage),
          },
          {
            path: "Series",
            lazy: lazyPage(() => import("../pages/CatalogPages"), (module) => module.SeriesPage),
          },
          {
            path: "Profile",
            lazy: lazyPage(() => import("../pages/ProfilePage")),
          },
          {
            path: "My-List",
            lazy: lazyPage(() => import("../pages/LibraryPage")),
          },
          {
            path: "History",
            lazy: lazyPage(() => import("../pages/HistoryPage")),
          },
          {
            path: "Downloads",
            Component: DownloadsPage,
          },
          {
            path: "Search",
            lazy: lazyPage(() => import("../pages/SearchPage")),
          },
          {
            path: "Movie/:slug",
            lazy: lazyPage(() => import("../pages/MediaRoutePage"), (module) => module.MovieRoutePage),
          },
          {
            path: "Play/:title/:code",
            lazy: lazyPage(() => import("../pages/MediaRoutePage"), (module) => module.WatchRoutePage),
          },
          {
            path: "Play/:title/:episode/:episodeTitle/:code",
            lazy: lazyPage(() => import("../pages/MediaRoutePage"), (module) => module.WatchRoutePage),
          },
          {
            path: "*",
            loader: () => redirect("/Home"),
          },
        ],
      },
    ],
  },
]);
