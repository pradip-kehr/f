// import { Groups } from "../../models";
import { Groups } from "../../db/models/Groups";

export enum GROUP_MEMBER_ROLE {
    MEMBER = "member",
    ADMIN = "admin",
    OWNER = "owner",
    MODERATOR = "moderator",
}

export enum GROUP_MEMBER_STATE {
    LEFT = 'left',
    INVITED = 'invited',
    JOINED = 'joined',
    BANNED = 'banned'
}

export enum GROUP_LEAVE_REQUESTS_STATUS {
    PENDING = 'pending',
    ACCEPTED = 'accepted',
    REJECTED = 'rejected',
    APPROVED = 'approved',
}

export enum GROUP_TYPE {
    PUBLIC = "public",
    PRIVATE = "private",
    COHORT = "cohort",
}

export type createGroupRequests = {
    name: string;
    description?: string;
    avatar?: string;
    member: member[];
    admin_only?: boolean;
    allow_member_leave?: boolean;
    allow_member_forum?: boolean;
    allow_forum?: boolean;
};

export type member = {
    user_id: string;
    chat_id: string;
}

export type AddRemoveGroupMemberRequest = {
    group_id: string;
    members: member[];
}

export type updateGroupRequest = {
    group_id: string;
    name?: string;
    description?: string;
    avatar?: string;
    admin_only?: boolean;
    allow_member_leave: boolean;
    allow_forum?: boolean;
    allow_member_forum?: boolean;
}

export type promoteToAdminRequest = {
    group_id: string;
    member: member;
}

export type getGroupsListRequest = {
    page: number;
    pageSize: number;
    type: string;
    search: string;
}

export type deleteConversationMessagesRequest = {
    target_id: string;
    type: 'GROUP' | 'CHAT';
}

export interface GroupDetails extends Groups {
    is_favourite?: boolean;
    is_muted?: boolean;
    members?: any;
    creator: {
        id: string;
        first_name: string;
        last_name: string;
        display_name: string;
        profile_url: string;
        agora_user_id: string;
        username: string;
    }
}

export type reportGroupRequest = {
    target_id: string;
    reason: string;
    type: string;
}
export type leaveGroupRequest = {
    group_id: string;
    user_id:string;
    status: string;
}

export type getGroupReportsRequest = {
    group_id: string;
    page: number;
    pageSize: number;
}

export type createJournalReq = {
    id?: string;
    title?: string;
    description?: string;
    voiceNoteUrl?: string;
    imageUrl?: string;
    hashTag?: string;
}

export type getJournalsRequest = {
    page: number;
    pageSize: number;
}
