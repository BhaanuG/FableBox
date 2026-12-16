import { createBrowserRouter, redirect } from "react-router-dom";
import AppLayout from "../layouts/AppLayout";
import ProtectedRoute from "../layouts/ProtectedRoute";
import SignInPage from "../pages/SignInPage";
import RouteLoader from "../components/common/RouteLoader";
import DownloadsPage from "../pages/DownloadsPage";
import RouteErrorPage from "../components/common/RouteErrorPage";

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
      { path: "/Admin/Content", lazy: async () => ({ Component: (await import("../pages/AdminPage")).default }) },
      { path: "/Admin/Content/Add", lazy: async () => ({ Component: (await import("../pages/AdminPage")).default }) },
      { path: "/Admin/Content/Add/:type", lazy: async () => ({ Component: (await import("../pages/AdminPage")).default }) },
      { path: "/Admin/Content/:id", loader: ({ params }) => redirect(`/Admin/Content/${params.id}/View`) },
      { path: "/Admin/Content/:id/View", lazy: async () => ({ Component: (await import("../pages/AdminPage")).default }) },
      { path: "/Admin/Content/:id/Edit", lazy: async () => ({ Component: (await import("../pages/AdminPage")).default }) },
      { path: "/Admin/Content/:id/Upload", lazy: async () => ({ Component: (await import("../pages/AdminPage")).default }) },
      { path: "/Admin/Users", lazy: async () => ({ Component: (await import("../pages/AdminPage")).default }) },
      {
        path: "/",
        Component: AppLayout,
        children: [
          { index: true, loader: () => redirect("/Home") },
          {
            path: "Home",
            lazy: async () => ({ Component: (await import("../pages/HomePage")).default }),
          },
          {
            path: "Movies",
            lazy: async () => ({ Component: (await import("../pages/CatalogPages")).MoviesPage }),
          },
          {
            path: "Series",
            lazy: async () => ({ Component: (await import("../pages/CatalogPages")).SeriesPage }),
          },
          {
            path: "Profile",
            lazy: async () => ({ Component: (await import("../pages/ProfilePage")).default }),
          },
          {
            path: "My-List",
            lazy: async () => ({ Component: (await import("../pages/LibraryPage")).default }),
          },
          {
            path: "History",
            lazy: async () => ({ Component: (await import("../pages/HistoryPage")).default }),
          },
          {
            path: "Downloads",
            Component: DownloadsPage,
          },
          {
            path: "Search",
            lazy: async () => ({ Component: (await import("../pages/SearchPage")).default }),
          },
          {
            path: "Movie/:slug",
            lazy: async () => ({
              Component: (await import("../pages/MediaRoutePage")).MovieRoutePage,
            }),
          },
          {
            path: "Play/:title/:code",
            lazy: async () => ({
              Component: (await import("../pages/MediaRoutePage")).WatchRoutePage,
            }),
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
