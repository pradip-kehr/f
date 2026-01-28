import { OPERATORS } from "@/util/constant";

export type OperatorKey = typeof OPERATORS[number]["key"];
export type LogicOp = "ALL" | "ANY"

export interface Condition {
    id?: string
    module: string
    metric: string
    operator: string
    value: string | number
    error?: string
    challenge?: {
        id: string
        title: string
    },
    course?: {
        id: string
        title: string
        thumbnail: string
    },
    badge?: {
        id: string
        title: string
        image: string
    },
    sub_title?: {
        id: string
        title: string

    },
    level?: {
        id: string
        name: string
    }

}
export interface SystemSettingDataType {
    id: string
    name?: string
    title?: string
    color: string
    description?: string
    logic_type: OperatorKey
    image?: string
    conditions: Condition[]
    is_active: boolean
    xp_points?: number
    frequency?: Frequency
    order?: number
}

export enum Frequency {
    ONCE = "once",
    EVERY_TIME = "every_time",
};
