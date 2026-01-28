import { Model, DataTypes, Sequelize, ModelAttributes, Op } from 'sequelize';
import { PrayerUser } from '../../src/models/pray';
import { decryptPII, encryptPII } from '../../src/helper/pii-crypto';

export class Pray extends Model {
    declare id: string;
    declare user_id: string;
    declare time: string;
    declare event_id: string;
    declare latitude: string;
    declare longitude: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
    declare user: PrayerUser
}
export const PrayTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    user_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    time: { type: DataTypes.STRING, allowNull: true, defaultValue: null },
    event_id: { type: DataTypes.STRING, allowNull: true, defaultValue: null },
    latitude: { type: DataTypes.STRING, allowNull: true, defaultValue: null },
    longitude: { type: DataTypes.STRING, allowNull: true, defaultValue: null },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
}
export const initPrayModel = (sequelize: Sequelize) => {
    Pray.init(
        PrayTableType,
        {
            schema: "app_schema",
            sequelize,
            tableName: 'pray',
        }
    );
};
