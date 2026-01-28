// import { Titles } from "../../models/Titles";
import { Titles } from "../../db/models/Titles";
import { addCustomLog } from "../helper/addCustomeLog";

export const getAllTitles = async (username: string) => {
    try {
        const titleData = await Titles.findAll({
            order: [["name", "ASC"]],
        });
        return {
            message: "Titles fetched successfully",
            success: true,
            data: titleData,
        };
    } catch (error) {
        console.error("titleData Error", error);
        const customLogData = {
            service_type: "title",
            type: "titles_fetch_failed",
            data: [],
            error: JSON.stringify(error),
            created_at: new Date().toISOString(),
            username: username
        };
        await addCustomLog(customLogData);
        return {
            message: "Title fetched failed",
            success: false,
            data: []
        }
    }
}
