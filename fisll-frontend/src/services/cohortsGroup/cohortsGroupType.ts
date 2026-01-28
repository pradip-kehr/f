export type GroupsList = {
    id: string;
    name: string;
    description: string;
    avatar: string;
    creator: {
        id: string;
        first_name: string;
        last_name: string;
        username: string;
        agora_user_id: string;
        profile_url: string;
        display_name: string;
    };
    type: string;
    total_members: number;
    agora_channel_id: string;
    createdAt: string;
    members: {
        id: string;
        user_id: string;
        first_name: string;
        last_name: string;
        username: string;
        agora_user_id: string;
        profile_url: string;
        role: string;
    }[];
}
export type createGroupRequests = {
    name: string;
    description: string;
    avatar: string;
    member: {
        user_id: string;
        chat_id: string;
    }[];
}
export type updateGroupRequest = {
    group_id: string;
    name: string;
    description: string;
    avatar: string;
}
export type addRemoveGroupMemberRequest = {
    group_id: string;
    members: {
        user_id: string;
        chat_id: string;
    }[];
}
export type getGroupCountResponse = {
    public_count: number;
    cohort_count: number;
    total_count: number;
}

export const SYSTEM_MESSAGE_TYPES = {
    GROUP_CREATED: "system_create_group",
    GROUP_UPDATED: "system_update_group",
    GROUP_MEMBER_ADDED: "system_add_member",
    GROUP_MEMBER_REMOVED: "system_remove_member",
    GROUP_MEMBER_LEFT: "system_member_left",
    GROUP_MEMBER_PROMOTED: "system_promote_admin",
    GROUP_MEMBER_DEMOTED: "system_demote_admin",
    CUSTOM_MESSAGE: "custom",
}

export const GROUP_TYPE = {
    COHORT: "cohort",
    PUBLIC: "public"
}

export const CUSTOM_MESSAGE_TYPES = {
    SHARE_REEL: "share_reel",
    SHARE_COURSE: "share_course",
}
export enum GROUP_MEMBER_ROLE {
    MEMBER = "member",
    ADMIN = "admin",
    OWNER = "owner",
    MODERATOR = "moderator",
}
export type MessageType = {
    id: string;
    type: "txt" | "img" | "video" | "audio" | string;
    chatType: "groupChat" | "singleChat" | string;
    msg?: string;
    to: string;
    messageId:string
    from: string;
    ext: {
        tmp_id?: string | number;
        file_length?: number;
        type?: string;
        actor_id?: string; // agora_user_id
        actor_name?: string; // display_name
        user_id?: string;
        //this key for the mobile app becuase they change actual keys like stupid
        reply_to_content?: string;
        reply_to_msg_id?: string;
        reply_to_sender?: string;
        reply_to_sender_id?: string;
        reply_to_type?: string;
        [key: string]: any;
    };
    url?: string;
    time: number;
    onlineState: number;
    isSending: boolean;
    user: {
        first_name: string;
        last_name: string;
        avatar: string;
        display_name: string;
    };
    customEvent: string;
    customExts?: {
        imageUrl?: string;
        reelId?: string;
        courseId?: string;
        thumbnail?: string;
        type?: string;
        branch_io?: string;
    },
    reactions?: {
        count?:number;
        reaction?:string;
        userList?:string[];
        isAddedBySelf?:boolean;
        members?:string[];        
    }[];
}
export type getCohortGroupLeaveRequestResponse = {
    id: string;
    group_id: string;
    user_id: string;
    status: string;
    createdAt: string;
    updatedAt: string;
    user: userData;
}
export type userData = {
    id: string
    first_name: string
    last_name: string
    email: string
    username: string
    profile_url: string
    agora_user_id: string
}
export type ForumType = {
    course_id: string
    createdAt: string
    id: string
    is_favourite: boolean
    like_count: number
    liked: boolean
    post_description: string
    reply_count: number
    source: string
    title: string
    category?: string
    user: ForumUser
    course?: { id: string, title: string };
    group?: { id: string, name: string };
    replies?: ForumComment[];
}
export type ForumComment = {
    comment: string;
    createdAt: string;
    id: string;
    is_liked: boolean;
    like_count: number;
    source: string;
    user: {
        about: string;
        display_name: string;
        first_name: string;
        id: string;
        last_name: string;
        profile_url: string;
    },
    user_id: string;
    replies: ForumComment[];
}
export type ForumUser = {
    id: string
    display_name: string
    profile_url: string
    first_name: string
    last_name: string
    about: string
}

export type GroupDetails = {
    id: string
    name: string
    description: string
    avatar: string
    type: string
    total_members: number
    agora_channel_id: string
    invite_link: string
    createdAt: string
    admin_only: boolean
    allow_forum: boolean
    members: [AdminGroupMemberData]
    is_favourite: boolean
    is_muted: boolean
    clearedAt: string
    creator: AdminGroupMemberData
    allow_member_leave: boolean
}
export type AdminGroupMemberData = {
    id: string
    user_id: string
    first_name: string
    last_name: string
    username: string
    agora_user_id: string
    profile_url: string
    display_name: string
    role: string
    state: string
    is_blocked: boolean
    is_muted: boolean
}
