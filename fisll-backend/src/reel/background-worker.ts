import { Op } from "sequelize";
// import { HashTags, Reels, ReelsHashtags } from "../../models";
import { HashTags } from "../../db/models/HashTags";
import { Reels } from "../../db/models/Reels";
import { ReelsHashtags } from "../../db/models/ReelsHashtags";
import { createBranchIODeepLink } from "../helper";
import { getSequelize } from "../../db/sequelize";
import { initDb } from "../../db/models";
export const handler = async (event: any) => {
    const sequelize = await getSequelize();
    initDb(sequelize);
    for (const record of event.Records) {
        try {
            const data = record?.body ? JSON.parse(record.body) : {};
            console.info("Reels Background Called", data);
            switch (data?.functionName) {
                case "checkHashTags":
                    await checkHashTags(data?.data);
                    break;
                case "createReelDeeplink":
                    await createReelDeeplink(data?.data);
                    break;
                default:
                    console.info("Unknown function name", data?.functionName);
            }
        } catch (error) {
            console.error("Error Reels Background Called:", error);
        }
    }
}

const addHashInTags = (tags: string) => {
    return tags.split(",").map((t: string) => {
        let tag = t.trim().toLowerCase();
        if (!tag.startsWith("#")) {
            tag = `#${tag}`;
        }
        return tag;
    });
}
const checkHashTags = async (data: { tags: string, reel_id: string, user_id: string }) => {
    console.info("checkHashTags", data);
    try {
        await ReelsHashtags.destroy({
            where: {
                reel_id: data?.reel_id,
            },
            force: true,
        });
        const tagsArray = addHashInTags(data?.tags);
        const tagIds: string[] = [];
        for (const tagName of tagsArray) {
            let hashtag = await HashTags.findOne({ where: { tag_name: tagName } });
            if (!hashtag) {
                hashtag = await HashTags.create(
                    {
                        tag_name: tagName,
                        created_by: data?.user_id,
                        updated_by: data?.user_id,
                    },
                );
            }
            tagIds.push(hashtag.id);
            await ReelsHashtags.create(
                {
                    reel_id: data?.reel_id,
                    tag_id: hashtag.id,
                    created_by: data?.user_id,
                    updated_by: data?.user_id,
                },
            );
            // let hashtagReel = await ReelsHashtags.findOne({
            //     where: {
            //         reel_id: data?.reel_id,
            //         tag_id: hashtag.id,
            //     },
            // });
            // if (!hashtagReel) {
            // hashtagReel=await ReelsHashtags.create(
            //                 {
            //                     reel_id: data?.reel_id,
            //                     tag_id: hashtag.id,
            //                     created_by: data?.user_id,
            //                     updated_by: data?.user_id,
            //                 },
            //             );
            // }
        }
        // if (tagIds.length > 0) {
        //     await ReelsHashtags.destroy({
        //         where: {
        //             reel_id: data?.reelId,
        //             tag_id: { [Op.notIn]: tagIds },
        //         },
        //         force: true,
        //     });
        // }
        console.info("handleTagsForReel done", data?.tags, data?.reel_id, data?.user_id);
    } catch (error) {
        console.error("handleTagsForReel Error", error);
        // return { success: false, message: "Unable to handle tags for reel" };
    }
}
const createReelDeeplink = async (data: any) => {
    try {
        console.info("createReelDeeplink", data);
        const { link } = await createBranchIODeepLink(data?.user_id, data?.reel_id, data?.type, data?.reel_name, data?.thumbnail_url);
        await Reels.update({ deep_link: link }, { where: { id: data?.reel_id } });
        console.info("createReelDeeplink done", data?.reel_id, link);
        return { success: true, message: "Reel deeplink created successfully" };
    } catch (error) {
        console.error("createReelDeeplink Error", error);
        return { success: false, message: "Unable to create reel deeplink" };
    }
}