import { useUserDetails } from "@/services/authentication"
import { getCurrentUser } from "@aws-amplify/auth"
import { useEffect, useState } from "react"

const useIsAuthorize = () => {
    const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null)
    const [userId, setUserId] = useState<string | null>(null)
    const [checkingUser, setCheckingUser] = useState(true)

    useEffect(() => {
        const checkUser = async () => {
            try {
                const user = await getCurrentUser()
                setUserId(user?.username || null)
                setIsAuthenticated(true)
            } catch (e) {
                console.log("Current User error", e)
                setIsAuthenticated(false)
            } finally {
                setCheckingUser(false)
            }
        }
        checkUser()
    }, [])

    const { isPending: isUserDetailsLoading } = useUserDetails(userId ?? "")
    const loading = checkingUser || (isAuthenticated && isUserDetailsLoading)
    return { isAuthenticated, loading }
}

export default useIsAuthorize
