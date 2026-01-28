import { lazy, Suspense } from "react"
import { Routes as DefaultRoutes, Navigate, Route } from "react-router"
import ProtectedRoute from "./ProtectedRoute"
import DiscussionDetailPage from "@/components/courses/details/discussion/Details"
const NotFound = lazy(() => import("@/components/404"))
const MainLayout = lazy(() => import("@/components/layout"))
import { GlobalLoader } from "@/components/loader/GlobalLoader"
import NfcTagDetailsPage from "@/pages/nfcTagDetails"
import NfcTagTokenPage from "@/pages/nfc-tags/nfc-tags-token"
const AuthLayout = lazy(() => import("@/components/authentication/auth-layout"))
const ChangePasswordForm = lazy(() =>
    import("@/components/authentication/change-password").then((module) => ({ default: module.ChangePasswordForm })),
)

const Login = lazy(() => import("@/pages/login"))
const UserPage = lazy(() => import("@/pages/user"))
const ReelPage = lazy(() => import("@/pages/reel"))
const RolePage = lazy(() => import("@/pages/roles"))
const TenantsPage = lazy(() => import("@/pages/tenants"))
const ProfilePage = lazy(() => import("@/pages/profile"))
const PrayersPage = lazy(() => import("@/pages/prayers"))
const CoursesPage = lazy(() => import("@/pages/courses"))
const DashboardPage = lazy(() => import("@/pages/dashboard"))
const DownloadApp = lazy(() => import("@/pages/download-app"))
const ChallangesPage = lazy(() => import("@/pages/challenges"))
const TenantStaffPage = lazy(() => import("@/pages/tenant-staff"))
const SubmittedTask = lazy(() => import("@/pages/submitted-task"))
const UserDetails = lazy(() => import("@/pages/user/userDetails"))
const CourseDetailsPage = lazy(() => import("@/pages/courseDetails"))
const ReelDetailPage = lazy(() => import("@/pages/reel/detail-page"))
const ChallengeDetail = lazy(() => import("@/pages/challengeDetails"))
const ForgotPasswordPage = lazy(() => import("@/pages/forgotPassword"))
const UnauthorizedPage = lazy(() =>
    import("@/components/unauthorize").then((module) => ({ default: module.UnauthorizedPage })),
)
const NotificationRulesPage = lazy(() => import("@/pages/notificationRules"))
const SubmittedTaskDetails = lazy(() => import("@/pages/task-submission-details"))
const Gamifications = lazy(() => import("@/components/gamifications/Gamifications"))
const CourseTaskSubmissionPage = lazy(() => import("@/pages/course-task-submissions"))
const CategoryPage = lazy(() => import("@/pages/category"))
const CourseModuleReviews = lazy(() => import("@/components/courses/module/Reviews"));
const NFCTagsPage = lazy(() => import("@/pages/nfc-tags"))
const CohortGroupsPage = lazy(() => import("@/pages/cohortsGroups"))
const CohortGroupsForumsPage = lazy(() => import("@/pages/cohortGroupsForums"))

const Routes = () => {
    return (
        <>
            <Suspense fallback={<GlobalLoader />}>
                <DefaultRoutes>
                    <Route
                        path="/sign-in"
                        element={
                            <AuthLayout>
                                <Login />
                            </AuthLayout>
                        }
                    />
                    <Route
                        path="/forgot-password"
                        element={
                            <AuthLayout>
                                <ForgotPasswordPage />
                            </AuthLayout>
                        }
                    />
                    <Route path="nfc_tags/:token/:device_id" element={<NfcTagTokenPage />} />
                    <Route
                        path="/reset-password"
                        element={
                            <AuthLayout>
                                <ChangePasswordForm title="Reset Password" />
                            </AuthLayout>
                        }
                    />
                    <Route element={<ProtectedRoute />}>
                        <Route path="/" element={<MainLayout />}>
                            <Route index element={<DashboardPage />} />
                            <Route path="tenants" element={<TenantsPage />} />
                            <Route path="roles" element={<RolePage />} />
                            <Route path="profile" element={<ProfilePage />} />
                            <Route path="users" element={<UserPage />} />
                            <Route path="users/:id" element={<UserDetails />} />
                            <Route path="tenant-staff" element={<TenantStaffPage />} />
                            <Route path="reels" element={<ReelPage />} />
                            <Route path="reels/:id" element={<ReelDetailPage />} />
                            <Route path="prayers" element={<PrayersPage />} />
                            <Route path="games" element={<CoursesPage />} />
                            <Route path="games/:id" element={<CourseDetailsPage />} />
                            <Route path="games/:id/:course_tab" element={<CourseDetailsPage />} />
                            <Route path="games/:id/submitted-task/:sectionId" element={<SubmittedTask />} />
                            <Route path="games/:id/discussion/:discussion_id" element={<DiscussionDetailPage is_course={true} />} />
                            <Route path="game/task-submissions" element={<CourseTaskSubmissionPage />} />
                            <Route path="games/:moduleId/reviews" element={<CourseModuleReviews />} />
                            <Route path="game/task-submissions/:id/details/:sectionId" element={<SubmittedTaskDetails />} />
                            <Route path="challenges" element={<ChallangesPage />} />
                            <Route path="challenges/:id" element={<ChallengeDetail />} />
                            <Route path="gamification" element={<Navigate to="/gamification/levels" />} />
                            <Route path="gamification/:type" element={<Gamifications />} />
                            <Route path="notification-rule" element={<NotificationRulesPage />} />
                            <Route path="category" element={<CategoryPage />} />
                            <Route path="nfc_tags" element={<NFCTagsPage />} />
                            <Route path="nfc_tags/:id" element={<NfcTagDetailsPage />} />
                            <Route path="cohorts-groups" element={<CohortGroupsPage />} />
                            <Route path="cohorts-groups/:id" element={<CohortGroupsForumsPage />} />
                            <Route path="cohorts-groups/:id/discussion/:discussion_id" element={<DiscussionDetailPage />} />
                        </Route>
                    </Route>
                    <Route path="/unauthorize" element={<UnauthorizedPage />} />
                    <Route path="download-app" element={<DownloadApp />} />
                    <Route path="*" element={<NotFound />} />
                </DefaultRoutes>
            </Suspense>
        </>
    )
}

export default Routes
