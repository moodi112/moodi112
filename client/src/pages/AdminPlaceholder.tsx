import { Helmet } from "react-helmet-async";
import { useAuth } from "@/_core/hooks/useAuth";
import Navigation from "../components/Navigation";
import Footer from "../components/Footer";

export default function AdminPlaceholder() {
  const { isAuthenticated, loading } = useAuth();

  return (
    <div className="min-h-screen bg-[#f9fafb]">
      <Helmet>
        <title>Admin — OmanEvents</title>
      </Helmet>

      <Navigation />

      <main>
        {loading ? (
          <div className="py-20 text-center text-[#6b7280]">Loading...</div>
        ) : !isAuthenticated ? (
          <div className="py-20 text-center text-[#6b7280]">
            <h1 className="text-2xl font-bold text-[#111827] mb-4">Admin Dashboard</h1>
            <p>Please sign in to access the admin area.</p>
          </div>
        ) : (
          <div className="py-20 text-center text-[#6b7280]">
            <h1 className="text-2xl font-bold text-[#111827] mb-4">Admin Dashboard</h1>
            <p className="max-w-md mx-auto">
              This is a placeholder admin page. Full dashboard features will be added in a future update.
            </p>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
