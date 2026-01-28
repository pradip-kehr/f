import { ChatTokenBuilder } from "agora-token";
import axios from "axios";
import { getAppSecrets } from "./secrets";

export const PUBLIC_SSO_MESSAGE =
    "Your tenant SSO setting is off, so you can't see anything now. please log in with your username and password.";
export const defaultCapitalRoles = [
    "tenantAdmin",
    "admin",
];


export const STATUS = {
    active: { value: 'active', label: 'Active' },
    inactive: { value: 'inactive', label: 'Inactive' },
    deleted: { value: 'deleted', label: 'Deleted' },
    archived: { value: 'archived', label: 'Archived' },
    processing: { value: 'processing', label: 'Processing' },
    uploaded: { value: 'uploaded', label: 'Uploaded' },
    in_review: { value: 'in_review', label: 'In Review' },
    error: { value: "error", lable: "Error" },
    draft: { value: "draft", lable: "Draft" },
    complete: { value: "complete", lable: "Complete" },
    approved: { value: "approved", lable: "Approved" },
    rejected: { value: "rejected", lable: "Rejected" },
    pending: { value: "pending", lable: "Pending" },
};

export const USER_LEVEL = {
    starter: { value: 'starter', label: 'Starter' },
    member: { value: 'member', label: 'Member' },

};

export const VISIBILITY = {
    public: { value: 'public', label: 'Public' },
    private: { value: 'private', label: 'Private' },
    friend: { value: 'friend', label: 'Friend' },
};

export const DASHBOARD_INTERVAL = {
    day: { value: 'day', label: 'Day' },
    week: { value: 'week', label: 'Week' },
    month: { value: 'month', label: 'Month' },
    two_month: { value: 'two_month', label: 'Two Month' },
};
export const ERROR_LOG = {
    error: "ERROR",
}


export const agoraAPI = async (endpoint: string, payload: any, options: { method?: 'POST' | 'DELETE' | 'GET' | 'PUT', [key: string]: any } = {}) => {
    const secret = await getAppSecrets();
    const APP_ID = secret.AGORA_APP_ID || "";
    const APP_CERT = secret.AGORA_APP_CERT || "";
    const AGORA_ORG = secret.AGORA_ORG || "";
    const AGORA_APP = secret.AGORA_APP || "";
    // const APP_ID = process.env.AGORA_APP_ID || "";
    // const APP_CERT = process.env.AGORA_APP_CERT || "";
    // const AGORA_ORG = process.env.AGORA_ORG || "";
    // const AGORA_APP = process.env.AGORA_APP || "";

    const token = ChatTokenBuilder.buildAppToken(
        APP_ID,
        APP_CERT,
        3600,
    );

    const url = `https://a41.chat.agora.io/${AGORA_ORG}/${AGORA_APP}${endpoint}`;
    const { method, ...restOptions } = options;
    const config = { headers: { Authorization: `Bearer ${token}` }, ...restOptions };

    let response;
    if (method === 'DELETE') {
        // For DELETE requests, data is passed in the config object
        response = await axios.delete(url, { ...config, data: payload || {} });
    } else if (method === 'POST') {
        // Default to POST
        response = await axios.post(url, payload || {}, config);
    } else if (method === "PUT") {
        response = await axios.put(url, payload || {}, config);
    } else {
        response = await axios.get(url, config);
    }

    return response;
}

export const CONTENT_WITHOUT_SOURCE = ['text', 'quiz', 'meeting', 'activity', 'survey'];
