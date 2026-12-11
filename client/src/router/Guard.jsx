import { Navigate, useLocation } from 'react-router-dom';
import { useSession } from '../hooks/useSession';
import Denied from '../screens/public/Denied';
import { roleHomePath } from '../utils/formatDay';

export function GuestOnly({ children }) {
  const { member, loading } = useSession();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0B14] flex items-center justify-center text-sm text-[#9A9AB0]">
        Loading session...
      </div>
    );
  }

  if (member) {
    return <Navigate to={roleHomePath(member.role)} replace />;
  }

  return children;
}

export function Guard({ allowedRoles, children }) {
  const { member, loading } = useSession();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0B14] flex items-center justify-center text-sm text-[#9A9AB0]">
        Loading session...
      </div>
    );
  }

  if (!member) {
    const nextPath = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/signin?next=${nextPath}`} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(member.role)) {
    return <Denied />;
  }

  return children;
}
