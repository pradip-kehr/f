import { TenantStaffDataType } from "@/services/tenant-staff/types";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";


const initialValue: {
    details: Partial<TenantStaffDataType>
} = {
    details: {}
}
const userStore = createSlice({
    initialState: initialValue,
    name: "userDetails",
    reducers: {
        setUserDetails(state, actions: PayloadAction<Partial<TenantStaffDataType>>) {
            return {
                ...state,
                details: {
                    ...state?.details,
                    ...actions.payload
                }
            }
        }
    }
})

export const { setUserDetails } = userStore.actions;
export default userStore.reducer;