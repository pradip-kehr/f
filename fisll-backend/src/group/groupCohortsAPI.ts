// import { Groups, Users } from "../../models";
// import { GroupMembers } from "../../models/GroupMembers";
import { Groups } from "../../db/models/Groups";
import { Users } from "../../db/models/Users";
import { GroupMembers } from "../../db/models/GroupMembers";
import { agoraAPI } from "../comman/constance";
import { sendNotifications } from "../tenantUser/createNewUser";
import { formatNames } from "./groupAPI";
import { createGroupRequests, GROUP_MEMBER_ROLE, GROUP_MEMBER_STATE, GROUP_TYPE } from "./groupsType";
import { addCustomLog } from "../helper/addCustomeLog";

export const createCohortGroup = async ({ name, description, avatar, member, allow_member_leave, admin_only, allow_forum, allow_member_forum }: createGroupRequests, username: string) => {
    try {
        console.info("createCohortGroup REq", name, description, avatar, member, allow_member_leave, admin_only, allow_forum, allow_member_forum);
        // 1. Authorize the creator
        const userData = await Users.findOne({ where: { username: username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found"
            }
        }
        // Check for the member (At least one member should be in the ARRAY)
        if (member.length === 0) {
            return {
                success: false,
                message: "At least one member need to be added in the group"
            }
        }
        // Create Group with Agora REST APIs
        const member_chat_ids = member.map(item => item.chat_id);

        const create_group_res = agoraAPI(`/chatgroups`, {
            groupname: name,
            desc: description,
            public: true,
            maxusers: 300,
            owner: user.agora_user_id,
            members: member_chat_ids
        }, { method: 'POST' });
        const memeber_dataPro = Users.findAll({
            where: {
                id: member.map(item => item.user_id)
            }
        });
        const [create_response, memberData] = await Promise.all([create_group_res, memeber_dataPro]);
        const member_data = memberData.map((m) => m.toJSON());

        console.info("Group created in Agora:", create_response.data);

        if (create_response.status !== 200) {
            console.info(create_response.statusText, "Agora Response");
            return {
                success: false,
                message: "Unable to create group in agora"
            }
        }
        // add the create group message to the chat for info
        const createChatRes = await agoraAPI(
            `/messages/chatgroups`,
            {
                from: user.agora_user_id,
                to: [create_response.data.data.groupid],
                type: "txt",
                need_group_ack: false,
                body: {
                    msg: `created this group`
                },
                roam_ignore_users: [],
                ext: {
                    type: "system_create_group",
                    actor_id: user.agora_user_id,
                    actor_name: user.display_name,
                    user_id: user?.id
                },
                routetype: "ROUTE_ROAM"
            },
            { method: "POST" }
        );
        console.info("create chat createCohortGroup", createChatRes);
        // add message for each member added

        const addMemberName = formatNames(
            member_data.map((m) => m.display_name)
        );
        await agoraAPI(
            `/messages/chatgroups`,
            {
                from: user.agora_user_id,
                to: [create_response.data.data.groupid],
                type: "txt",
                need_group_ack: false,
                need_sync: true,
                body: {
                    msg: `added ${addMemberName} to the group`
                },
                roam_ignore_users: [],
                ext: {
                    type: "system_add_member",
                    actor_id: user.agora_user_id,
                    actor_name: user.display_name,
                    user_id: user?.id
                },
                routetype: "ROUTE_ROAM"
            },
            { method: "POST" }
        )


        const group = await Groups.create({
            name,
            description,
            avatar,
            created_by: user.id,
            avatar_proccess: avatar ? 'pending' : 'completed',
            total_members: member.length + 1,
            type: GROUP_TYPE.COHORT,
            admin_only,
            allow_member_leave,
            agora_channel_id: create_response.data.data.groupid,
            allow_forum,
            allow_member_forum: allow_forum ? allow_member_forum : false
        });
        if (avatar) {
            const asset_domain = process.env.PROFILE_DOMAIN || "";
            group.avatar = `${asset_domain}/${avatar}`;
        }
        // Add a Group Creator as a Member (Promise)
        const group_creator_promise = GroupMembers.create({
            group_id: group.id,
            user_id: user.id,
            role: GROUP_MEMBER_ROLE.OWNER,
            state: GROUP_MEMBER_STATE.JOINED
        });

        // Add another Group member(s)
        const group_members_promise = GroupMembers.bulkCreate(member.map((member) => ({
            group_id: group.id,
            user_id: member.user_id,
            role: GROUP_MEMBER_ROLE.MEMBER,
            state: GROUP_MEMBER_STATE.JOINED
        })));
        const sendNotifi = sendNotifications({
            userIds: member_data.map(m => m.id),
            title: user.display_name,
            body: `added you to group ${group.name}`,
            extra: JSON.stringify({
                'type': 'chat',
                'id': group.id,
                'conversationType': 'GROUP',
                'group_id': group.agora_channel_id,
                'group_name': group?.name || '',
            })
        },
            user.username
        );
        // Resolve all promises of members
        await Promise.all([group_creator_promise, group_members_promise, sendNotifi]);
        return {
            success: true,
            message: "Cohort Group created successfully",
            data: {
                id: group.id,
                name: group.name,
                description: group.description,
                avatar: group.avatar,
                created_by: user.id,
                total_members: Number(group.total_members),
                agora_channel_id: create_response.data.data.groupid
            }
        }
    } catch (error) {
        console.error("Create Cohort Group Error", error);
        const customLogData = {
            service_type: "createCohortGroup",
            type: "create_cohort_group_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Unable to create cohort group"
        }
    }
}


