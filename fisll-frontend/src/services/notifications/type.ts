export type NotificationRuleType = {
    pk: string;
    sk: string;
    name: string;
    type: string;
    title: string;
    message: string;
    active: boolean;
    conditions: {
        operator: string;
        value: string;
    };
    frequency: string;
};