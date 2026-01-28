export const notificationTypes = [
    { label: "General (All Users)", value: "general" },
    { label: "Inactive Users", value: "inactive_user" },
    { label:"Starter Game Progress",value: "starter_course"},
    { label: "Game Progress Less", value: "course" },
    { label: "Not Game Started",value: "not_course_started"},
    { label: "No Reels Created", value: "reel" },
    { label: "Low Friend Count", value: "friends" },
];
export const operatorValue:any = {
    general: "general" ,
    inactive_user: "Day" ,
    course: "Percentage" ,
    starter_course: "Percentage",
    reel: "Number" ,
    friends: "Number" 
}
export const notificationFrequency = [
    { label: "Daily", value: "daily" },
    { label: "Weekly", value: "weekly" },
    { label: "Monthly", value: "monthly" },
];
export const notificationConditionsOperator = [
    { label: ">", value: ">" },
    { label: "<", value: "<" },
    { label: ">=", value: ">=" },
    { label: "<=", value: "<=" },
    { label: "=", value: "=" },
    { label: "!=", value: "!=" },
];