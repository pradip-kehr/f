import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
// import { BlockFriends, ChatUsers, Users, GroupMembers, } from "../../models";
import { BlockFriends } from "../../db/models/BlockFriends";
import { ChatUsers } from "../../db/models/ChatUsers";
import { Users } from "../../db/models/Users";
import { GroupMembers } from "../../db/models/GroupMembers";
// import { Groups } from "../../models/Groups";
import { Groups } from "../../db/models/Groups";
import { AddRemoveGroupMemberRequest, createGroupRequests, createJournalReq, deleteConversationMessagesRequest, getGroupReportsRequest, getGroupsListRequest, getJournalsRequest, GROUP_LEAVE_REQUESTS_STATUS, GROUP_MEMBER_ROLE, GROUP_MEMBER_STATE, GROUP_TYPE, GroupDetails, leaveGroupRequest, promoteToAdminRequest, reportGroupRequest, updateGroupRequest } from "./groupsType";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { col, fn, literal, Op, where } from "sequelize";
import { agoraAPI } from "../comman/constance";
import { createBranchIOGroupsDeepLink, getOptimizedImage, PutSignedUrlFunction, updateBranchIODeepLink } from "../helper";
// import { GroupLeaveRequests } from "../../models/GroupLeaveRequests";
// import { Reports } from "../../models/Reports";
import { GroupLeaveRequests } from "../../db/models/GroupLeaveRequests";
import { Reports } from "../../db/models/Reports";
import { sendNotifications } from "../tenantUser/createNewUser";
import axios from "axios";
// import { Journals } from "../../models";
import { Journals } from "../../db/models/Journals";
import { getAppSecrets } from "../comman/secrets";
import { addCustomLog } from "../helper/addCustomeLog";

const s3 = new S3Client({ region: process.env.AWS_REGION! });

