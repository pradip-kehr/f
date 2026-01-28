import { Condition } from "../system-settings/type";

export type SubtitleDataType = {
    id?: string
    title: string
    description: string
    is_active: boolean
    logic_type: string
    color: string
    conditions: Condition[]
}
