import { Navigate, Outlet } from 'react-router'
import useIsAuthorize from '@/hooks/useIsAuthorize'
import { GlobalLoader } from '@/components/loader/GlobalLoader';
import { useAppSelector } from '@/hooks/reduxHooks';
import { DEFAULT_USER_ROUTES, matchReactRouterRoute } from '@/util';


const ProtectedRoute = () => {
    const { isAuthenticated, loading } = useIsAuthorize();
    const userDetails = useAppSelector((store) => store?.user?.details);
    // const location = useLocation();
    const isRouteAccessible = DEFAULT_USER_ROUTES?.includes(location?.pathname) || userDetails?.modules?.find((module) => matchReactRouterRoute(module.dynamic_path || module?.path || "", location?.pathname))?.permission?.can_view;
    if (loading) return <GlobalLoader /> // or a loader
    if (!isRouteAccessible) return <Navigate to="/unauthorize" />
    if ((!userDetails || !userDetails?.role?.display_name) && isAuthenticated) return <Navigate to="/download-app" />

    // return (isAuthenticated && isRouteAccessible) ? <Outlet /> : <Navigate to="/sign-in" replace />
    return isAuthenticated ? <Outlet /> : <Navigate to="/sign-in" replace />

}
export default ProtectedRoute