export const createGroup = async ({ name, description, avatar, member, allow_forum, allow_member_forum }: createGroupRequests, username: string) => {
    try {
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

        const response = await agoraAPI(`/chatgroups`, {
            groupname: name,
            desc: description,
            public: true,
            maxusers: 300,
            owner: user.agora_user_id,
            members: member_chat_ids
        }, { method: 'POST' });

        console.info("Group created in Agora:", response.data);

        if (response.status !== 200) {
            console.info(response.statusText, "Agora Response");
            return {
                success: false,
                message: "Unable to create group in agora"
            }
        }

        // Create a Group in Postgres
        const group = await Groups.create({
            name,
            description,
            avatar,
            created_by: user.id,
            ...(allow_forum && { allow_forum }),
            ...(allow_member_forum && { allow_member_forum }),
            avatar_proccess: avatar ? 'pending' : 'completed',
            total_members: member.length + 1,
            type: GROUP_TYPE.PUBLIC,
            agora_channel_id: response.data.data.groupid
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

        // Create Group Invite Link
        const group_invite_link = await createBranchIOGroupsDeepLink(user.id, group.id, "chat", group.name, group.avatar, group.agora_channel_id);
        if (group_invite_link.success) {
            group.invite_link = group_invite_link.link;
            await Groups.update({ invite_link: group_invite_link.link }, { where: { id: group.id } });
        }

        // Resolve all promises of members
        await Promise.all([group_creator_promise, group_members_promise]);

        return {
            success: true,
            message: "Group created successfully",
            data: {
                ...group,
                id: group.id,
                name: group.name,
                description: group.description,
                avatar: group.avatar,
                created_by: user.id,
                admin_only: false,
                invite_link: `${group.invite_link}?type=group&group_id=${group.id}`,
                total_members: Number(group.total_members),
                agora_channel_id: response.data.data.groupid,
            }
        }
    } catch (error) {
        console.error("Create Group Error", error);

        const customLogData = {
            service_type: "createGroup",
            type: "group_created_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);

        return {
            success: false,
            message: "Unable to create group"
        }
    }
}

export async function uploadGroupProfileImage({ file_type = 'png', hash }: { group_id: string, file_type: string; hash: string }, username: string) {
    try {
        const key = `group-profile-images/temp_${new Date().getTime()}.${file_type}`; // Unique key for the image
        const params = {
            Bucket: process.env.FISLL_ASSETS_BUCKET!,
            Key: key,
            Expires: 3600 * 5,
            ContentType: `image/${file_type}`, // Set the content type based on file type
        };

        let signedUrl = '';
        const command = new PutObjectCommand({
            Bucket: params.Bucket,
            Key: params.Key,
            ContentType: params.ContentType,
            ContentMD5: hash
        });

        signedUrl = await getSignedUrl(s3, command, { expiresIn: 300 });
        console.info("Generated signed URL for Group profile image upload:", signedUrl);
        return { signedUrl: signedUrl, file_path: key };
    } catch (error) {
        console.error("Group Profile image upload failed", error);

        const customLogData = {
            service_type: "uploadGroupProfileImage",
            type: "group_profile_image_upload_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return { signedUrl: "" };
    }
}

export async function addGroupMembers({ group_id, members }: AddRemoveGroupMemberRequest, username: string) {
    try {
        if (members.length === 0) {
            return {
                success: false,
                message: "At least one member required"
            }
        }

        // Authorize the user
        const userData = await Users.findOne({ where: { username: username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found"
            }
        }

        // Check that the current user is ADMIN/OWNER or not.
        const isAdmin = await GroupMembers.findOne({ where: { group_id: group_id, user_id: user.id, role: { [Op.or]: [GROUP_MEMBER_ROLE.ADMIN, GROUP_MEMBER_ROLE.OWNER] } } });
        if (!isAdmin) {
            return {
                success: false,
                message: "You're not an admin/owner of this group"
            }
        }

        const group = await Groups.findOne({ where: { id: group_id } });
        if (!group) {
            return {
                success: false,
                message: "Group not found"
            }
        }

        // Add Members into Agora Group
        const member_chat_ids = members.map(item => item.chat_id);

        const response = await agoraAPI(`/chatgroups/${group.agora_channel_id}/users`, {
            usernames: member_chat_ids
        }, { method: 'POST' });

        console.info(`Members added in Agora ${group.agora_channel_id}:`, response.data);

        if (response.status !== 200) {
            console.info(response.statusText, "Agora Response");
            return {
                success: false,
                message: "Unable to Add group members in agora"
            }
        }

        // Separate new members from existing members who are rejoining
        const memberUserIds = members.map(m => m.user_id);
        const existingGroupMembersPro = GroupMembers.findAll({
            where: {
                group_id: group_id,
                user_id: { [Op.in]: memberUserIds }
            }
        });
        // fetch the all new members info
        const newMembersDetailsPro = Users.findAll({
            where: {
                id: { [Op.in]: memberUserIds }
            }
        });
        const [existingGroupMembers, newMembersDetailsData] = await Promise.all([existingGroupMembersPro, newMembersDetailsPro]);
        const newMembersDetails = newMembersDetailsData.map((m) => m.toJSON());
        const existingUserIds = new Set(existingGroupMembers.map(m => m.user_id));
        const newMembers = members.filter(m => !existingUserIds.has(m.user_id));
        const rejoiningUserIds = Array.from(existingUserIds);

        const addMemberName = formatNames(
            newMembersDetails.map((m) => m.display_name)
        );
        const addMemberMsgPromises = agoraAPI(
            `/messages/chatgroups`,
            {
                from: user.agora_user_id,
                to: [group.agora_channel_id],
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
        const sendNotifi = sendNotifications({
            userIds: newMembersDetails.map(m => m.id),
            title: user.display_name,
            body: `added you to group ${group.name}`,
            extra: JSON.stringify({
                'type': 'chat',
                'conversationType': 'GROUP',
                'group_id': group.agora_channel_id,
                'id': group.id,
                'group_name': group?.name || '',
            })
        },
            user.username
        );
        const [_, ...memberChatRes] = await Promise.all([sendNotifi, addMemberMsgPromises,]);

        console.info("create chat and member added createCohortGroup", memberChatRes);
        const promises = [];

        // 1. Update existing members who are rejoining (e.g., from 'left' or 'banned' state)
        if (rejoiningUserIds.length > 0) {
            promises.push(GroupMembers.update(
                { state: GROUP_MEMBER_STATE.JOINED, role: GROUP_MEMBER_ROLE.MEMBER },
                { where: { group_id: group_id, user_id: { [Op.in]: rejoiningUserIds } } }
            ));
        }

        // 2. Create new entries for members who were never in the group
        if (newMembers.length > 0) {
            promises.push(GroupMembers.bulkCreate(newMembers.map((member) => ({
                group_id: group.id,
                user_id: member.user_id,
                role: GROUP_MEMBER_ROLE.MEMBER,
                state: GROUP_MEMBER_STATE.JOINED,
            }))));
        }

        await Promise.all(promises);

        // Increment the total_members count by the number of all members being added (new and rejoining)
        await Groups.increment({ total_members: members.length }, { where: { id: group_id } });

        return {
            success: true,
            message: "Members added successfully",
        }
    } catch (error) {
        console.error("Add Members Error", error);
        const customLogData = {
            service_type: "addGroupMembers",
            type: "group_members_add_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);

        return {
            success: false,
            message: "Unable to add members"
        }
    }
}

export async function removeGroupMembers({ group_id, members }: AddRemoveGroupMemberRequest, username: string) {
    try {
        if (members.length === 0) {
            return {
                success: false,
                message: "At least one member required"
            }
        }

        // Authorize the user
        const userData = await Users.findOne({ where: { username: username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found"
            }
        }

        // Check that the current user is ADMIN/OWNER or not.
        const isAdmin = await GroupMembers.findOne({ where: { group_id: group_id, user_id: user.id, role: { [Op.or]: [GROUP_MEMBER_ROLE.ADMIN, GROUP_MEMBER_ROLE.OWNER] } } });
        if (!isAdmin) {
            return {
                success: false,
                message: "You're not an admin/owner of this group"
            }
        }

        const group = await Groups.findOne({ where: { id: group_id } });
        if (!group) {
            return {
                success: false,
                message: "Group not found"
            }
        }

        // Check that any members from remove members list is owner of the group or not
        const member_ids = members.map(item => item.user_id);
        const isGroupOwner = await GroupMembers.findOne(
            {
                where: { group_id: group_id, user_id: { [Op.in]: member_ids }, role: GROUP_MEMBER_ROLE.OWNER },
                include: [{
                    model: Users,
                    as: 'user',
                    attributes: ['id', 'agora_user_id'],
                    required: false
                }],
                raw: true,
                nest: true
            }
        );

        if (isGroupOwner) {
            // Call the AGORA API to transfer the ownership
            const transferOwnershipRes = await transferOwnership(group?.agora_channel_id, user.agora_user_id);
            if (!transferOwnershipRes.success) {
                return transferOwnershipRes;
            }

            // Update the group member role in database as well
            await GroupMembers.update({ role: GROUP_MEMBER_ROLE.OWNER }, { where: { group_id: group_id, user_id: user.id } });
        }

        // Remove Members From Agora Group
        const member_chat_ids = members.map(item => item.chat_id);
        const response = await agoraAPI(`/chatgroups/${group.agora_channel_id}/users/${member_chat_ids.join(',')}`, null, { method: 'DELETE' });

        console.info(`Members removed from Agora ${group.agora_channel_id}:`, response.data);
        if (response.status !== 200) {
            console.info(response.statusText, "Agora Response");
            return {
                success: false,
                message: "Unable to remove group members in agora"
            }
        }
        const memberUserIds = members.map(m => m.user_id);
        const newMembersDetailsPro = Users.findAll({
            where: {
                id: { [Op.in]: memberUserIds }
            }
        });
        // remove members into Group members Table
        const group_members_promise = GroupMembers.update({
            state: GROUP_MEMBER_STATE.BANNED
        }, {
            where: {
                group_id: group_id,
                user_id: { [Op.in]: memberUserIds }
            }
        })

        const [_, memberDetailsData] = await Promise.all([group_members_promise, newMembersDetailsPro]);
        const memberDetails = memberDetailsData.map((m) => m.toJSON());
        const addMemberMsgPromises = memberDetails.map((m) =>
            agoraAPI(
                `/messages/chatgroups`,
                {
                    from: user.agora_user_id,
                    to: [group.agora_channel_id],
                    type: "txt",
                    need_group_ack: false,
                    need_sync: true,
                    body: {
                        msg: `removed ${m.display_name} from the group`
                    },
                    roam_ignore_users: [],
                    ext: {
                        type: "system_remove_member",
                        actor_id: user.agora_user_id,
                        actor_name: user.display_name,
                        user_id: user?.id
                    },
                    routetype: "ROUTE_ROAM"
                },
                { method: "POST" }
            )
        );
        const addremoveMemberRes = await Promise.all([...addMemberMsgPromises]);
        console.info("remove member chat removeGroupMembers", addremoveMemberRes);
        // Increment the total_members from the group
        await Groups.increment({ total_members: -(members.length) }, { where: { id: group_id } });

        return {
            success: true,
            message: "Members removed successfully",
        }
    } catch (error) {
        console.error("Remove Members Error", error);
        const customLogData = {
            service_type: "removeGroupMembers",
            type: "group_members_removed_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Unable to remove members"
        }
    }
}

export const deleteGroup = async (group_id: string, username: string) => {
    try {
        console.info(group_id, "GROUP ID")
        // 1. Authorize the user
        const userData = await Users.findOne({ where: { username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found"
            }
        }

        // Check if the group exists
        const group = await Groups.findOne({ where: { id: group_id } });
        if (!group) {
            return {
                success: false,
                message: "Group not found"
            }
        }
        if (group.type === GROUP_TYPE.COHORT) {
            // if this is the cohort group, delete it directly without checking the members
            return await destroyGroup(group_id, group.agora_channel_id);
        }

        // Check How many members left in the group.
        const member = await GroupMembers.findAll({ where: { group_id, state: GROUP_MEMBER_STATE.JOINED } });

        // Check if current member is admin/owner or not
        const isAdmin = member.find(m => m.user_id === user.id && (m.role === GROUP_MEMBER_ROLE.ADMIN || m.role === GROUP_MEMBER_ROLE.OWNER))
        if (!isAdmin) {
            return {
                success: false,
                message: "You're not an admin/owner of this group"
            }
        }

        console.info(member, "MEMBERSS");
        if (member.length > 1) {
            return {
                success: false,
                message: "You can't delete the group because there's another member/admin in the group"
            }
        }

        // Call the Agora API to delete the group
        return await destroyGroup(group_id, group.agora_channel_id);
        // const deleteGroupRes = await agoraAPI(`/chatgroups/${group.agora_channel_id}`, null, { method: 'DELETE' });
        // console.log(deleteGroupRes, "Delete Group Res");
        // if (deleteGroupRes.status !== 200) {
        //     console.log(deleteGroupRes, "Agora Response");
        //     return {
        //         success: false,
        //         message: "Unable to delete group in agora"
        //     }
        // }
        //
        // // Delete group from database
        // await Groups.destroy({ where: { id: group_id }, force: true });
        // await GroupMembers.destroy({ where: { group_id } });
        // await GroupLeaveRequests.destroy({ where: { group_id } });
        //
        // return {
        //     success: true,
        //     message: "Group deleted successfully",
        // }
    } catch (error) {
        console.error("Delete Group Error", error);
        const customLogData = {
            service_type: "deleteGroup",
            type: "delete_group_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Unable to delete group"
        }
    }
}

const destroyGroup = async (group_id: string, agora_channel_id: string) => {
    // Call the Agora API to delete the group
    const deleteGroupRes = await agoraAPI(`/chatgroups/${agora_channel_id}`, null, { method: 'DELETE' });
    console.info(deleteGroupRes, "Delete Group Res");
    if (deleteGroupRes.status !== 200) {
        console.info(deleteGroupRes, "Agora Response");
        return {
            success: false,
            message: "Unable to delete group in agora"
        }
    }

    // Delete group from database
    await Groups.destroy({ where: { id: group_id }, force: true });
    await GroupMembers.destroy({ where: { group_id } });
    await GroupLeaveRequests.destroy({ where: { group_id } });

    return {
        success: true,
        message: "Group deleted successfully",
    }
}

export const leaveGroup = async (group_id: string, username: string) => {
    try {
        // 1. Authorize the user
        const userData = await Users.findOne({ where: { username: username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found"
            }
        }

        // Get the Group Details
        const group = await Groups.findOne({ where: { id: group_id }, });

        // Check if member or not
        const member = await GroupMembers.findOne({ where: { group_id: group_id, user_id: user.id } });
        if (!member) {
            return {
                success: false,
                message: "You are not a member/admin of this group",
            }
        }

        // Check if GROUP_TYPE is COHORT
        if (group?.type === GROUP_TYPE.COHORT && !group.allow_member_leave) {
            const existingGroupLeaveReq = await GroupLeaveRequests.findOne({ where: { group_id: group_id, user_id: user.id, status: GROUP_LEAVE_REQUESTS_STATUS.PENDING } });
            if (existingGroupLeaveReq) {
                return {
                    success: false,
                    message: "Already requested!!"
                }
            }

            // Request the admin to leave the cohort
            await GroupLeaveRequests.create({ group_id: group_id, user_id: user.id });

            return {
                success: true,
                message: "Leave Request sent to Admin"
            }
        }

        // Check for the owner's case
        if (member.role === GROUP_MEMBER_ROLE.OWNER) {
            // Get the other ADMINS
            const adminInstances = await GroupMembers.findAll(
                {
                    where: { group_id: group_id, role: GROUP_MEMBER_ROLE.ADMIN, state: GROUP_MEMBER_STATE.JOINED },
                    include: [{
                        model: Users,
                        as: 'user',
                        attributes: ['id', 'agora_user_id'],
                        required: false
                    }],
                    // raw: true,
                    nest: true
                }
            ) as any;
            const admins = adminInstances.map((admin: any) =>
                admin.get({ plain: true })
            );
            console.info("ADMINS LIST", admins);
            if (admins.length === 0) {
                return {
                    success: false,
                    message: "There's' no other admin in the group"
                }
            }

            if (admins.length > 0) {
                // Get the first joined admin based on createdAt field
                const first_joined_admin = admins.sort((a: any, b: any) => a.createdAt - b.createdAt)[0];
                console.info("First Joined Admin", first_joined_admin);

                // Call the AGORA API to transfer the ownership
                const transferOwnershipRes = await agoraAPI(`/chatgroups/${group?.agora_channel_id}`, {
                    newowner: first_joined_admin.user.agora_user_id
                }, { method: 'PUT' });

                if (transferOwnershipRes.status !== 200) {
                    console.info(transferOwnershipRes.statusText, "Agora Response");
                    return {
                        success: false,
                        message: "Unable to transfer group ownership from agora"
                    }
                }

                // Update the group member role in database as well
                await GroupMembers.update({ role: GROUP_MEMBER_ROLE.OWNER }, { where: { group_id: group_id, user_id: first_joined_admin.user.id } });
            }
        }

        // Call the AGORA API to remove the member from the group.
        const response = await agoraAPI(`/chatgroups/${group?.agora_channel_id}/users/${user.agora_user_id}`, null, { method: 'DELETE' });

        if (response.status !== 200) {
            console.info(response.statusText, "Agora Response");
            return {
                success: false,
                message: "Unable to remove group members from agora"
            }
        }
        console.info(`Members removed from Agora ${group?.agora_channel_id}:`, response.data);

        const updateGroupPro = GroupMembers.update({ state: GROUP_MEMBER_STATE.LEFT }, { where: { group_id: group_id, user_id: user.id } });
        const decreaseGroupMemberPro = Groups.increment({ total_members: -1 }, { where: { id: group_id } });
        const removeMsgPro = agoraAPI(
            `/messages/chatgroups`,
            {
                from: user.agora_user_id,
                to: [group?.agora_channel_id],
                type: "txt",
                need_group_ack: false,
                need_sync: true,
                body: {
                    msg: `left the group`
                },
                roam_ignore_users: [],
                ext: {
                    type: "system_remove_member",
                    actor_id: user.agora_user_id,
                    actor_name: user.display_name,
                    user_id: user?.id
                },
                routetype: "ROUTE_ROAM"
            },
            { method: "POST" }
        )
        await Promise.all([updateGroupPro, decreaseGroupMemberPro, removeMsgPro]);
        return {
            success: true,
            message: "Left the group successfully",
        }
    } catch (error) {
        console.error("Leave Group Error", error);
        const customLogData = {
            service_type: "leaveGroup",
            type: "group_left_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Unable to leave group"
        }
    }
}

export const updateGroup = async ({ group_id, name, description, avatar, admin_only, allow_member_leave, allow_forum, allow_member_forum }: updateGroupRequest, username: string) => {
    try {
        console.info({ group_id, name, description, avatar, admin_only, allow_member_leave, allow_forum, allow_member_forum }, "UPDATE GROUP");
        // 1. Authorize the user
        const userData = await Users.findOne({ where: { username: username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found",
                data: null
            }
        }

        // Check if there is Group
        const group = await Groups.findOne({ where: { id: group_id } });
        if (!group) {
            return {
                success: false,
                message: "Group not found",
                data: null
            }
        }

        // Check that current user is the member of the group & state should be joined.
        const member = await GroupMembers.findOne({ where: { group_id: group_id, user_id: user.id, state: GROUP_MEMBER_STATE.JOINED } });
        if (!member) {
            return {
                success: false,
                message: "You are not a member of this group",
                data: null
            }
        }

        // Update the Group (Make sure that only update those fields which is in the payload)
        const updatePayload: { name?: string, description?: string, avatar?: string, avatar_process?: string, admin_only?: boolean, allow_forum?: boolean, allow_member_forum?: boolean } = {};
        if (name) updatePayload.name = name;
        if (description) updatePayload.description = description;
        if (avatar) {
            updatePayload.avatar = avatar;
            updatePayload.avatar_process = 'pending';
        }
        if (admin_only !== undefined) updatePayload.admin_only = admin_only;
        if (allow_forum !== undefined) updatePayload.allow_forum = allow_forum;
        if (allow_member_forum !== undefined) updatePayload.allow_member_forum = allow_member_forum;

        const optimizedAvatar = avatar ? `${process.env.PROFILE_DOMAIN}/${avatar}` : (group.avatar ? `${process.env.PROFILE_DOMAIN}/${group.avatar}` : null);

        // Call the AGORA API to update the group
        const response = await agoraAPI(`/chatgroups/${group?.agora_channel_id}`, {
            ...(updatePayload.name && { groupname: updatePayload.name }),
            ...(updatePayload.description && { description: updatePayload.description })
        }, { method: 'PUT' });

        if (response.status !== 200) {
            console.error(response.statusText, "Agora Response");
            return {
                success: false,
                message: "Unable to update group in agora",
                data: null
            }
        }
        console.info("group updated in agora");

        await Groups.update({
            ...updatePayload,
            ...(typeof allow_member_leave === 'boolean' && { allow_member_leave }),
        }, { where: { id: group_id } });
        const updateGroupInfo = [];
        if (!!updatePayload.name && group.name !== updatePayload.name) {
            updateGroupInfo.push(agoraAPI(
                `/messages/chatgroups`,
                {
                    from: user.agora_user_id,
                    to: [group.agora_channel_id],
                    type: "txt",
                    need_group_ack: false,
                    need_sync: true,
                    body: {
                        msg: `change group name from ${group.name} to ${updatePayload.name}`
                    },
                    roam_ignore_users: [],
                    ext: {
                        type: "system_update_group",
                        actor_id: user.agora_user_id,
                        actor_name: user.display_name,
                        user_id: user?.id
                    },
                    routetype: "ROUTE_ROAM"
                },
                { method: "POST" }
            ));
        }
        if ((!!group.admin_only) && (typeof admin_only === "boolean" && !admin_only)) {
            updateGroupInfo.push(agoraAPI(
                `/messages/chatgroups`,
                {
                    from: user.agora_user_id,
                    to: [group.agora_channel_id],
                    type: "txt",
                    need_group_ack: false,
                    need_sync: true,
                    body: {
                        msg: `changed this group's settings to allow all members to send messages to this group`
                    },
                    roam_ignore_users: [],
                    ext: {
                        type: "system_update_group",
                        actor_id: user.agora_user_id,
                        actor_name: user.display_name,
                        user_id: user?.id
                    },
                    routetype: "ROUTE_ROAM"
                },
                { method: "POST" }
            ));
        }
        if (allow_forum !== undefined && allow_forum !== group.allow_forum) {
            updateGroupInfo.push(agoraAPI(
                `/messages/chatgroups`,
                {
                    from: user.agora_user_id,
                    to: [group.agora_channel_id],
                    type: "txt",
                    need_group_ack: false,
                    need_sync: true,
                    body: {
                        msg: `changed this group's settings to ${allow_forum ? 'allow' : 'disallow'} forum`
                    },
                    roam_ignore_users: [],
                    ext: {
                        type: "system_update_group",
                        actor_id: user.agora_user_id,
                        actor_name: user.display_name,
                        user_id: user?.id
                    },
                    routetype: "ROUTE_ROAM"
                },
                { method: "POST" }
            ));
        }
        if (allow_forum === undefined && allow_member_forum !== undefined && allow_member_forum !== group.allow_member_forum) {
            updateGroupInfo.push(agoraAPI(
                `/messages/chatgroups`,
                {
                    from: user.agora_user_id,
                    to: [group.agora_channel_id],
                    type: "txt",
                    need_group_ack: false,
                    need_sync: true,
                    body: {
                        msg: `changed this group's settings to ${allow_member_forum ? 'allow' : 'disallow'} members to create forum`
                    },
                    roam_ignore_users: [],
                    ext: {
                        type: "system_update_group",
                        actor_id: user.agora_user_id,
                        actor_name: user.display_name,
                        user_id: user?.id
                    },
                    routetype: "ROUTE_ROAM"
                },
                { method: "POST" }
            ));
        }
        if ((!group.admin_only) && (!!admin_only)) {
            updateGroupInfo.push(agoraAPI(
                `/messages/chatgroups`,
                {
                    from: user.agora_user_id,
                    to: [group.agora_channel_id],
                    type: "txt",
                    need_group_ack: false,
                    need_sync: true,
                    body: {
                        msg: `changed this group's settings to allow only admins to send messages to this group`
                    },
                    roam_ignore_users: [],
                    ext: {
                        type: "system_update_group",
                        actor_id: user.agora_user_id,
                        actor_name: user.display_name,
                        user_id: user?.id
                    },
                    routetype: "ROUTE_ROAM"
                },
                { method: "POST" }
            ));
        }
        if ((!!group.allow_member_leave) && (typeof allow_member_leave === 'boolean') && (!allow_member_leave)) {
            updateGroupInfo.push(agoraAPI(
                `/messages/chatgroups`,
                {
                    from: user.agora_user_id,
                    to: [group.agora_channel_id],
                    type: "txt",
                    need_group_ack: false,
                    need_sync: true,
                    body: {
                        msg: `changed this group's settings to without admin permission user can't leave from this group`
                    },
                    roam_ignore_users: [],
                    ext: {
                        type: "system_update_group",
                        actor_id: user.agora_user_id,
                        actor_name: user.display_name,
                        user_id: user?.id
                    },
                    routetype: "ROUTE_ROAM"
                },
                { method: "POST" }
            ));
        }
        if ((!group.allow_member_leave) && (!!allow_member_leave)) {
            updateGroupInfo.push(agoraAPI(
                `/messages/chatgroups`,
                {
                    from: user.agora_user_id,
                    to: [group.agora_channel_id],
                    type: "txt",
                    need_group_ack: false,
                    need_sync: true,
                    body: {
                        msg: `changed this group's settings to user can leave this group without admin permission`
                    },
                    roam_ignore_users: [],
                    ext: {
                        type: "system_update_group",
                        actor_id: user.agora_user_id,
                        actor_name: user.display_name,
                        user_id: user?.id
                    },
                    routetype: "ROUTE_ROAM"
                },
                { method: "POST" }
            ));
        }
        if (updatePayload?.avatar) {
            updateGroupInfo.push(agoraAPI(
                `/messages/chatgroups`,
                {
                    from: user.agora_user_id,
                    to: [group.agora_channel_id],
                    type: "txt",
                    need_group_ack: false,
                    need_sync: true,
                    body: {
                        msg: `change group avatar`
                    },
                    roam_ignore_users: [],
                    ext: {
                        type: "system_update_group",
                        actor_id: user.agora_user_id,
                        actor_name: user.display_name,
                        user_id: user?.id
                    },
                    routetype: "ROUTE_ROAM"
                },
                { method: "POST" }
            ));
        }

        const updateGroupRes = await Promise.all(updateGroupInfo);
        console.info("update group chat updateGroup", updateGroupRes);
        if (avatar) {
            const payload = {
                group_id: group.id,
                groupTitle: group.name,
                thumbnailUrl: optimizedAvatar,
                type: group.type,
                group_agora_id: group.agora_channel_id
            }
            await updateBranchIODeepLink(user.id, group.invite_link, payload);
        }

        return {
            success: true,
            message: "Group updated successfully",
            data: {
                ...group,
                id: group.id,
                name: name || group.name,
                description: description || group.description,
                admin_only: admin_only !== undefined ? admin_only : group.admin_only,
                invite_link: `${group.invite_link}?type=group&group_id=${group.id}`,
                avatar: optimizedAvatar,
                created_by: group.created_by,
                total_members: group.total_members,
                agora_channel_id: group.agora_channel_id
            }
        }
    } catch (error) {
        console.error("Update Group Error", error);

        const customLogData = {
            service_type: "updateGroup",
            type: "group_updated_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);

        return {
            success: false,
            message: "Unable to update group",
            data: null
        }
    }
}

const basicChecksForAdmin = async ({ group_id, member }: promoteToAdminRequest, username: string) => {
    // 1. Authorize the user
    const userData = await Users.findOne({ where: { username: username } });
    const user = userData?.toJSON()
    if (!user) {
        return {
            success: false,
            message: "User not found"
        }
    }

    // Get the Group Details
    const group = await Groups.findOne({ where: { id: group_id }, attributes: ['agora_channel_id'] });
    if (!group) {
        return {
            success: false,
            message: "Group not found"
        }
    }

    if (group.type === GROUP_TYPE.COHORT) {
        return {
            success: false,
            message: "Cannot promote/demote member in Cohort group type"
        }
    }

    // Check if both the current user and the target member are in the group
    const groupMembers = await GroupMembers.findAll({
        include: [
            {
                model: Users,
                as: 'user',
                required: false
            }
        ],
        where: {
            group_id: group_id,
            user_id: { [Op.in]: [user.id, member.user_id] },
            state: GROUP_MEMBER_STATE.JOINED,
        }
    });

    const currentUserAsMember = groupMembers.find(m => m.user_id === user.id);
    const targetMember = groupMembers.find(m => m.user_id === member.user_id);

    if (!currentUserAsMember) {
        return {
            success: false,
            message: "You are not a member of this group."
        };
    }

    // Check if the current user is an admin or owner
    if (currentUserAsMember.role !== GROUP_MEMBER_ROLE.ADMIN && currentUserAsMember.role !== GROUP_MEMBER_ROLE.OWNER) {
        return {
            success: false,
            message: "You do not have permission to promote members in this group."
        };
    }

    if (!targetMember) {
        return {
            success: false,
            message: "The user you are trying to promote is not a member of this group."
        };
    }

    return { success: true, user, group, currentUserAsMember, targetMember, message: "" };
}

export const promoteToAdmin = async ({ group_id, member }: promoteToAdminRequest, username: string) => {
    try {
        const isValid = await basicChecksForAdmin({ group_id, member }, username);
        if (!isValid.success) {
            return isValid;
        }

        const { group, targetMember, user } = isValid;

        // Call Agora API to promote the member to admin
        const response = await agoraAPI(`/chatgroups/${group?.agora_channel_id}/admin`, {
            newadmin: member.chat_id
        }, { method: 'POST' });

        if (response.status !== 200) {
            console.info(response.statusText, "Agora Response");
            return {
                success: false,
                message: "Unable to promote member to admin in agora"
            }
        }

        // Update the member's role in the database
        const updateAdminPro = GroupMembers.update({ role: GROUP_MEMBER_ROLE.ADMIN }, { where: { group_id: group_id, user_id: member.user_id } });
        const messageDemotePro = agoraAPI(
            `/messages/chatgroups`,
            {
                from: user?.agora_user_id,
                to: [group?.agora_channel_id],
                type: "txt",
                need_group_ack: false,
                need_sync: true,
                body: {
                    msg: `now an admin`
                },
                roam_ignore_users: [],
                ext: {
                    type: "system_promote_admin",
                    actor_id: targetMember?.user?.agora_user_id,
                    actor_name: targetMember?.user?.display_name,
                    user_id: targetMember?.user?.id
                },
                routetype: "ROUTE_ROAM"
            },
            { method: "POST" }
        );
        await Promise.all([updateAdminPro, messageDemotePro]);
        return {
            success: true,
            message: "Successfully promoted to Admin"
        }
    } catch (error) {
        console.error("Promote To Admin Error", error);

        const customLogData = {
            service_type: "promoteToAdmin",
            type: "promote_to_admin_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to promote Admin"
        }
    }
}

export const demoteFromAdmin = async ({ group_id, member }: promoteToAdminRequest, username: string) => {
    try {
        const isValid = await basicChecksForAdmin({ group_id, member }, username);
        if (!isValid.success) {
            return isValid;
        }

        const { group, targetMember, user } = isValid;

        if (targetMember?.role === GROUP_MEMBER_ROLE.OWNER) {
            // Transfer the ownership to currentUser
            const transferOwnershipRes = await transferOwnership(group?.agora_channel_id as string, user?.agora_user_id as string);
            if (!transferOwnershipRes.success) {
                return transferOwnershipRes;
            }

            // update the role in the database
            await GroupMembers.update({ role: GROUP_MEMBER_ROLE.OWNER }, { where: { group_id: group_id, user_id: user?.id } });
        }

        if (targetMember?.role !== GROUP_MEMBER_ROLE.OWNER) {
            // Call Agora API to demote the admin to member
            const response = await agoraAPI(`/chatgroups/${group?.agora_channel_id}/admin/${member.chat_id}`, null, { method: 'DELETE' });

            if (response.status !== 200) {
                console.info(response.statusText, "Agora Response");
                return {
                    success: false,
                    message: "Unable to demote admin to member in agora"
                }
            }
        }

        // Update the member's role in the database
        const updateAdminPro = GroupMembers.update({ role: GROUP_MEMBER_ROLE.MEMBER }, { where: { group_id: group_id, user_id: member.user_id } });
        const messageDemotePro = agoraAPI(
            `/messages/chatgroups`,
            {
                from: user?.agora_user_id,
                to: [group?.agora_channel_id],
                type: "txt",
                need_group_ack: false,
                need_sync: true,
                body: {
                    msg: `no longer an admin`
                },
                roam_ignore_users: [],
                ext: {
                    type: "system_demote_admin",
                    actor_id: targetMember?.user?.agora_user_id,
                    actor_name: targetMember?.user?.display_name,
                    user_id: targetMember?.user?.id
                },
                routetype: "ROUTE_ROAM"
            },
            { method: "POST" }
        );
        await Promise.all([updateAdminPro, messageDemotePro]);
        return {
            success: true,
            message: "Successfully demoted from admin to member"
        }
    } catch (error) {
        console.error("Demote From Admin Error", error);
        const customLogData = {
            service_type: "demoteFromAdmin",
            type: "demote_from_admin_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to demote from admin to member"
        }
    }
}

export const toggleFavouriteGroup = async (group_id: string, username: string) => {
    try {
        // 1. Authorize the user
        const userData = await Users.findOne({ where: { username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found"
            }
        }

        const res = await GroupMembers.update({ is_favourite: literal('NOT is_favourite') }, { where: { group_id: group_id, user_id: user.id, state: GROUP_MEMBER_STATE.JOINED } });

        if (res[0] === 0) {
            return {
                success: false,
                message: "You're not a member/admin of this group",
            }
        }

        return {
            success: true,
            message: "Group favourite status toggled successfully",
        }
    } catch (error) {
        console.error("Toggle Favourite Group Error", error);
        const customLogData = {
            service_type: "toggleFavouriteGroup",
            type: "toggle_favourite_group_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Unable to toggle favourite group"
        }
    }
}

export const toggleMuteGroup = async (group_id: string, username: string) => {
    try {
        // 1. Authorize the user
        const userData = await Users.findOne({ where: { username: username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found"
            }
        }

        const res = await GroupMembers.update({ is_muted: literal('NOT is_muted') }, { where: { group_id: group_id, user_id: user.id, state: GROUP_MEMBER_STATE.JOINED } });
        console.info("Toggle Mute Group Result:", res);

        if (res[0] === 0) {
            return {
                success: false,
                message: "You're not a member/admin of this group",
            }
        }

        return {
            success: true,
            message: "Group mute status toggled successfully",
        }
    } catch (error) {
        console.error("Toggle Mute Group Error", error);
        const customLogData = {
            service_type: "toggleMuteGroup",
            type: "toggle_mute_group_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Unable to toggle mute group"
        }
    }
}

export const getGroupsList = async ({ page = 1, pageSize = 10, type = "public", search = "" }: getGroupsListRequest, username: string) => {
    try {
        const whereCondition = {
            type: type !== '' ? type : 'public',
            [Op.and]: [
                search ? {
                    [Op.or]: [
                        where(fn("LOWER", col("Groups.name")), {
                            [Op.iLike]: `%${search.toLowerCase()}%`,
                        }),
                        where(fn("LOWER", col("Groups.description")), {
                            [Op.iLike]: `%${search.toLowerCase()}%`,
                        }),
                    ],
                } : {},
            ],
        }
        const res = await Groups.findAndCountAll({
            where: whereCondition,
            include: [
                {
                    model: GroupMembers,
                    as: "members",
                    required: false,
                    where: {
                        state: GROUP_MEMBER_STATE.JOINED,
                    },
                    attributes: [
                        "id",
                        "user_id",
                        "role",
                        "is_muted",
                    ],
                    include: [
                        {
                            model: Users,
                            as: "user",
                            attributes: [
                                "id",
                                "username",
                                "first_name",
                                "last_name",
                                "display_name",
                                "profile_url",
                                "agora_user_id",
                            ],
                        },
                    ],
                },
                {
                    model: Users,
                    as: "creator",
                    attributes: ['id', 'first_name', 'last_name', 'display_name', 'profile_url', 'agora_user_id', 'username'],
                    required: false
                }
            ],
            distinct: true,
            col: "id",
            order: [
                [{ model: GroupMembers, as: "members" }, "role", "ASC"],
                ["createdAt", "DESC"]
            ],
            offset: (page - 1) * pageSize,
            limit: pageSize,
            // subQuery: false,           
        });
        console.info("Groups List 123", JSON.stringify(res, null, 2));
        const asset_domain = process.env.PROFILE_DOMAIN || "";
        const groupData = res.rows.map((group: any) => {
            group = group.get({ plain: true })
            return {
                ...group,
                avatar: group.avatar ? `${asset_domain}/${group.avatar}` : null,
                members: group.members.map((member: any) => ({
                    id: member.id,
                    user_id: member.user_id,
                    role: member.role,
                    is_muted: member.is_muted,
                    ...member.user,
                    profile_url: member.user?.profile_url
                        ? `${asset_domain}/${member.user.profile_url}`
                        : null,
                })),
                creator: group.creator ? {
                    ...group.creator,
                    profile_url: group.creator.profile_url ? `${asset_domain}/${group.creator.profile_url}` : null,
                } : null,
            }
        });
        console.info("Groups List 456", JSON.stringify(groupData, null, 2));
        // if (res.rows.length > 0) {
        //     res.rows.forEach((group: any) => {
        //         if (group.avatar) {
        //             group.avatar = `${asset_domain}/${group.avatar}`;
        //         }
        //         if (group.members.length > 0) {
        //             // group.members.forEach((member: any) => {
        //             //     if (member.profile_url) {
        //             //         member.profile_url = `${asset_domain}/${member.profile_url}`;                        
        //             //     }
        //             // });
        //             group.members = group.members.map((member: any) => ({
        //                 ...member,
        //                 profile_url: member.profile_url 
        //                     ? `${asset_domain}/${member.profile_url}`
        //                     : null
        //             }));
        //         }
        //         if (group.creator) {
        //             if (group.creator.profile_url) {
        //                 group.creator.profile_url = `${asset_domain}/${group.creator.profile_url}`;
        //             }
        //         }
        // }        
        return {
            success: true,
            message: "Groups fetched successfully",
            total: res.count,
            data: groupData,
            page,
            pageSize,
        }
    } catch (error) {
        console.error("Get Groups Error", error);
        const customLogData = {
            service_type: "getGroups",
            type: "get_groups_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Unable to get groups"
        }
    }
}

export const getGroupDetails = async (group_id: string, username: string) => {
    try {
        // 1. Authorize the user
        const userData = await Users.findOne({ where: { username: username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found",
                data: null
            }
        }

        // Check that the current user is the member of the group & state should be joined.
        const member = await GroupMembers.findOne({ where: { group_id: group_id, user_id: user.id } });
        // if (!member) {
        //     return {
        //         success: false,
        //         message: "You are not a member of this group",
        //         data: null
        //     }
        // }

        // Check that current user's blocklist
        let blockedUserIds: string[] = [];
        const blockedUsers = await BlockFriends.findAll({ where: { user_id: user.id }, attributes: ["blocked_user_id"] });
        if (blockedUsers.length > 0) {
            blockedUserIds = blockedUsers.map(item => item.blocked_user_id);
        }

        // Get the Group Details
        let groupDetails = await Groups.findOne({
            where: { id: group_id },
            include: [{
                model: Users,
                as: 'creator',
                attributes: ['id', 'first_name', 'last_name', 'display_name', 'profile_url', 'agora_user_id', 'username'],
                required: false
            }, {
                model: GroupMembers,
                as: 'members',
                include: [{
                    model: Users,
                    as: 'user',
                    required: false
                }],
                required: false,
            }]
        }) as GroupDetails | null;

        if (!groupDetails) {
            return {
                success: false,
                message: "Group not found",
                data: null
            }
        }

        groupDetails = groupDetails?.get({ plain: true });

        const asset_domain = process.env.PROFILE_DOMAIN || "";
        if (groupDetails?.avatar) {
            groupDetails.avatar = `${asset_domain}/${groupDetails.avatar}`;
        }

        if (groupDetails?.members && groupDetails?.members?.length > 0) {
            groupDetails.members = groupDetails?.members?.map((member: any) => ({
                ...member,
                ...member?.user,
                role: member?.role === GROUP_MEMBER_ROLE.OWNER ? GROUP_MEMBER_ROLE.ADMIN : member.role,
                profile_url: member?.user?.profile_url ? getOptimizedImage(member?.user?.profile_url) : null,
                is_blocked: blockedUserIds?.includes(member.user_id)
            }))
        }

        const data = {
            ...groupDetails,
            invite_link: `${groupDetails?.invite_link}?type=group&group_id=${groupDetails?.id}`,
            is_favourite: member?.is_favourite || false,
            is_muted: member?.is_muted || false,
            clearedAt: member?.clearedAt || null,
        }

        return {
            success: true,
            message: "Group details fetched successfully",
            data
        }
    } catch (error) {
        console.error("Get Group Details Error", error);
        const customLogData = {
            service_type: "getGroupDetails",
            type: "get_group_details_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Unable to get group details"
        }
    }
}

export const deleteConversationMessages = async ({ target_id, type }: deleteConversationMessagesRequest, username: string) => {
    try {
        // 1. Authorize the user
        const userData = await Users.findOne({ where: { username: username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found"
            }
        }

        if (type === "CHAT") {
            // Find if the chat relationship already exists
            const existingChatUser = await ChatUsers.findOne({
                where: {
                    actor_id: user.id,
                    target_user_id: target_id,
                },
            });

            if (existingChatUser) {
                // If it exists, toggle the is_favourite status
                await existingChatUser.update({ clearedAt: new Date() });
            } else {
                // If it doesn't exist, create a new record and set it as a favourite
                await ChatUsers.create({
                    actor_id: user.id,
                    target_user_id: target_id,
                    clearedAt: new Date(),
                });
            }
        }

        if (type === 'GROUP') {
            const updateGroupMember = await GroupMembers.update({ clearedAt: new Date() }, { where: { group_id: target_id, user_id: user.id } });
            console.info(updateGroupMember, "Update Group Member");
            if (updateGroupMember[0] === 0) {
                return {
                    success: false,
                    message: "You're not a member/admin of this group"
                }
            }
        }

        return {
            success: true,
            message: "Conversation messages deleted successfully"
        }
    } catch (error) {
        console.error("Delete Conversation Messages Error", error);
        const customLogData = {
            service_type: "deleteConversationMessages",
            type: "delete_conversation_messages_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Unable to delete conversation messages"
        }
    }
}

export const getGroupCount = async (username: string) => {
    try {
        const [public_count, total_count, cohort_count] = await Promise.all([
            Groups.count({ where: { type: GROUP_TYPE.PUBLIC } }),
            Groups.count(),
            Groups.count({ where: { type: GROUP_TYPE.COHORT } })
        ]);
        return {
            success: true,
            message: "Group count fetched successfully",
            data: {
                public_count,
                total_count,
                cohort_count
            }
        }
    } catch (error) {
        console.error("Get Group Count Error", error);
        const customLogData = {
            service_type: "getGroupCount",
            type: "get_group_count_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Unable to get group count"
        }
    }
}

export const transferOwnership = async (group_id: string, newowner: string) => {
    // Call the AGORA API to transfer the ownership
    const transferOwnershipRes = await agoraAPI(`/chatgroups/${group_id}`, {
        newowner
    }, { method: 'PUT' });

    if (transferOwnershipRes.status !== 200) {
        console.info(transferOwnershipRes.statusText, "Agora Response");
        return {
            success: false,
            message: "Unable to transfer group ownership from agora"
        }
    }

    return {
        success: true,
        message: "Group ownership transferred successfully"
    }
}

export const reportGroupOrUser = async ({ target_id, reason, type }: reportGroupRequest, username: string) => {
    try {
        console.info(target_id, "TARGET ID", reason, "REASON", type, "TYPE");

        type = type.toLowerCase();

        // 1. Authorise the user
        const userData = await Users.findOne({ where: { username: username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found"
            }
        }

        // Check that user is member/admin/owner of the group
        if (type === 'group') {
            const member = await GroupMembers.findOne({ where: { group_id: target_id, user_id: user.id, state: GROUP_MEMBER_STATE.JOINED } });
            if (!member) {
                return {
                    success: false,
                    message: "You're not a member/admin/owner of this group"
                }
            }
        }

        // Report the group
        await Reports.create({
            actor_id: user.id,
            target_id,
            type,
            reason
        });

        return {
            success: true,
            message: "Group reported successfully"
        }
    } catch (error) {
        console.error("Report Group Error", error);
        const customLogData = {
            service_type: "reportGroupOrUser",
            type: "report_group_or_user_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Unable to report group"
        }
    }
}

export const getCohortGroupLeaveRequest = async (group_id: string, username: string) => {
    try {
        const [leaveRequest, leaveRequestCount] = await Promise.all([
            GroupLeaveRequests.findAll({
                where: { group_id: group_id, status: GROUP_LEAVE_REQUESTS_STATUS.PENDING },
                include: [{
                    model: Users,
                    as: 'user',
                    required: false,
                    attributes: ['id', 'first_name', 'last_name', 'display_name', 'profile_url', 'agora_user_id', 'username'],
                }],
            }),
            GroupLeaveRequests.count({
                where: { group_id: group_id, status: GROUP_LEAVE_REQUESTS_STATUS.PENDING }
            })
        ]);

        leaveRequest.map((request: any) => {
            request.user.profile_url = request.user.profile_url ? getOptimizedImage(request.user.profile_url) : null;
        });

        return {
            success: true,
            message: "Cohort group leave request fetched successfully",
            data: leaveRequest,
            count: leaveRequestCount
        }
    } catch (error) {
        console.error("Get Cohort Group Leave Request Error", error);
        const customLogData = {
            service_type: "getCohortGroupLeaveRequest",
            type: "get_cohort_group_leave_request_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Unable to get cohort group leave request"
        }
    }
}


export const leaveRequestApprovedReject = async ({ group_id, user_id, status }: leaveGroupRequest, username: string) => {
    try {
        const leaveRequest = await GroupLeaveRequests.findOne({
            where: { group_id: group_id, user_id: user_id, status: GROUP_LEAVE_REQUESTS_STATUS.PENDING },
            include: [{
                model: Users,
                as: 'user',
                required: false,
                attributes: ['id', 'agora_user_id', 'username'],
            }],
        });
        if (!leaveRequest) {
            return {
                success: false,
                message: "Leave request not found"
            }
        }
        console.info("leaveRequest", leaveRequest)
        if (status === GROUP_LEAVE_REQUESTS_STATUS.APPROVED) {
            const status = await removeGroupMembers({ group_id, members: [{ user_id: user_id, chat_id: leaveRequest?.user?.agora_user_id }] }, username);
            if (!status.success) {
                return {
                    success: false,
                    message: status.success
                }
            }
        }
        // if(status === GROUP_LEAVE_REQUESTS_STATUS.REJECTED  ){
        //     const status = await removeGroupMembers({group_id, members: [{user_id: user_id, chat_id: leaveRequest?.user?.agora_user_id}]}, username);
        //     if(!status.success){
        //         return {
        //             success: false,
        //             message: status.success
        //         }
        //     }
        // }
        await leaveRequest.update({ status });
        return {
            success: true,
            message: "Leave request approved/rejected successfully"
        }
    } catch (error) {
        console.error("Leave Request Approved Reject Error", error);
        const customLogData = {
            service_type: "leaveRequestApprovedReject",
            type: "leave_request_approved_reject_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Unable to approve/reject leave request"
        }
    }
}

export const formatNames = (names: string[]): string => {
    if (names.length === 0) return "";
    if (names.length === 1) return names[0];
    if (names.length === 2) return `${names[0]} and ${names[1]}`;
    return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
};

export const getBranchIoMetaData = async (url: string, username: string) => {
    try {
        const secret = await getAppSecrets();
        const BRANCH_KEY = secret.BRANCH_KEY || "";
        const response = await axios.get(`https://api2.branch.io/v1/url?branch_key=${BRANCH_KEY}&url=` + encodeURIComponent(url), {
            headers: { 'Content-Type': 'application/json' }
        });
        console.info("branch response", response.data)
        const jsonData = JSON.stringify(response.data) || "{}"
        return {
            success: true,
            message: "Branch io meta data fetched successfully",
            data: jsonData
        }

    } catch (error) {
        console.error("Get Branch IO Meta Data Error", error);
        const customLogData = {
            service_type: "getBranchIoMetaData",
            type: "get_branch_io_meta_data_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Unable to get branch io meta data",
            data: "{}"
        }
    }
}

export const joinGroup = async (group_id: string, username: string) => {
    try {
        // Authorize the user
        const userData = await Users.findOne({ where: { username: username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found"
            }
        }

        // Check group is valid
        const group = await Groups.findOne({ where: { id: group_id } });
        if (!group) {
            return {
                success: false,
                message: "Group not found"
            }
        }

        if (group.type === GROUP_TYPE.COHORT) {
            return {
                success: false,
                message: "Cannot join cohort group"
            }
        }

        // Check that in the past member already joined this group or not
        const isJoined = await GroupMembers.findOne({ where: { group_id: group_id, user_id: user.id } });
        if (isJoined?.state === GROUP_MEMBER_STATE.JOINED) {
            return {
                success: false,
                message: "You're already a member of this group"
            }
        }

        // Add Members into Agora Group
        const response = await agoraAPI(`/chatgroups/${group.agora_channel_id}/users`, {
            usernames: [user.agora_user_id]
        }, { method: 'POST' });

        if (response.status !== 200) {
            console.info(response.statusText, "Agora Response");
            return {
                success: false,
                message: "Unable to Add group member in agora"
            }
        }

        console.info(`Member added in Agora ${group.agora_channel_id}:`, response.data);

        // Add group members in the database
        if (isJoined) {
            await GroupMembers.update({ state: GROUP_MEMBER_STATE.JOINED }, { where: { group_id: group_id, user_id: user.id } });
        } else {
            await GroupMembers.create({ group_id: group_id, user_id: user.id, state: GROUP_MEMBER_STATE.JOINED })
        }

        await agoraAPI(
            `/messages/chatgroups`,
            {
                from: user.agora_user_id,
                to: [group.agora_channel_id],
                type: "txt",
                need_group_ack: false,
                need_sync: true,
                body: {
                    msg: `joined to the group`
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

        return {
            success: true,
            message: "Group joined successfully"
        }
    } catch (error: any) {
        console.error("Join Group Error", error);

        const customLogData = {
            service_type: "joinGroup",
            type: "group_joined_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);

        return {
            success: false,
            message: error.message
        }
    }
}

export const getGroupDetailsForAdmin = async (group_id: string, username: string) => {
    try {
        // 1. Authorize the user
        const userData = await Users.findOne({ where: { username: username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found",
                data: null
            }
        }

        // Check that the current user is the member of the group & state should be joined.
        // const member = await GroupMembers.findOne({ where: { group_id: group_id, user_id: user.id } });
        // if (!member) {
        //     return {
        //         success: false,
        //         message: "You are not a member of this group",
        //         data: null
        //     }
        // }

        // Check that current user's blocklist
        let blockedUserIds: string[] = [];
        const blockedUsers = await BlockFriends.findAll({ where: { user_id: user.id }, attributes: ["blocked_user_id"] });
        if (blockedUsers.length > 0) {
            blockedUserIds = blockedUsers.map(item => item.blocked_user_id);
        }

        // Get the Group Details
        let groupDetails = await Groups.findOne({
            where: { id: group_id },
            include: [{
                model: Users,
                as: 'creator',
                attributes: ['id', 'first_name', 'last_name', 'display_name', 'profile_url', 'agora_user_id', 'username'],
                required: false
            }, {
                model: GroupMembers,
                as: 'members',
                include: [{
                    model: Users,
                    as: 'user',
                    required: false
                }],
                required: false,
            }]
        }) as GroupDetails | null;

        if (!groupDetails) {
            return {
                success: false,
                message: "Group not found",
                data: null
            }
        }

        groupDetails = groupDetails?.get({ plain: true });

        const asset_domain = process.env.PROFILE_DOMAIN || "";
        if (groupDetails?.avatar) {
            groupDetails.avatar = `${asset_domain}/${groupDetails.avatar}`;
        }

        if (groupDetails?.members && groupDetails?.members?.length > 0) {
            groupDetails.members = groupDetails?.members?.map((member: any) => ({
                ...member,
                ...member.user,
                role: member.role === GROUP_MEMBER_ROLE.OWNER ? GROUP_MEMBER_ROLE.ADMIN : member.role,
                profile_url: member.user.profile_url ? getOptimizedImage(member.user.profile_url) : null,
                is_blocked: blockedUserIds?.includes(member.user_id)
            }))
        }

        const data = {
            ...groupDetails,
            invite_link: `${groupDetails?.invite_link}?type=group&group_id=${groupDetails?.id}`,
            is_favourite: false,
            is_muted: false,
            clearedAt: null,
        }
        return {
            success: true,
            message: "Group details fetched successfully",
            data
        }
    } catch (error) {
        console.error("Get Group Details Error", error);
        const customLogData = {
            service_type: "getGroupDetails",
            type: "get_group_details_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Unable to get group details"
        }
    }
}

export const getGroupReports = async ({ group_id, page, pageSize }: getGroupReportsRequest, username: string) => {
    try {
        // Check the user
        const userData = await Users.findOne({ where: { username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found",
                data: null
            }
        }

        // List out the group reports
        const reports = await Reports.findAndCountAll({
            where: { target_id: group_id, type: 'group' },
            include: [{
                model: Users,
                as: 'user',
                required: false,
            }],
            // raw: true,
            nest: true,
            order: [
                ["createdAt", "DESC"]
            ],
            offset: (page - 1) * pageSize,
            limit: pageSize,
        });

        const reportsData = reports.rows.map((value: any) => {
            const report = value.get({ plain: true })
            return {
                ...report,
                user: {
                    ...report?.user,
                    profile_url: report?.user?.profile_url ? getOptimizedImage(report.user.profile_url) : null
                }
            }
        });

        console.info(reports, "REPORTS");

        return {
            success: true,
            message: "Group reports listed successfully",
            data: reportsData,
            total: reports?.count,
            page,
            pageSize
        }
    } catch (error: any) {
        console.error("Group Reports Listing Error: ", error);
        const customLogData = {
            service_type: "getGroupReports",
            type: "get_group_reports_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Unable to list group reports",
            data: null,
            page,
            pageSize,
            total: 0
        }
    }
}

export const createJournal = async ({ title, description, imageUrl, voiceNoteUrl, hashTag }: createJournalReq, username: string) => {
    try {
        // check for the user
        const userData = await Users.findOne({ where: { username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found"
            }
        }

        await Journals.create({
            title,
            description,
            imageUrl,
            voiceNoteUrl,
            hashTag,
            created_by: user.id
        });

        return {
            success: true,
            message: "Journal created successfully"
        }
    } catch (error: any) {
        console.error("Create Journal Error", error);
        const customLogData = {
            service_type: "createJournal",
            type: "create_journal_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: error.message
        }
    }
}

export async function uploadJournalMedia({ file_type = 'image/jpg', hash }: { file_type: string, hash: string }, username: string) {
    try {
        const key = `journal-media/temp_${new Date().getTime()}.${file_type.split('/')[1]}`; // Unique key for the image

        // let signedUrl = '';
        // const command = new PutObjectCommand({
        //     Bucket: params.Bucket,
        //     Key: params.Key,
        //     ContentType: params.ContentType,
        // });

        // signedUrl = await getSignedUrl(s3, command, { expiresIn: params.Expires });
        // console.log("Generated signed URL for Journal media upload:", signedUrl);
        const signedUrl = await PutSignedUrlFunction({
            Bucket: process.env.FISLL_STREAMING_BUCKET!,
            Key: key,
            Expires: 3600 * 5,
            ContentType: `${file_type}`, // Set the content type based on file type
            ContentMD5: hash
        });
        return { signedUrl: signedUrl, file_path: key };
    } catch (error) {
        console.error("Journal media upload failed", error);
        const customLogData = {
            service_type: "uploadJournalMedia",
            type: "upload_journal_media_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return { signedUrl: "" };
    }
}

export const getJournals = async ({ page, pageSize }: getJournalsRequest, username: string) => {
    try {
        // Check for the user
        const userData = await Users.findOne({ where: { username } })
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found",
                data: null
            }
        }

        const journals = await Journals.findAndCountAll({
            where: { created_by: user.id },
            include: [{
                model: Users,
                as: 'user',
                required: false,
            }],
            order: [
                ["createdAt", "DESC"]
            ],
            offset: (page - 1) * pageSize,
            limit: pageSize,
            // raw: true,
            nest: true,
        }) as any;

        console.info(journals, "JOURNALS");

        const streaming_url = process.env.STREAMING_URL || "";
        const journalsData = journals.rows.map((value: any) => {
            const journal = value.get({ plain: true })
            return {
                ...journal,
                user: {
                    ...journal?.user,
                    profile_url: journal?.user?.profile_url ? getOptimizedImage(journal.user.profile_url) : null
                },
                imageUrl: journal.imageUrl ? `https://${streaming_url}/${journal.imageUrl}` : null,
                voiceNoteUrl: journal.voiceNoteUrl ? `https://${streaming_url}/${journal.voiceNoteUrl}` : null
            }
        });

        console.info(journalsData, "JOURNAL DATA");

        return {
            success: true,
            message: "Journals fetched successfully",
            data: journalsData,
            total: journals.count,
            page,
            pageSize
        }
    } catch (error: any) {
        console.error("Get Journals Error", error);
        const customLogData = {
            service_type: "getJournals",
            type: "get_journals_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: error.message,
            data: null,
            total: 0,
            page,
            pageSize
        }
    }
}

export const deleteJournal = async (journal_id: string, username: string) => {
    try {
        const userData = await Users.findOne({ where: { username } })
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "user not found"
            }
        }

        await Journals.destroy({ where: { created_by: user.id, id: journal_id } });

        return {
            success: true,
            message: "Journal Deleted Successfully"
        }

    } catch (error: any) {
        console.error("Delete Journal Error:", error);
        const customLogData = {
            service_type: "deleteJournal",
            type: "delete_journal_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Error in deleting journal"
        }
    }
}

export const updateJournal = async ({ id, title, description, imageUrl, voiceNoteUrl, hashTag }: createJournalReq, username: string) => {
    try {
        // check for the user
        const userData = await Users.findOne({ where: { username } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found"
            }
        }

        // check the journal created by user or not
        const journal = await Journals.findOne({ where: { id: id, created_by: user.id } });
        if (!journal) {
            return {
                success: false,
                message: "You can't edit this journal"
            }
        }

        await Journals.update({
            ...(title && { title }),
            ...(description && { description }),
            ...(imageUrl && { imageUrl: imageUrl === 'null' ? null : imageUrl }),
            ...(voiceNoteUrl && { voiceNoteUrl: voiceNoteUrl === 'null' ? null : voiceNoteUrl }),
            ...(hashTag && { hashTag })
        }, { where: { id: id } });

        return {
            success: true,
            message: "Journal updated successfully"
        }
    } catch (error: any) {
        console.error("Update Journal Error", error);
        const customLogData = {
            service_type: "updateJournal",
            type: "update_journal_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: error.message
        }
    }
}
