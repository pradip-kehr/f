export type LastEvaluatedKeys = {
    pk: string;
    sk: number;
}
export type getUserNotificationsRequest = {
    limit: number;
    LastEvaluatedKey: LastEvaluatedKeys;
}
export type notificationRuleRequest = {
    pk?: string
    sk?: string
    name: string
    type: string
    title: string
    message: string
    active: boolean
    frequency: string
    conditions: { operator: string, value: string }
    timeOfDay: string     
}

export type sendNotificationRequest = {
    groups?: {
        id: string,
        group_id: string,
        group_name: string,
        conversationType: string
    }[],
    members?: {
        id: string,
        group_id: string,
        group_name: string,
        conversationType: string
    }[],
    body: string,
    extra: string
}