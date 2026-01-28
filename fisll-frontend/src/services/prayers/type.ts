export type userData = {
    id:string
    first_name: string
    last_name: string
    profile_url?: string
}
export type PrayerDataType = {
    id?: string
    time?: number
    user_id?: string 
    event_id?: string
    latitude?: string
    longitude?: string
    createdAt?: string
    user: userData
}
export type GetPrayersDataType = {
    data: PrayerDataType[]
    success: boolean
    page: number
    pageSize: number
    total: number
}
