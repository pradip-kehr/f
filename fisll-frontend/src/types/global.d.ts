import { Condition } from "@/services/system-settings/type";

declare global {
    interface Badge {
        id: string;
        name?: string;
        title?: string;
        description?: string;
        is_active?: boolean;
        logic_type?: string;
        color?: string;
        image?: string;
        conditions?: Condition[];
    };

    interface Level {
        id: string;
        name?: string;
        xp_required?: number;
        order?: number;
    };

    interface Title {
        id: string;
        name?: string;
        description?: string;
    };
}
export {};