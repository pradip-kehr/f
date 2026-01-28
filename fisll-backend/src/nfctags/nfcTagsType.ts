export type NFCTagRequest = {
    token: string;
    target_type: string;
    target_id: string;
}

export type getNfcTagsRequest = {
    page: number;
    pageSize: number;
    search: string;
}

export type NfcBranchIoParams = {
    user_id: string,
    nfc_id: string,
    nfc_token: string,
    target_type: string,
    target_id: string,
    thumbnailUrl: string
    title: string
    challenge?: string
    category?: string
}

export type validateNfcTagRequest = {
    token: string;
    device_id: string;
    device_type?: string;
    device_version?: string;
}

export enum TARGET_TYPE {
    REEL = 'reel',
    GAME = 'game',
    CHALLENGE = 'challenge',
    PROFILE = 'profile',
    BADGE = 'badges',
    SUB_TITLE = 'subtitles',
    XP = 'xp'
}
