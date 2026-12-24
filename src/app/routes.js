import { createBrowserRouter, redirect } from "react-router-dom";
import AppLayout from "../layouts/AppLayout";
import ProtectedRoute from "../layouts/ProtectedRoute";
import SignInPage from "../pages/SignInPage";
import RouteLoader from "../components/common/RouteLoader";
import DownloadsPage from "../pages/DownloadsPage";
import RouteErrorPage from "../components/common/RouteErrorPage";
import AdminPage from "../pages/AdminPage";
import { MoviesPage, SeriesPage } from "../pages/CatalogPages";
import HistoryPage from "../pages/HistoryPage";
import HomePage from "../pages/HomePage";
import LibraryPage from "../pages/LibraryPage";
import { MovieRoutePage, WatchRoutePage } from "../pages/MediaRoutePage";
import ProfilePage from "../pages/ProfilePage";
import SearchPage from "../pages/SearchPage";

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
      { path: "/Admin/Content", Component: AdminPage },
      { path: "/Admin/Content/Add", Component: AdminPage },
      { path: "/Admin/Content/Add/:type", Component: AdminPage },
      { path: "/Admin/Content/:id", loader: ({ params }) => redirect(`/Admin/Content/${params.id}/View`) },
      { path: "/Admin/Content/:id/View", Component: AdminPage },
      { path: "/Admin/Content/:id/Edit", Component: AdminPage },
      { path: "/Admin/Content/:id/Upload", Component: AdminPage },
      { path: "/Admin/Users", Component: AdminPage },
      {
        path: "/",
        Component: AppLayout,
        children: [
          { index: true, loader: () => redirect("/Home") },
          {
            path: "Home",
            Component: HomePage,
          },
          {
            path: "Movies",
            Component: MoviesPage,
          },
          {
            path: "Series",
            Component: SeriesPage,
          },
          {
            path: "Profile",
            Component: ProfilePage,
          },
          {
            path: "My-List",
            Component: LibraryPage,
          },
          {
            path: "History",
            Component: HistoryPage,
          },
          {
            path: "Downloads",
            Component: DownloadsPage,
          },
          {
            path: "Search",
            Component: SearchPage,
          },
          {
            path: "Movie/Over-View/:slug",
            Component: MovieRoutePage,
          },
          {
            path: "Movie/:slug",
            Component: MovieRoutePage,
          },
          {
            path: "Movie/Play/:title/:code",
            Component: WatchRoutePage,
          },
          {
            path: "Series/Over-View/:slug",
            Component: MovieRoutePage,
          },
          {
            path: "Series/:slug",
            Component: MovieRoutePage,
          },
          {
            path: "Series/Play/:title/:episode/:episodeTitle/:code",
            Component: WatchRoutePage,
          },
          {
            path: "Play/:title/:code",
            Component: WatchRoutePage,
          },
          {
            path: "Play/:title/:episode/:episodeTitle/:code",
            Component: WatchRoutePage,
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
