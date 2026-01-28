import { TagType } from "@/components/nfc-tags/types";

export type NfcTagRequest = {
    token: string;
    target_type: TagType;
    target_id: string;
}