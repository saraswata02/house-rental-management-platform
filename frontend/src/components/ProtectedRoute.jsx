import { Navigate } from "react-router-dom";

/**
 * ProtectedRoute — wraps a page and redirects to /login if the user is not logged in.
 * Optionally enforces a required role ('tenant' or 'landlord').
 */
function ProtectedRoute({ children, requiredRole, allowIncompleteProfile = false }) {
  const user = JSON.parse(localStorage.getItem("user") || "null");

  if (!user || !user.token) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to={user.role === "landlord" ? "/owner-dashboard" : "/tenant-dashboard"} replace />;
  }

  if (!user.profileCompleted && !allowIncompleteProfile) {
    return <Navigate to={user.role === "landlord" ? "/owner-profile" : "/tenant-profile"} replace />;
  }

  return children;
}

export default ProtectedRoute;
