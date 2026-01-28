
export type AddSystemSettingsLevelCondition = {
    id?: string;
    module: string;
    metric: string;
    operator: string;
    value: string;
}

export type addSystemSettingsLevelRequest = {
    title?: string;
    name?: string;
    description: string;
    type: string;
    logic_type: string;
    is_active: boolean;
    color: string;
    image?: string;
    module: string;
    prev_display_order: number;
    next_display_order: number;
    conditions: AddSystemSettingsLevelCondition[];
    xp_points?: number;
    frequency?: string;
    order?: number;
}

export type getSystemSettingsLevelsRequest = {
    page: number;
    pageSize: number;
    search: string;
    type: string;
}

export type updateSystemSettingsLevelRequest = {
    title?: string;
    id: string;
    name?: string;
    description?: string;
    type?: string;
    logic_type?: string;
    is_active?: boolean;
    color?: string;
    image?: string;
    prev_display_order?: number;
    next_display_order?: number;
    conditions?: AddSystemSettingsLevelCondition[];
    xp_points?: number;
    frequency?: string;
    order?: number;
}
