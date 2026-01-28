import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';
export const REEL_WATCH_TABLE_NAME = 'reels_watch';
export class ReelsWatch extends Model {
    declare id: string;
    declare user_id: string;
    declare reel_id: string;
    declare watch_time: number;
    declare repeat_again: boolean;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
}
export const ReelsWatchTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true, },
    user_id: { type: DataTypes.UUID, allowNull: false, },
    reel_id: { type: DataTypes.UUID, allowNull: false, },
    watch_time: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, },
    repeat_again: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    deletedAt: { type: DataTypes.DATE, allowNull: true, },
};
export const initReelsWatchModel = (sequelize: Sequelize) => {
    ReelsWatch.init(ReelsWatchTableType,
        {
            schema: "app_schema",
            sequelize,
            tableName: REEL_WATCH_TABLE_NAME,
            paranoid: true, // Enable soft deletes
            timestamps: true, // Enable createdAt and updatedAt fields      
        });
}
