export type createPrayRequest = {
    id: String
    user_id: String
    time: String
    event_id: String
    latitude: string
    longitude: string
}
export type PrayerUser = {
    id:string
    first_name:string
    last_name:string
    email:string
    profile_url:string
}