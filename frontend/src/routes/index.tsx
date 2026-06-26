import { createBrowserRouter } from "react-router-dom";

import BookPage from "../pages/book";
import RolePage from "../pages/role";
import UserPage from "../pages/user";
import LoginPage from "../pages/login";
import AuthorPage from "../pages/author";
import ProfilePage from "../pages/profile";
import CategoryPage from "../pages/category";
import AppLayout from "../layouts/AppLayout";
import AuthLayout from "../layouts/AuthLayout";
import AdminRoute from "../layouts/AdminRoute";
import DashboardPage from "../pages/dashboard";
import BorrowRecordsPage from "../pages/borrowRecord";

export const router = createBrowserRouter([
  {
    element: <AuthLayout />,
    children: [{ path: "/login", element: <LoginPage /> }],
  },
  {
    element: <AppLayout />,
    children: [
      { path: "/", element: <DashboardPage /> },
      { path: "/dashboard", element: <DashboardPage /> },
      { path: "/books", element: <BookPage /> },
      { path: "/categories", element: <CategoryPage /> },
      { path: "/profile", element: <ProfilePage /> },
      { path: "/authors", element: <AuthorPage /> },
      {
        element: <AdminRoute />,
        children: [
          { path: "/users", element: <UserPage /> },
          { path: "/roles", element: <RolePage /> },
          { path: "/borrow", element: <BorrowRecordsPage /> },
        ],
      },
    ],
  },
]);
