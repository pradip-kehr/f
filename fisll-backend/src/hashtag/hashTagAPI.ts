// import { HashTags, ReelsHashtags } from "../../models";
import { HashTags } from "../../db/models/HashTags";
import { ReelsHashtags } from "../../db/models/ReelsHashtags";
import { Op, fn, col } from "sequelize";
import { addCustomLog } from "../helper/addCustomeLog";

export const getSearchHashtags = async (
  searchText: string,
  username: string
) => {
  try {
    if (!searchText) {
      const oneDayAgo = new Date();
      oneDayAgo.setMonth(oneDayAgo.getMonth() - 2);

      const topHashtag = await ReelsHashtags.findAll({
        where: {
          createdAt: { [Op.gte]: oneDayAgo },
        },
        include: [
          {
            model: HashTags,
            as: "tag",
            attributes: ["id", "tag_name"],
          },
        ],
        attributes: [
          [col("tag_id"), "id"],
          [fn("COUNT", col("ReelsHashtags.tag_id")), "tag_count"],
          [col("tag.tag_name"), "tag_name"],
        ],
        group: ["ReelsHashtags.tag_id", "tag.id"],
        order: [[fn("COUNT", col("ReelsHashtags.tag_id")), "DESC"]],
        nest: true,
        limit: 10,
      });

      return topHashtag;
    } else {
      const hashtags = await HashTags.findAll({
        where: {
          tag_name: {
            [Op.like]: `%${searchText}%`,
          },
        },
        attributes: ["id", "tag_name"],
        limit: 100,
        order: [["createdAt", "DESC"]],
      });
      console.info("getSearchHashtags", hashtags);
      return hashtags;
    }
  } catch (error) {
    console.error("Error in getSearchHashtags", error);

    const customlogData = {
      service_type: "getSearchHashtags",
      type: "getSearchHashtags_failed",
      data: { searchText },
      error: JSON.stringify(error),
      created_at: new Date().toISOString(),
    };
    await addCustomLog(customlogData);

    return error;
  }
};
