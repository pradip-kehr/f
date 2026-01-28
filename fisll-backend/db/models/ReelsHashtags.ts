import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';

export const REELS_HASHTAGS_TABLE = 'reels_hashtags';
export class ReelsHashtags extends Model {
    declare id: string;
    declare reel_id: string;
    declare tag_id: string;
    declare created_by: string;
    declare updated_by: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
}

export const ReelsHashtagsTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true, },
    reel_id: { type: DataTypes.UUID, allowNull: false, },
    tag_id: { type: DataTypes.UUID, allowNull: false, },
    created_by: { type: DataTypes.UUID, allowNull: false, },
    updated_by: { type: DataTypes.UUID, allowNull: false, },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null, },
}
export const initReelsHashtagsModel = (sequelize: Sequelize) => {
    ReelsHashtags.init(ReelsHashtagsTableType, {
        schema: "app_schema",
        sequelize,
        tableName: REELS_HASHTAGS_TABLE,
        timestamps: true,
        paranoid: true,
        indexes: [
            {
                unique: true,
                fields: ["reel_id", "tag_id"],
            },
            {
                fields: ["reel_id"],
            },
            {
                fields: ["tag_id"],
            },
        ],
    });
}
