// import { Users } from "../../models";
// import { ChatUsers } from "../../models";
import { Users } from "../../db/models/Users";
import { ChatUsers } from "../../db/models/ChatUsers";
import { addCustomLog } from "../helper/addCustomeLog";

export const toggleFavouriteChat = async (target_user_id: string, username: string) => {
    try {
        // 1. Authenticate the user
        const userData = await Users.findOne({ where: { username } })
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "user not found"
            }
        }

        // Find if the chat relationship already exists
        const existingChatUser = await ChatUsers.findOne({
            where: {
                actor_id: user.id,
                target_user_id: target_user_id,
            },
        });

        if (existingChatUser) {
            // If it exists, toggle the is_favourite status
            await existingChatUser.update({ is_favourite: !existingChatUser.is_favourite });

            return {
                success: true,
                message: `chat ${existingChatUser.is_favourite ? 'Favourited' : 'unFavourited'}`
            }
        } else {
            // If it doesn't exist, create a new record and set it as a favourite
            await ChatUsers.create({
                actor_id: user.id,
                target_user_id: target_user_id,
                is_favourite: true,
            });
        }

        return {
            success: true,
            message: "chat favourited"
        }
    } catch (error) {
        console.info("error in toggleFavouriteChat", error);
        const customLogData = {
            service_type: "toggleFavouriteChat",
            type: "toggle_favourite_chat_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "unable to favourite chat"
        }
    }
}

export const toggleMuteChat = async (target_user_id: string, username: string) => {
    try {
        // 1. Authenticate the user
        const userData = await Users.findOne({ where: { username } })
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "user not found"
            }
        }

        // Find if the chat relationship already exists
        const existingChatUser = await ChatUsers.findOne({
            where: {
                actor_id: user.id,
                target_user_id,
            },
        });

        if (existingChatUser) {
            // If it exists, toggle the is_muted status
            await existingChatUser.update({ is_muted: !existingChatUser.is_muted });

            return {
                success: true,
                message: `chat ${existingChatUser.is_muted ? 'Muted' : 'unMuted'}`
            }
        } else {
            // If it doesn't exist, create a new record and set it as a muted
            await ChatUsers.create({
                actor_id: user.id,
                target_user_id,
                is_muted: true,
            });
        }

        return {
            success: true,
            message: "Chat Muted"
        }
    } catch (error) {
        console.error("error in toggleMuteChat", error);

        const customLogData = {
            service_type: "toggleMuteChat",
            type: "toggle_mute_chat_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);

        return {
            success: false,
            message: "unable to mute chat"
        }
    }
}
