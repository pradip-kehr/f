import { UserCommentHistoryDataType } from "@/services/user/types";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";


const initialValue: {
    commentHistory: Partial<UserCommentHistoryDataType>
} = {
    commentHistory: {
        data: [],
        exclusive_start_key: {
            comment_id: "",
            reel_id: "",
            user_id: ""
        }
    }
}
const commentHistoryStore = createSlice({
    initialState: initialValue,
    name: "userCommentHistory",
    reducers: {
        setUserCommentHistory(state, actions: PayloadAction<Partial<UserCommentHistoryDataType>>) {
            return {
                ...state,
                commentHistory: {
                    ...state?.commentHistory,
                    ...actions.payload
                }
            }
        }
    }
})

export const { setUserCommentHistory } = commentHistoryStore.actions;
export default commentHistoryStore.reducer;