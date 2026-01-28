import { col, fn, Op, Sequelize, where } from "sequelize";
// import { BlockFriends, Challenges, ChatUsers, CourseModules, Courses, CourseSubscribers, FriendRequest, GamiFicationProgress, Groups, ModuleConditions, Permission, PermissionModules, Reels, ReelsWatch, Roles, SystemSettingsBadges, SystemSettingsLevel, SystemSettingsSubTitle, SystemSettingsXp, Titles, UserEarnXP, Users } from "../../models";
import { BlockFriends } from "../../db/models/BlockFriends";
import { Challenges } from "../../db/models/Challenges";
import { ChatUsers } from "../../db/models/ChatUsers";
import { CourseModules } from "../../db/models/CourseModules";
import { Courses } from "../../db/models/Courses";
import { CourseSubscribers } from "../../db/models/CourseSubscribers";
import { FriendRequest } from "../../db/models/FriendRequest";
import { GamiFicationProgress } from "../../db/models/GamiFicationProgress";
import { Groups } from "../../db/models/Groups";
import { ModuleConditions } from "../../db/models/ModuleConditions";
import { Permission } from "../../db/models/Permission";
import { PermissionModules } from "../../db/models/PermissionModules";
import { Reels } from "../../db/models/Reels";
import { ReelsWatch } from "../../db/models/ReelsWatch";
import { Roles } from "../../db/models/Role";
import { SystemSettingsBadges } from "../../db/models/SystemSettingsBadges";
import { SystemSettingsLevel } from "../../db/models/SystemSettingsLevel";
import { SystemSettingsSubTitle } from "../../db/models/SystemSettingsSubTitle";
import { SystemSettingsXp } from "../../db/models/SystemSettingsXp";
import { Titles } from "../../db/models/Titles";
import { UserEarnXP } from "../../db/models/UserEarnXP";
import { Users } from "../../db/models/Users";
import { AddUserSandBoxRequest, TenantUserRequest, UserRequest } from "../models/user";
import { generateBranchReferralLink, generateRefferalUUIDCode, getOptimizedImage, isValidEmail, isValidPhoneNumber, isValidUUID, PutSignedUrlFunction, tenantIdExport, userDisableFunction, userEnableFunction } from "../helper";
import { SendMessageCommand, SQSClient } from "@aws-sdk/client-sqs";
import { ERROR_LOG, STATUS } from "../comman/constance";
import { addCustomLog } from "../helper/addCustomeLog";
import { checkStarterProgram } from "../starterprograms/startprogramsAPI";
import { generateMessage, MODULE_METRICS, SYSTEM_SETTINGS_TYPES } from "../systemSettings/constants";
import { getLevelProgress } from "../gamification/getLevelProgress";
// import { UserGamificationHistory } from "../../models/UserGamificationHistory";
import { UserGamificationHistory } from "../../db/models/UserGamificationHistory";
import { S3Client, ListObjectsV2Command, GetObjectCommand } from "@aws-sdk/client-s3";
// import { SandBoxUsers } from "../../models/SandBoxUsers";
import { SandBoxUsers } from "../../db/models/SandBoxUsers";
import { ddbDocClient } from "../helper/dynamodb-document-client";
import { GetCommand, PutCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { AdminAddUserToGroupCommand, AdminCreateUserCommand, AdminCreateUserCommandInput, AdminUpdateUserAttributesCommand, CognitoIdentityProviderClient } from "@aws-sdk/client-cognito-identity-provider";
import { ChatTokenBuilder } from "agora-token";
import { Readable } from "stream";
import { sendMutipleNotification } from "../pushNotification";
import axios from "axios";
// import { GroupMembers } from "../../models/GroupMembers";
import { GroupMembers } from "../../db/models/GroupMembers";
import { getAppSecrets } from "../comman/secrets";
import { GROUP_MEMBER_ROLE } from "../group/groupsType";
import { getUserListFromCognito } from "../helper/service";
import { encryptPII } from "../helper/pii-crypto";

// const AWS = require('aws-sdk');
const cognito = new CognitoIdentityProviderClient({ region: process.env.AWS_REGION! });
const client = new SQSClient({});
const queueUrl = process.env.REFERRAL_CHECK_BACKGROUND_QUEUE_URL!;
const s3 = new S3Client({ region: process.env.AWS_REGION! });

export async function createUser(userReq: UserRequest, username: string) {
    try {
        console.log(userReq.username, "usernamexxxx", username)
        const userData = await Users.findOne({ where: { username: userReq.username } });
        const checkUser = userData?.toJSON()
        console.log(checkUser, "usernameyyyyyyyyyy")


        if (checkUser) {
            const updateFields = {
                first_name: userReq.first_name,
                last_name: userReq.last_name,
                about: userReq.about,
                country_code: userReq.country_code || null,
                enable_mfa: userReq.enable_mfa || false,
                display_name: userReq.display_name,
                profile_url: userReq.profile_url || null,
                notification: userReq.notification || null,
                latitude: userReq.latitude || null,
                longitude: userReq.longitude || null,
            }
            const filteredUpdate = Object.entries(updateFields).reduce((acc: any, [key, value]: any) => {
                if (value !== undefined && value !== null) {
                    acc[key] = value;
                }
                return acc;
            }, {});

            await Users.update({ ...filteredUpdate, current_sub_title: userReq.current_sub_title || null, }, { where: { username: userReq.username }, individualHooks: true });
            const updatedUserData = await Users.findOne({ where: { username: userReq.username } });
            const updatedUser = updatedUserData?.toJSON()
            console.info("Updated User", updatedUser);
            if (userReq?.enable_mfa !== undefined && userReq?.enable_mfa !== null) {
                // let userCognito = {
                //     UserPoolId: process.env.USER_POOL,
                //     Username: userReq.username,
                //     UserAttributes: [
                //         {
                //             Name: "custom:enable_mfa",
                //             Value: userReq?.enable_mfa ? "true" : "false",
                //         },
                //     ],
                // };
                // await cognito.adminUpdateUserAttributes(userCognito).promise();
                await cognito.send(
                    new AdminUpdateUserAttributesCommand({
                        UserPoolId: process.env.USER_POOL!,
                        Username: userReq.username || "" as string,
                        UserAttributes: [
                            {
                                Name: "custom:enable_mfa",
                                Value: userReq?.enable_mfa ? "true" : "false",
                            },
                        ],
                    })
                );
            }
            return { success: true, message: "User updated successfully 000", data: updatedUser };
        } else {
            let getUserByReferralCode: any = null;
            if (!!userReq.referral_by) {
                getUserByReferralCode = await Users.findOne({ where: { referral_code: userReq.referral_by } });
                getUserByReferralCode = getUserByReferralCode?.toJSON()
                console.info("getUserByReferralCode", getUserByReferralCode);
                // if (!getUserByReferralCode) {
                //     return { success: false, message: "Referral code not found" };
                // }
            }
            const first_level_pro = SystemSettingsLevel.findOne({
                where: {
                    is_active: true,
                    deletedAt: null
                },
                order: [['createdAt', 'ASC']]
            });
            const first_title_pro = Titles.findOne({
                where: { is_active: true },
                order: [['order', 'ASC']],
            });
            const second_title_pro = Titles.findOne({
                where: { order: { [Op.ne]: 0 }, },
                order: [['order', 'ASC']],
            });
            const [first_level, first_title, second_title] = await Promise.all([first_level_pro, first_title_pro, second_title_pro]);
            const user = await Users.create({
                // id: userReq.username, // Use username as ID         
                first_name: userReq.first_name,
                last_name: userReq.last_name,
                email: userReq.email || null,
                about: userReq.about,
                username: userReq.username,
                agora_user_id: userReq.username.replace(/-/g, ""),
                display_name: userReq.display_name,
                country_code: userReq.country_code || null,
                profile_url: userReq.profile_url || null,
                notification: userReq.notification || false,
                enable_mfa: userReq.enable_mfa || false,
                referral_by: userReq.referral_by || null,
                latitude: userReq.latitude || null,
                longitude: userReq.longitude || null,
                current_level: first_level?.id || null,
                current_title: second_title?.id || first_title?.id || null,
                current_sub_title: userReq?.current_sub_title || null,
            });
            if (first_title?.id) {
                const userGamificationHistoryPro = UserGamificationHistory.create({
                    user_id: user.id,
                    type: SYSTEM_SETTINGS_TYPES.TITLES,
                    type_id: first_title?.id || null,
                });
                console.info("userGamificationHistoryPro", userGamificationHistoryPro);
            }
            console.info("userCreated", user);
            if (userReq?.enable_mfa !== undefined && userReq?.enable_mfa !== null) {
                let userCognito = {
                    UserPoolId: process.env.USER_POOL,
                    Username: userReq.username,
                    UserAttributes: [
                        {
                            Name: "custom:enable_mfa",
                            Value: userReq?.enable_mfa ? "true" : "false",
                        },
                    ],
                };
                // await cognito.adminUpdateUserAttributes(userCognito).promise();
                await cognito.send(new AdminUpdateUserAttributesCommand(userCognito));
            }
            if (!!getUserByReferralCode) {
                const command = new SendMessageCommand({
                    QueueUrl: queueUrl,
                    MessageBody: JSON.stringify({ data: getUserByReferralCode, functionName: "referralCheck" }),
                });
                await client.send(command);
            }
            return { success: true, message: "User created successfully", data: user.toJSON() };
        }
    } catch (error) {
        console.error("User creation failed", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "create_tenant_user_failed",
            error: JSON.stringify(error),
            data: userReq,
        }
        await addCustomLog(customLogData);

        return { success: false, message: "User creation failed", data: {} };
    }
}

export async function createTenantUser(tenantUserReq: TenantUserRequest, username: string) {
    try {
        if (!isValidEmail(tenantUserReq.email)) {
            return { success: false, message: "Invalid email format" };
        }
        if (tenantUserReq.phone && tenantUserReq.phone.length > 0 && !isValidPhoneNumber(tenantUserReq.phone)) {
            return { success: false, message: "Invalid phone number format" };
        }
        const userData = await Users.findOne({ where: { email: tenantUserReq.email } });
        const checkEmailExists = userData?.toJSON()
        if (checkEmailExists) {
            return { success: false, message: "Email already exists" };
        }

        let newUser: any = "";
        const userCognito: AdminCreateUserCommandInput = {
            UserPoolId: process.env.USER_POOL!,
            Username: tenantUserReq.email,
            // TemporaryPassword: userRequest.password,
            DesiredDeliveryMediums: ["EMAIL"],
            UserAttributes: [
                {
                    Name: "email",
                    Value: tenantUserReq.email,
                },
                {
                    Name: "email_verified",
                    Value: "true",
                },
                {
                    Name: 'family_name',
                    Value: tenantIdExport
                },
                {
                    Name: "name",
                    Value: tenantUserReq.first_name + " " + tenantUserReq.last_name,
                },
            ],
        };
        // newUser = await cognito.adminCreateUser(userCognito).promise();
        newUser = await cognito.send(new AdminCreateUserCommand(userCognito));

        const getRole = await Roles.findOne({ where: { id: tenantUserReq.group } });
        console.info("getRole", getRole);
        let groupCognito = {
            UserPoolId: process.env.USER_POOL,
            Username: newUser.User.Username,
            GroupName: 'admin'
            // GroupName: getRole?.role_name
        }
        // await cognito.adminAddUserToGroup(groupCognito).promise();
        await cognito.send(new AdminAddUserToGroupCommand(groupCognito));

        const user = await Users.create({
            // id: newUser.User.Username,         
            first_name: tenantUserReq.first_name,
            last_name: tenantUserReq.last_name,
            email: tenantUserReq.email,
            tenant_id: tenantIdExport,
            group: tenantUserReq.group,
            username: newUser.User.Username,
            phone: tenantUserReq.phone,
            status: tenantUserReq.status,
            about: tenantUserReq.about,
        });

        return { success: true, message: "User created successfully" };
    } catch (error) {
        console.error("User creation failed", error);
        const customLogData = {
            service_type: "TenantUser createTenantUser",
            type: "create_tenant_user_failed",
            error: JSON.stringify(error),
            data: tenantUserReq,
        }
        await addCustomLog(customLogData);
        return { success: false, message: "User creation failed" };
    }
}

export async function updateTenantUser(tenantUserReq: TenantUserRequest, username: string) {
    try {

        const userData = await Users.findOne({ where: { id: tenantUserReq.id } });
        const checkUser = userData?.toJSON()
        if (!!tenantUserReq.email && !isValidEmail(tenantUserReq.email)) {
            return { success: false, message: "Invalid email format" };
        }
        console.info("tenantUserReq.phone ++++++++++", userData);
        if (tenantUserReq.phone && tenantUserReq.phone.length > 0 && !isValidPhoneNumber(tenantUserReq.phone)) {
            return { success: false, message: "Invalid phone number format" };
        }
        if (!!tenantUserReq?.first_name) {
            let userCognito = {
                UserPoolId: process.env.USER_POOL,
                Username: checkUser?.username,
                UserAttributes: [
                    {
                        Name: "name",
                        Value: tenantUserReq.first_name + " " + tenantUserReq.last_name,
                    },
                ],
            };
            // await cognito.adminUpdateUserAttributes(userCognito).promise();
            await cognito.send(new AdminUpdateUserAttributesCommand(userCognito));
        }
        if (tenantUserReq?.enable_mfa !== undefined && tenantUserReq?.enable_mfa !== null) {
            let userCognito = {
                UserPoolId: process.env.USER_POOL,
                Username: checkUser?.username,
                UserAttributes: [
                    {
                        Name: "custom:enable_mfa",
                        Value: tenantUserReq?.enable_mfa ? "true" : "false",
                    },
                ],
            };
            // await cognito.adminUpdateUserAttributes(userCognito).promise();
            await cognito.send(new AdminUpdateUserAttributesCommand(userCognito));
        }
        const { id, group, email, ...updateFields } = tenantUserReq; // Exclude id from update fields
        const user = await Users.update(updateFields, { where: { id: tenantUserReq.id }, individualHooks: true });

        // user logs activity          
        console.info("User updated successfully", user);

        return { success: true, message: "User updated successfully 111" };
    } catch (error) {
        console.error("User update failed", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "update_tenant_user_failed",
            error: JSON.stringify(error),
            data: tenantUserReq,
        }
        await addCustomLog(customLogData);
        return { success: false, message: "User update failed 222" };
    }
}

export async function getTenantUser(page: number = 1, pageSize: number = 10, is_deleted: boolean = false, search?: string, username?: string) {
    const whereClause = is_deleted ? { status: 'deleted' } : { status: { [Op.ne]: 'deleted' } };
    try {
        const getAlluser = await Users.findAndCountAll(
            {
                include: [
                    {
                        model: Roles,
                        as: 'role',
                        required: false
                    },
                ],
                where: {
                    tenant_id: tenantIdExport,
                    ...whereClause,
                    [Op.or]: [
                        { first_name: { [Op.like]: `%${search || ''}%` } },
                        { last_name: { [Op.like]: `%${search || ''}%` } },
                        { email: { [Op.like]: `%${search || ''}%` } },
                        { about: { [Op.like]: `%${search || ''}%` } },
                        { display_name: { [Op.like]: `%${search || ''}%` } },
                        { phone: { [Op.like]: `%${search || ''}%` } },
                    ]
                },
                limit: pageSize,
                offset: (page - 1) * pageSize,
            }
        );
        return {
            page: page,
            pageSize: pageSize,
            data: getAlluser.rows.map((user) => user.toJSON()),
            total: getAlluser.count,
        };
    } catch (error) {
        console.error("User fetching failed", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "get_tenant_user_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return { success: false, message: "User fetching failed" };
    }
}

export async function deleteTenantUser(id: string, username: string) {
    try {
        const userData = await Users.findOne({ where: { id: id } });
        const checkUser = userData?.toJSON()

        if (!checkUser) return { success: false, message: "User Id not exists" };
        const user = await Users.update({ status: 'deleted', deletedAt: new Date() }, { where: { id: id } });
        const status = await userDisableFunction(checkUser.username)
        return { success: true, message: "User deleted successfully" };
    } catch (error) {
        console.error("User delete failed", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "delete_tenant_user_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return { success: false, message: "User delete failed" };
    }
}

export async function recoverTenantUser(id: string, username: string) {
    try {
        const userData = await Users.findOne({ where: { id: id } });
        const checkUser = userData?.toJSON()
        if (!checkUser) return { success: false, message: "User Id not exists" };
        const user = await Users.update({ status: 'active', deletedAt: null }, { where: { id: id } });
        const status = await userEnableFunction(checkUser.username)
        return { success: true, message: "User recovered successfully" };
    } catch (error) {
        console.error("User recovery failed", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "recover_tenant_user_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return { success: false, message: "User recovery failed" };
    }
}

export async function uploadUserProfileImage({ username, file_type = 'png', hash }: { username: string, file_type: string, hash: string }) {
    try {
        console.info("uploadUserProfileImage+++++", username, file_type, hash);
        const key = `profile-images/${username}_${new Date().getTime()}.${file_type}`; // Unique key for the image
        let signedUrl = '';
        signedUrl = await PutSignedUrlFunction({
            Bucket: process.env.FISLL_ASSETS_BUCKET!,
            Key: key,
            Expires: 3600,
            ContentType: `image/${file_type}`, // Set the content type based on file type
            ContentMD5: hash
        });
        console.info("signedUrl==========", signedUrl);
        // const command = new PutObjectCommand({
        //     Bucket: params.Bucket,
        //     Key: params.Key,
        //     ContentType: params.ContentType,
        //     ContentMD5: params.hash
        // });
        // signedUrl = s3.getSignedUrl('getObject', params);
        // signedUrl = await getSignedUrl(s3, command, { expiresIn: 300 });
        const user = await Users.update({ image_proccess: null }, { where: { username: username } });
        console.info("userprofileupdate==========", user);

        return { signedUrl: signedUrl, file_path: key };
    } catch (error) {
        console.error("Profile image upload failed", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "upload_profile_image_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return { signedUrl: "" };
    }
}

export async function getUserDetails(username: string) {
    try {
        console.info("getUserDetails", username);

        // 1) Fetch base user + small associations (role, gamification_sub_title, current_title_info with conditions & userProgress filtered)
        // keep includes small to avoid heavy group-by queries
        const userData = await Users.findOne({
            where: { username },
            include: [
                { model: Roles, as: "role" },
                {
                    model: SystemSettingsSubTitle,
                    as: "gamification_sub_title",
                    required: false,
                    attributes: ["id", "title", "description"],
                },
                {
                    model: Titles,
                    as: "current_title_info",
                    required: false,
                    include: [
                        {
                            model: ModuleConditions,
                            as: "conditions",
                            required: false,
                            include: [
                                {
                                    model: GamiFicationProgress,
                                    as: "userProgress",
                                    required: false,
                                    // filter userProgress to current user
                                    where: Sequelize.where(
                                        Sequelize.col("current_title_info->conditions->userProgress.user_id"),
                                        "=",
                                        Sequelize.col("Users.id")
                                    ),
                                    attributes: [], // we only need progress through computed fields later
                                },
                            ],
                        },
                    ],
                },
            ],
            // don't request heavy aggregations here
            raw: false,
            nest: true,
            subQuery: false,
        });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found",
                data: null,
            };
        }

        // 2) Kick off concurrent operations: counts, latest title, update last_active, starter check
        const updateLastActivePro = Users.update({ last_active: new Date() }, { where: { id: user.id } });

        const achiveLatestTitlePro = UserGamificationHistory.findOne({
            where: {
                user_id: user.id,
                type: SYSTEM_SETTINGS_TYPES.TITLES,
            },
            include: [
                {
                    model: Titles,
                    as: "title",
                    required: false,
                    attributes: ["id", "name"],
                },
            ],
            order: [["createdAt", "DESC"]],
        });

        const checkStarterPro = checkStarterProgram(username);

        // counts: map to the exact field semantics used earlier
        const sentCountPro = FriendRequest.count({
            where: { sender_id: user.id, status: "accepted", deletedAt: null },
        });

        const receivedCountPro = FriendRequest.count({
            where: { receiver_id: user.id, status: "accepted", deletedAt: null },
        });

        const totalReelsPro = Reels.count({
            where: {
                created_by: user.id,
                status: { [Op.ne]: STATUS.deleted.value },
                is_challenge: false,
            },
        });

        const challengeReelsPro = Reels.count({
            where: {
                created_by: user.id,
                status: { [Op.ne]: STATUS.deleted.value },
                is_challenge: true,
            },
        });

        // subscribers count must only include active courses — keep include for course filter
        const subscribesCoursePro = CourseSubscribers.count({
            where: {
                user_id: user.id,
                status: { [Op.ne]: STATUS.deleted.value },
            },
            include: [
                {
                    model: Courses,
                    as: "course",
                    required: true,
                    where: { is_active: STATUS.active.value },
                    attributes: [],
                },
            ],
        });

        // run all concurrently
        const [
            sent_count,
            received_count,
            total_reels,
            total_challenge,
            subscribs_course_count,
            achiveLatestTitle,
            _updateRes,
            checkstarter,
        ] = await Promise.all([
            sentCountPro,
            receivedCountPro,
            totalReelsPro,
            challengeReelsPro,
            subscribesCoursePro,
            achiveLatestTitlePro,
            updateLastActivePro,
            checkStarterPro,
        ]);

        // convert sequelize instance to plain object
        let userObj: any = user;

        // 3) permissions/modules (unchanged behavior)
        if (userObj.group) {
            const permissions = await Permission.findAll({
                where: { role_id: userObj.group },
                include: [{ model: PermissionModules }],
                order: [[PermissionModules, "order", "ASC"], [PermissionModules, "id", "ASC"]],
            });

            const modules = permissions?.map((perm: any) => ({
                id: perm?.PermissionModule?.id,
                label: perm?.PermissionModule?.label,
                slug: perm?.PermissionModule?.slug,
                path: perm?.PermissionModule?.path,
                parent: perm?.PermissionModule?.parent,
                dynamic_path: perm?.PermissionModule?.dynamic_path,
                status: perm?.PermissionModule?.status,
                permission: {
                    can_view: perm?.can_view,
                    can_create: perm?.can_create,
                    can_update: perm?.can_update,
                    can_delete: perm?.can_delete,
                },
            }));
            userObj.modules = modules;
        }

        // 4) profile_url logic (preserve original behavior exactly)
        let res_200 = "";
        if (userObj.profile_url) {
            res_200 = user?.image_proccess === "success"
                ? getOptimizedImage(user?.profile_url)
                : `${process.env.PROFILE_DOMAIN}/${user?.profile_url}`;
            console.info(res_200, "res_2000", user?.image_proccess, user);
        }
        userObj.profile_url = res_200;

        // 5) title conditions: compute without N+1 queries
        // conditions are present on user.current_title_info?.conditions
        const conditions = (user?.current_title_info?.conditions) ?? [];

        // collect values per module type to batch fetch related entities
        const courseIds: any[] = [];
        const challengeIds: any[] = [];
        const badgeIds: any[] = [];
        const subtitleIds: any[] = [];
        const levelIds: any[] = [];

        conditions.forEach((cond: any) => {
            const val = cond.value;
            switch (true) {
                case cond.module === MODULE_METRICS.courses.key &&
                    cond.metric === MODULE_METRICS.courses.metrics.specific_courses.key:
                    if (val != null) courseIds.push(val);
                    break;
                case cond.module === MODULE_METRICS.challenge.key &&
                    cond.metric === MODULE_METRICS.challenge.metrics.specific_challenges.key:
                    if (val != null) challengeIds.push(val);
                    break;
                case cond.module === MODULE_METRICS.badge.key &&
                    cond.metric === MODULE_METRICS.badge.metrics.specific_badge.key:
                    if (val != null) badgeIds.push(val);
                    break;
                case cond.module === MODULE_METRICS.sub_title.key &&
                    cond.metric === MODULE_METRICS.sub_title.metrics.specific_subtitle.key:
                    if (val != null) subtitleIds.push(val);
                    break;
                case cond.module === MODULE_METRICS.level.key &&
                    cond.metric === MODULE_METRICS.level.metrics.level_completed.key:
                    if (val != null) levelIds.push(val);
                    break;
                default:
                    break;
            }
        });

        // batch fetch all referenced entities (only when arrays are non-empty)
        const [
            coursesArr,
            challengesArr,
            badgesArr,
            subtitlesArr,
            levelsArr,
        ] = await Promise.all([
            courseIds.length ? Courses.findAll({ where: { id: courseIds }, raw: true }) : Promise.resolve([]),
            challengeIds.length ? Challenges.findAll({ where: { id: challengeIds }, raw: true }) : Promise.resolve([]),
            badgeIds.length ? SystemSettingsBadges.findAll({ where: { id: badgeIds }, raw: true }) : Promise.resolve([]),
            subtitleIds.length ? SystemSettingsSubTitle.findAll({ where: { id: subtitleIds }, raw: true }) : Promise.resolve([]),
            levelIds.length ? SystemSettingsLevel.findAll({ where: { id: levelIds }, raw: true }) : Promise.resolve([]),
        ]);

        const coursesById = Object.fromEntries((coursesArr || []).map((c: any) => [String(c.id), c]));
        const challengesById = Object.fromEntries((challengesArr || []).map((c: any) => [String(c.id), c]));
        const badgesById = Object.fromEntries((badgesArr || []).map((c: any) => [String(c.id), c]));
        const subtitlesById = Object.fromEntries((subtitlesArr || []).map((c: any) => [String(c.id), c]));
        const levelsById = Object.fromEntries((levelsArr || []).map((c: any) => [String(c.id), c]));

        // build conditionData preserving message generation and progress/is_completed logic
        let conditionData: {
            message: string;
            is_completed: boolean;
            progress: number | string;
            title: string;
        }[] = [];

        // get results from checkstarter (already fetched)
        const checkstarterRes = checkstarter || { progress: 0, progress_status: false };

        if (userObj?.current_title_info?.order == 1) {
            conditionData.push({
                message: "Complete all starter games",
                title: userObj?.current_title_info?.name,
                is_completed: (checkstarterRes?.progress || 0) >= 100,
                progress: (checkstarterRes?.progress || 0),
            });
        } else {
            // map each condition and attach the relevant batch-fetched data
            const conditionsData = conditions.map((condition: any) => {
                const plain = (typeof condition.get === "function") ? condition.get({ plain: true }) : { ...condition };
                // attach resolved entities
                let course = null;
                let challenge = null;
                let badge = null;
                let sub_title = null;
                let level = null;

                // pick related entity depending on module/metric
                switch (true) {
                    case plain.module === MODULE_METRICS.courses.key &&
                        plain.metric === MODULE_METRICS.courses.metrics.specific_courses.key:
                        course = coursesById[String(plain.value)] || null;
                        break;
                    case plain.module === MODULE_METRICS.challenge.key &&
                        plain.metric === MODULE_METRICS.challenge.metrics.specific_challenges.key:
                        challenge = challengesById[String(plain.value)] || null;
                        break;
                    case plain.module === MODULE_METRICS.badge.key &&
                        plain.metric === MODULE_METRICS.badge.metrics.specific_badge.key:
                        badge = badgesById[String(plain.value)] || null;
                        break;
                    case plain.module === MODULE_METRICS.sub_title.key &&
                        plain.metric === MODULE_METRICS.sub_title.metrics.specific_subtitle.key:
                        sub_title = subtitlesById[String(plain.value)] || null;
                        break;
                    case plain.module === MODULE_METRICS.level.key &&
                        plain.metric === MODULE_METRICS.level.metrics.level_completed.key:
                        level = levelsById[String(plain.value)] || null;
                        break;
                }

                // preserve original message & progress computation
                const message = generateMessage({ ...plain, course, challenge, badge, sub_title, level });
                return {
                    ...plain,
                    course,
                    challenge,
                    badge,
                    sub_title,
                    level,
                    message,
                };
            });

            // map to final conditionData shape preserving is_completed / progress fields
            conditionData = conditionsData.map((c: any) => {
                return {
                    message: c.message,
                    title: userObj?.current_title_info?.name,
                    is_completed: c.is_completed || false,
                    progress: (c.progress || 0).toFixed ? (c.progress || 0).toFixed(2) : (c.progress || 0),
                };
            });
        }

        // 6) Compose final user object exactly as original function
        userObj = {
            ...userObj,
            title: achiveLatestTitle?.title?.name,
            title_conditions: conditionData,
        };

        const finalResponse = {
            ...userObj,
            sent_count: sent_count,
            received_count: received_count,
            total_reels: total_reels,
            total_challenge: total_challenge,
            subscribs_course_count: subscribs_course_count,
            total_friend: (parseInt(String(sent_count || "0")) || 0) + (parseInt(String(received_count || "0")) || 0),
            starter_progress_status: checkstarterRes.progress_status,
        };

        return finalResponse;
    } catch (error) {
        // keep behavior same as original, but log details to help debugging (do not change return shape)
        console.error("User details fetching failed", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "get_tenant_user_failed",
            error: JSON.stringify(error),
            data: [],
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "User details fetching failed",
            data: null
        };
    }
}


// export async function getUserDetails(username: string) {
//     try {
//         console.log("getUserDetails", username);
//         const user = await Users.findOne({
//             where: { username },
//             include: [
//                 {
//                     model: Roles,
//                     as: 'role',
//                 },
//                 {
//                     model: FriendRequest,
//                     as: 'sentRequests',
//                     attributes: [],
//                     required: false,
//                     where: { status: 'accepted', deletedAt: null },
//                 },
//                 {
//                     model: FriendRequest,
//                     as: 'sentFriendRequest',
//                     attributes: [],
//                     required: false,
//                     where: { status: 'accepted', deletedAt: null },
//                 },
//                 {
//                     model: Reels,
//                     as: 'reels',
//                     required: false,
//                     attributes: [],
//                     where: {
//                         status: { [Op.ne]: STATUS.deleted.value },
//                         is_challenge: false,
//                     },
//                 },
//                 {
//                     model: Reels,
//                     as: 'challenge_reels',
//                     required: false,
//                     attributes: [],
//                     where: {
//                         status: { [Op.ne]: STATUS.deleted.value },
//                         is_challenge: true,
//                     },
//                 },
//                 {
//                     model: CourseSubscribers,
//                     as: 'subscribers',
//                     required: false,
//                     attributes: [],
//                     include: [
//                         {
//                             model: Courses,
//                             as: 'course',
//                             required: true,
//                             attributes: [],
//                             where: {
//                                 is_active: STATUS.active.value,
//                             }
//                         }
//                     ],
//                     where: {
//                         status: { [Op.ne]: STATUS.deleted.value },
//                         // course_id: { [Op.notIn]: courseIdsArray },
//                     },
//                 },
//                 {
//                     model: SystemSettingsSubTitle,
//                     as: 'gamification_sub_title',
//                     required: false,
//                     attributes: ['id', 'title', 'description'],
//                 },
//                 {
//                     model: Titles,
//                     as: 'current_title_info',
//                     include: [
//                         {
//                             model: ModuleConditions,
//                             as: 'conditions',
//                             required: false,
//                             include: [
//                                 {
//                                     model: GamiFicationProgress,
//                                     as: 'userProgress',
//                                     required: false,
//                                     where: Sequelize.where(
//                                         Sequelize.col('current_title_info->conditions->userProgress.user_id'),
//                                         '=',
//                                         Sequelize.col('Users.id')
//                                     ),
//                                     attributes: [],
//                                 },
//                             ],
//                             attributes: {
//                                 include: [
//                                     [
//                                         Sequelize.literal(`
//                                             CASE 
//                                               WHEN MAX("current_title_info->conditions->userProgress"."progress") = 100 THEN true
//                                               ELSE false
//                                             END
//                                           `),
//                                         'is_completed',
//                                     ],
//                                     [
//                                         Sequelize.fn(
//                                             'COALESCE',
//                                             Sequelize.fn('MAX', Sequelize.col('current_title_info->conditions->userProgress.progress')),
//                                             0
//                                         ),
//                                         'progress',
//                                     ],
//                                 ],
//                             },
//                         },
//                     ],
//                 },
//             ],
//             attributes: {
//                 include: [
//                     [fn('COUNT', fn('DISTINCT', col('sentRequests.id'))), 'sent_count'],
//                     [fn('COUNT', fn('DISTINCT', col('sentFriendRequest.id'))), 'received_count'],
//                     [fn('COUNT', fn('DISTINCT', col('reels.id'))), 'total_reels'],
//                     [fn('COUNT', fn('DISTINCT', col('challenge_reels.id'))), 'total_challenge'],
//                     [fn('COUNT', fn('DISTINCT', col('subscribers.id'))), 'subscribs_course_count'],
//                 ],
//             },
//             group: [
//                 'Users.id',
//                 'role.id',
//                 'gamification_sub_title.id',
//                 'current_title_info.id',
//                 'current_title_info->conditions.id',
//             ],

//             raw: false,
//             nest: true,
//             subQuery: false,
//         });
//         if (!user) {
//             return {
//                 success: false,
//                 message: "User not found",
//                 data: null
//             };
//         }
//         const updateLastActivePro = Users.update({ last_active: new Date() }, { where: { id: user.id } });
//         let achiveLatestTitlePro = UserGamificationHistory.findOne({
//             where: {
//                 user_id: user.id,
//                 type: SYSTEM_SETTINGS_TYPES.TITLES,
//             },
//             include: [
//                 {
//                     model: Titles,
//                     as: 'title',
//                     required: false,
//                     attributes: ['id', 'name'],
//                 },
//             ],
//             order: [['createdAt', 'DESC']],
//         });
//         const [achiveLatestTitle, _] = await Promise.all([achiveLatestTitlePro, updateLastActivePro]);
//         console.log("useruseruseruser 2333", JSON.stringify(user), JSON.stringify(achiveLatestTitle));
//         let userObj = user.toJSON();
//         if (userObj.group) {
//             const permissions = await Permission.findAll({
//                 where: { role_id: userObj.group },
//                 include: [{ model: PermissionModules }],
//                 order: [[PermissionModules, 'order', 'ASC'], [PermissionModules, 'id', 'ASC']]
//             });

//             const modules = permissions?.map((perm: any) => ({
//                 id: perm?.PermissionModule?.id,
//                 label: perm?.PermissionModule?.label,
//                 slug: perm?.PermissionModule?.slug,
//                 path: perm?.PermissionModule?.path,
//                 parent: perm?.PermissionModule?.parent,
//                 dynamic_path: perm?.PermissionModule?.dynamic_path,
//                 status: perm?.PermissionModule?.status,
//                 permission: {
//                     can_view: perm?.can_view,
//                     can_create: perm?.can_create,
//                     can_update: perm?.can_update,
//                     can_delete: perm?.can_delete
//                 }
//             }));
//             userObj.modules = modules;
//         }
//         let res_200 = ""
//         if (userObj.profile_url) {
//             res_200 = user?.image_proccess === "success" ? getOptimizedImage(user?.profile_url) : `${process.env.PROFILE_DOMAIN}/${user?.profile_url}`;
//             console.log(res_200, "res_2000", user?.image_proccess, user)
//         }
//         userObj.profile_url = res_200;
//         const checkstarterPro = checkStarterProgram(username)
//         console.log("User details fetched successfully", userObj);
//         let conditionData: {
//             message: string;
//             is_completed: boolean;
//             progress: number;
//             title: string;
//         }[] = [];
//         const conditions = user?.current_title_info?.conditions ?? [];
//         const conditionPromises = conditions.map(async (condition: ModuleConditions) => {
//             let data = condition.get({ plain: true });
//             let course = null;
//             let challenge = null;
//             let badge = null;
//             let sub_title = null;
//             let level = null;

//             switch (true) {
//                 case condition.module === MODULE_METRICS.courses.key &&
//                     condition.metric === MODULE_METRICS.courses.metrics.specific_courses.key:
//                     course = await Courses.findOne({ where: { id: condition.value }, raw: true });
//                     break;

//                 case condition.module === MODULE_METRICS.challenge.key &&
//                     condition.metric === MODULE_METRICS.challenge.metrics.specific_challenges.key:
//                     challenge = await Challenges.findOne({ where: { id: condition.value }, raw: true });
//                     break;

//                 case condition.module === MODULE_METRICS.badge.key &&
//                     condition.metric === MODULE_METRICS.badge.metrics.specific_badge.key:
//                     badge = await SystemSettingsBadges.findOne({ where: { id: condition.value }, raw: true });
//                     break;

//                 case condition.module === MODULE_METRICS.sub_title.key &&
//                     condition.metric === MODULE_METRICS.sub_title.metrics.specific_subtitle.key:
//                     sub_title = await SystemSettingsSubTitle.findOne({ where: { id: condition.value }, raw: true });
//                     break;

//                 case condition.module === MODULE_METRICS.level.key &&
//                     condition.metric === MODULE_METRICS.level.metrics.level_completed.key:
//                     level = await SystemSettingsLevel.findOne({ where: { id: condition.value }, raw: true });
//                     break;
//             }

//             return {
//                 ...data,
//                 course,
//                 challenge,
//                 badge,
//                 sub_title,
//                 level,
//             };
//         });
//         const [checkstarter, conditionsData] = await Promise.all([checkstarterPro, Promise.all(conditionPromises)]);
//         if (userObj?.current_title_info?.order == 1) {
//             conditionData.push({
//                 message: "Complete all starter games",
//                 title: userObj?.current_title_info?.name,
//                 is_completed: (checkstarter?.progress || 0) >= 100,
//                 progress: (checkstarter?.progress || 0)
//             });
//         } else {
//             console.log("conditions", JSON.stringify(conditionsData), JSON.stringify(userObj?.current_title_info));
//             conditionData = conditionsData.map((c) => {
//                 const message = generateMessage(c);
//                 return {
//                     message,
//                     title: userObj?.current_title_info?.name,
//                     is_completed: c.is_completed || false,
//                     progress: (c.progress || 0).toFixed(2)
//                 }
//             });
//         }
//         // const totalProgress = conditionData.reduce((sum, cond: any) => sum + Number(cond.progress || 0), 0);
//         // const avgProgress = conditions.length ? Number((totalProgress / conditions.length).toFixed(2)) : 0;
//         userObj = {
//             ...userObj,
//             // current_title_progress: avgProgress,
//             // title: user?.current_title_info?.name,
//             title: achiveLatestTitle?.title?.name,
//             title_conditions: conditionData,
//         }
//         return {
//             ...userObj,
//             total_friend: (parseInt(userObj?.sent_count || "0") || 0) + (parseInt(userObj?.received_count || "0") || 0),
//             starter_progress_status: checkstarter.progress_status
//         };
//     } catch (error) {
//         console.log("User details fetching failed", error);
//         const customLogData = {
//             service_type: "TenantUser getUserDetails",
//             error: ERROR_LOG.error,
//             errorMessage: error,
//         }
//         await addCustomLog(customLogData);
//         return null
//     }
// }

export async function getUserList(username: string, page: number = 1, pageSize: number = 10, is_deleted: boolean = false, search?: string, sort_by?: string, sort_order?: string) {
    const whereClause = is_deleted ? { status: 'deleted' } : { status: { [Op.ne]: 'deleted' } };
    try {
        const getAlluser = await Users.findAndCountAll(
            {
                where: {
                    tenant_id: null,
                    group: null, // Assuming you want to fetch users without a group
                    ...whereClause,
                    [Op.or]: [
                        { first_name: { [Op.like]: `%${search || ''}%` } },
                        { last_name: { [Op.like]: `%${search || ''}%` } },
                        { email: { [Op.like]: `%${search || ''}%` } },
                        { about: { [Op.like]: `%${search || ''}%` } },
                        { display_name: { [Op.like]: `%${search || ''}%` } },
                        { phone: { [Op.like]: `%${search || ''}%` } },
                    ]
                },
                limit: pageSize,
                ...(sort_by && sort_order ? { order: [[sort_by, sort_order]] } : {}),
                offset: (page - 1) * pageSize,
            }
        );
        // Generate signed S3 URLs for profile images
        const usersWithSignedUrls = await Promise.all(getAlluser.rows.map(async (user) => {
            const userObj = user.toJSON();
            if (userObj.profile_url) {
                userObj.profile_url = getOptimizedImage(userObj.profile_url);
            }
            return {
                ...userObj
            }
        }));

        return {
            page: page,
            pageSize: pageSize,
            data: usersWithSignedUrls,
            total: getAlluser.count,
        };
    } catch (error) {
        console.error("User fetching failed", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "get_tenant_user_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return { success: false, message: "User fetching failed" };
    }
}

export async function getUserLogs(username: string) {
    // const s3 = new AWS.S3();
    const key = `user-logs/${username}.json`; // Unique key for the image
    try {
        console.log("getUserLogs++++++++++++", key);
        // const file = await s3.getObject({
        //     Bucket: process.env.FISLL_ASSETS_BUCKET,
        //     Key: key
        // }).promise();
        const file = await s3.send(new GetObjectCommand({
            Bucket: process.env.FISLL_ASSETS_BUCKET,
            Key: key
        }));
        // const existingData = JSON.parse(file.Body?.toString() || '{}');
        // console.log("existingDataexistingData", existingData);
        let bodyString = "";
        if (file.Body instanceof Readable) {
            const chunks: any[] = [];
            for await (const chunk of file.Body) {
                chunks.push(chunk as any);
            }
            bodyString = Buffer.concat(chunks).toString("utf-8");
        } else if (file.Body instanceof Uint8Array) {
            bodyString = Buffer.from(file.Body).toString("utf-8");
        } else {
            throw new Error("Unsupported S3 Body type");
        }

        let existingData = JSON.parse(bodyString || "{}");
        return existingData
    } catch (error) {
        console.error("getUserLogs++++++++++++", error);
    }
}
export async function checkValidDisplayname(display_name: string, username: string) {
    try {
        console.log("checkValidDisplayname++++++++++++", display_name, username);
        if (!display_name && display_name == "") {
            return { success: false, message: "Required display name" };
        }
        const existingUser = await Users.findOne({
            where: {
                [Op.and]: [
                    where(fn('LOWER', col('display_name')), display_name.toLowerCase()),
                ]
            }
        });
        const existingUserData = existingUser?.toJSON()
        if (existingUserData) {
            return { success: false, message: "Player name already exists" };
        }
        return { success: true, message: "Player name is available" };
    } catch (error) {
        console.error("checkValidDisplayname++++++++++++", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "check_valid_displayname_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return { success: false, message: "Player name checking Failed" };
    }
}


export const getProfileImageUploadStatus = async (userId: string, username: string) => {
    try {
        const userData = await Users.findOne({ where: { id: userId } });
        const user = userData?.toJSON()
        return {
            status: user?.image_proccess || "",
            success: Boolean(user),
            message: user ? "Profile image upload status fetched successfully" : "User not found"
        }
    } catch (error) {
        console.error("getProfileImageUploadStatus error:", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "get_profile_image_upload_status_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return {
            status: "",
            success: false,
            message: "Error fetching profile image upload status"
        };
    }
}

export async function updateFCMToken(username: string, fcm_token: string) {
    console.info("updateFCMToken username---------", username);
    const userData = await Users.findOne({ where: { username: username } });
    const user = userData?.toJSON()
    try {
        if (!user) {
            return { success: false, message: "User not found" };
        }
        await Users.update(
            { fcm_token: fcm_token },
            { where: { username: username } }
        );
        return { success: true, message: "FCM token updated successfully" };
    } catch (error) {
        console.info("getProfileImageUploadStatus user:", user);
        const customLogData = {
            service_type: "TenantUser",
            type: "update_fcm_token_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return { success: false, message: "FCM token updating issue" };
    }
}

export const getSuggestionUsers = async (username: string) => {
    try {
        let users = await Users.findAll({
            where: {
                deletedAt: null,
                status: 'active',
            },
            order: Sequelize.literal('RANDOM()'),
            limit: 5
        });
        users = users.map((u) => u.toJSON());
        if (users?.length) {
            users = users?.map((user: any) => {
                if (user?.profile_url) {
                    user.profile_url = getOptimizedImage(user?.profile_url);
                }
                return user;
            });
        }
        return { success: true, message: "Users suggested successfully", data: users };
    } catch (error) {
        console.error('Error fetching random users:', error);
        const customLogData = {
            service_type: "TenantUser getSuggestionUsers",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return { success: false, message: "Error fetching users" };
    }
}
export const generateRefferalCode = async (username: string) => {
    console.info("generateRefferalCode username---------", username);
    try {
        const userData = await Users.findOne({ where: { username: username } });
        const user = userData?.toJSON()
        if (!user) {
            return { success: false, message: "User not found" };
        }
        if (user?.referral_code) {
            const branchLink = await generateBranchReferralLink(user?.referral_code, user);
            return { success: true, message: "Refferal link generated successfully", referral_code: user?.referral_code, link: branchLink };
        }
        const refferalCode = generateRefferalUUIDCode();
        await Users.update(
            { referral_code: refferalCode },
            { where: { username: username } }
        );
        const branchLink = await generateBranchReferralLink(refferalCode, user);
        return { success: true, message: "Refferal link generated successfully", referral_code: refferalCode, link: branchLink };
    } catch (error) {
        console.error("generateRefferalCode error:", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "generate_refferal_code_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return { success: false, message: "Refferal link generating issue" };
    }
}
export const getuserReferrals = async (username: string, page: number = 1, pageSize: number = 10) => {
    console.info("getuserReferrals username---------", username);
    try {
        let refferals: any = {}
        const userData = await Users.findOne({ where: { username: username } });
        const user = userData?.toJSON()
        if (!user) {
            return { success: false, message: "User not found" };
        }
        if (!!user?.referral_code) {
            refferals = await Users.findAndCountAll(
                {
                    where:
                        { referral_by: user?.referral_code },
                    limit: pageSize,
                    offset: (page - 1) * pageSize,
                    attributes: ['id', 'first_name', 'last_name', 'display_name', 'profile_url', 'createdAt']
                }
            );
            refferals = refferals.map((user: any) => user.toJSON());
        }
        const refferalsData = refferals?.rows?.map((user: any) => {
            if (user?.profile_url) {
                user.profile_url = getOptimizedImage(user?.profile_url);
            }
            return user;
        });
        return {
            success: true,
            message: "Refferals fetched successfully",
            data: refferalsData,
            page: page,
            pageSize: pageSize,
            total: refferals?.count
        };
    } catch (error) {
        console.error("Refferals user:", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "get_user_referrals_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return { success: false, message: "Refferals issue", data: null };
    }
}
export const getUserXpPointsHistory = async (
    username: string,
    page = 1,
    pageSize = 10
) => {
    try {
        const userData = await Users.findOne({ where: { username } });
        const user = userData?.toJSON()

        if (!user) {
            return { success: false, message: "User not found", data: [], total: 0 };
        }

        const { count, rows } = await UserEarnXP.findAndCountAll({
            where: { user_id: user.id },
            include: [
                { model: CourseModules, as: "module", attributes: ["title"] },
                { model: Challenges, as: "challenge", attributes: ["title"] },
                { model: SystemSettingsXp, as: "gamification_xp", attributes: ["name"] },
            ],
            attributes: [
                [Sequelize.col("module.title"), "module_title"],
                "earned_xp",
                "createdAt",
            ],
            order: [["createdAt", "DESC"]],
            limit: pageSize,
            offset: (page - 1) * pageSize,
            raw: true,
            nest: true,
        });

        const data = rows.map((item) => {
            const { module, challenge, gamification_xp } = item;

            const moduleTitle =
                module?.title
                    ? `${module.title} game module`
                    : challenge?.title
                        ? `${challenge.title} challenge`
                        : gamification_xp?.name
                            ? gamification_xp.name
                            : "General Activity";

            return {
                ...item,
                module_title: moduleTitle,
            };
        });

        return {
            success: true,
            message: "XP points history fetched successfully",
            data,
            page,
            pageSize,
            total: count,
        };
    } catch (error) {
        console.error("XP points history error:", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "get_user_xp_points_history_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "XP points history issue",
            data: [],
        };
    }
};
export const getUserXpPointsHistoryAdmin = async (id: string, page: number = 1, pageSize: number = 10, username: string) => {
    try {
        const xpPointsHistory = await UserEarnXP.findAndCountAll({
            where: { user_id: id },
            include: [
                {
                    model: CourseModules,
                    as: 'module',
                    required: false,
                    attributes: ['title']
                },
                {
                    model: Challenges,
                    as: 'challenge',
                    required: false,
                    attributes: ['title']
                },
                {
                    model: SystemSettingsXp,
                    as: 'gamification_xp',
                    required: false,
                    attributes: ['name']
                },
            ],
            attributes: [
                [Sequelize.col('module.title'), 'module_title'],
                'earned_xp',
                'createdAt'
            ],
            order: [["createdAt", "DESC"]],
            limit: pageSize,
            offset: (page - 1) * pageSize,
            raw: true,
            nest: true,
        });
        const data = [];
        for (let i = 0; i < xpPointsHistory?.rows?.length; i++) {
            let title = "";
            if (xpPointsHistory?.rows?.[i]?.module?.title) {
                title = `${xpPointsHistory?.rows?.[i]?.module?.title} game module`;
            } else if (xpPointsHistory?.rows?.[i]?.challenge?.title) {
                title = `${xpPointsHistory?.rows?.[i]?.challenge?.title} challenge`;
            } else if (xpPointsHistory?.rows?.[i]?.gamification_xp?.name) {
                title = `${xpPointsHistory?.rows?.[i]?.gamification_xp?.name}`;
            } else {
                title = "General Activity";
            }

            data.push({
                ...xpPointsHistory?.rows[i],
                module_title: title,
                earned_xp: xpPointsHistory?.rows[i]?.earned_xp,
            })

        }
        return {
            success: true,
            message: "Xp points history fetched successfully",
            data: data,
            page: page,
            pageSize: pageSize,
            total: xpPointsHistory?.count
        };
    } catch (error) {
        console.error("Xp points history user:", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "get_user_xp_points_history_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return { success: false, message: "Xp points history issue", data: null };
    }
}

export async function getUserCoursesTimeLine(username: string) {
    // const s3 = new AWS.S3();
    const key = `user-logs/${username}.json`; // Unique key for the image
    try {
        // const file = await s3.getObject({
        //     Bucket: process.env.FISLL_ASSETS_BUCKET,
        //     Key: key
        // }).promise();
        const file = await s3.send(new GetObjectCommand({
            Bucket: process.env.FISLL_ASSETS_BUCKET!,
            Key: key
        }));
        // const existingData = JSON.parse(file.Body?.toString() || '{}');
        let bodyString = "";
        if (file.Body instanceof Readable) {
            const chunks: any[] = [];
            for await (const chunk of file.Body) {
                chunks.push(chunk);
            }
            bodyString = Buffer.concat(chunks).toString("utf-8");
        } else if (file.Body instanceof Uint8Array) {
            bodyString = Buffer.from(file.Body).toString("utf-8");
        } else {
            throw new Error("Unsupported S3 Body type");
        }

        let existingData = JSON.parse(bodyString || "{}");

        if (existingData && existingData?.user_activity?.length > 0) {
            console.info("existingDataexistingData user_activity", existingData?.user_activity);
            return existingData?.user_activity.sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        }
        return []
    } catch (error) {
        console.error("getUserCoursesTimeLine error:", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "get_user_courses_time_line_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return [];
    }
}

export async function getUserViewReelsList(userId: string, page: number = 1, pageSize: number = 10, username: string) {
    try {
        const whatchedreels = await ReelsWatch.findAndCountAll({
            where: { user_id: userId },
            include: [
                {
                    model: Reels,
                    as: "reel",
                    required: false,
                    attributes: ["id", "name", "description", "total_likes", "total_views", "total_comments"]
                }
            ],
            attributes: ['id', 'reel_id', 'user_id', 'watch_time', 'createdAt'],
            order: [['createdAt', 'DESC']],
            limit: pageSize,
            offset: (page - 1) * pageSize,
        });
        return {
            success: true,
            message: "whatched Reels fetched successfully",
            data: whatchedreels.rows,
            page: page,
            pageSize: pageSize,
            total: whatchedreels.count
        };
    } catch (error) {
        console.error("Reels user:", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "get_user_view_reels_list_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return { success: false, message: "Reels issue", data: null };
    }
}

export async function getCurrentUserLevelDetails(username: string, user_id?: string) {
    try {
        const userData = await Users.findOne({
            where: { id: user_id },
            include: [
                {
                    model: SystemSettingsLevel,
                    as: "gamification_level",
                    required: false,
                    attributes: ["id", "name", "logic_type"],
                    include: [
                        {
                            model: ModuleConditions,
                            as: "conditions",
                            required: false,
                            attributes: ["id", "type", "type_id", "module", "metric", "operator", "value", "createdAt"]
                        }
                    ]
                }
            ],
        });
        const data = userData?.toJSON()
        if (!data?.id) {
            return {
                success: false,
                message: "User not found",
                data: {
                    current_level: "",
                    progress: 0,
                    conditions: []
                }
            };
        }
        const conditions = data?.gamification_level?.conditions ?? [];
        const conditionPromises = conditions.map(async (condition: ModuleConditions) => {
            let course = null;
            let challenge = null;
            let badge = null;
            let sub_title = null;
            let level = null;

            switch (true) {
                case condition.module === MODULE_METRICS.courses.key &&
                    condition.metric === MODULE_METRICS.courses.metrics.specific_courses.key:
                    course = await Courses.findOne({ where: { id: condition.value }, raw: true });
                    break;

                case condition.module === MODULE_METRICS.challenge.key &&
                    condition.metric === MODULE_METRICS.challenge.metrics.specific_challenges.key:
                    challenge = await Challenges.findOne({ where: { id: condition.value }, raw: true });
                    break;

                case condition.module === MODULE_METRICS.badge.key &&
                    condition.metric === MODULE_METRICS.badge.metrics.specific_badge.key:
                    badge = await SystemSettingsBadges.findOne({ where: { id: condition.value }, raw: true });
                    break;

                case condition.module === MODULE_METRICS.sub_title.key &&
                    condition.metric === MODULE_METRICS.sub_title.metrics.specific_subtitle.key:
                    sub_title = await SystemSettingsSubTitle.findOne({ where: { id: condition.value }, raw: true });
                    break;

                case condition.module === MODULE_METRICS.level.key &&
                    condition.metric === MODULE_METRICS.level.metrics.level_completed.key:
                    level = await SystemSettingsLevel.findOne({ where: { id: condition.value }, raw: true });
                    break;
            }

            return {
                ...condition,
                course,
                challenge,
                badge,
                sub_title,
                level,
            };
        });
        const [conditionData, levelProgress, allProgress] = await Promise.all([
            Promise.all(conditionPromises),
            getLevelProgress({ user_id: data?.id, level_id: data?.current_level }),
            GamiFicationProgress.findAll({
                where: { user_id: data?.id },
                raw: true
            })
        ]);
        // const conditionsMessages = conditionData.map(generateMessage);
        const progressMap = Object.fromEntries(
            allProgress.map(p => [p.condition_id, p.progress])
        );
        const conditionsCompleted = conditionData.map(condition => {
            const message = generateMessage(condition);
            const progress = progressMap[condition.id] || 0;
            const is_completed = progress >= 100;
            return {
                message,
                is_completed
            };
        });
        return {
            success: true,
            message: "Level fetched successfully",
            data: {
                current_level: data?.gamification_level?.name || "",
                progress: levelProgress || 0,
                conditions: conditionsCompleted,
                logic_type: data?.gamification_level?.logic_type || "",
            },
        };
    } catch (error) {
        console.error("currentLevelInfo error", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "get_current_user_level_details_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to fetch level details",
            data: {
                current_level: "",
                progress: 0,
                conditions: []
            }
        };
    }
}

export const getCurrentUserBadges = async (username: string, user_id?: string) => {
    try {
        const userData = await Users.findOne({ where: { id: user_id } });
        const user = userData?.toJSON()
        if (!user) {
            return { success: false, message: "User not found", data: [] };
        }

        // Load badges with conditions + user progress + whether the badge is achieved
        const badgesRaw = await SystemSettingsBadges.findAll({
            attributes: {
                include: [
                    [
                        Sequelize.literal(`
                CASE WHEN "userBadges"."id" IS NOT NULL THEN TRUE ELSE FALSE END
              `),
                        "is_achieved",
                    ],
                ],
            },
            include: [
                {
                    model: UserGamificationHistory,
                    as: "userBadges",
                    attributes: [],
                    required: false,
                    where: {
                        user_id: user.id,
                        type: SYSTEM_SETTINGS_TYPES.BADGES,
                    },
                },
                {
                    model: ModuleConditions,
                    as: "conditions",
                    required: false,
                    attributes: {
                        include: [
                            [
                                Sequelize.literal(`
                    CASE WHEN "conditions->userProgress"."progress" = 100 THEN TRUE ELSE FALSE END
                  `),
                                "is_completed",
                            ],
                            [Sequelize.literal(`"conditions->userProgress"."progress"`), "progress"],
                        ],
                    },
                    include: [
                        {
                            model: GamiFicationProgress,
                            as: "userProgress",
                            attributes: ["progress"],
                            required: false,
                            where: { user_id: user.id },
                        },
                    ],
                },
            ],
            order: [Sequelize.literal('"is_achieved" DESC'), ["createdAt", "DESC"]],
            subQuery: false,
        });

        const badges = badgesRaw.map((b) => b.get({ plain: true }));

        // Group condition values by module so we only query the correct tables with correct types
        const idsByModule: {
            courses: string[];
            challenges: string[];
            badges: string[];
            sub_titles: (number | string)[];
            levels: (number | string)[];
        } = { courses: [], challenges: [], badges: [], sub_titles: [], levels: [] };

        badges.forEach((badge) => {
            (badge.conditions || []).forEach((c: any) => {
                const val = c.value;
                switch (c.module) {
                    case MODULE_METRICS.courses.key:
                        idsByModule.courses.push(val);
                        break;
                    case MODULE_METRICS.challenge.key:
                        idsByModule.challenges.push(val);
                        break;
                    case MODULE_METRICS.badge.key:
                        idsByModule.badges.push(val);
                        break;
                    case MODULE_METRICS.sub_title.key:
                        // subtitles appear numeric in your schema — convert if possible
                        idsByModule.sub_titles.push(isNaN(Number(val)) ? val : Number(val));
                        break;
                    case MODULE_METRICS.level.key:
                        idsByModule.levels.push(isNaN(Number(val)) ? val : Number(val));
                        break;
                    default:
                        break;
                }
            });
        });

        // Helper that executes a findAll only if ids array has elements; else returns []
        const fetchIf = async (model: any, ids: any[]) => {
            if (!ids || ids.length === 0) return [];
            // remove duplicates
            let uniq = Array.from(new Set(ids));
            // filter invalid UUIDs if required
            uniq = uniq.filter((x) => isValidUUID(String(x)));

            if (uniq.length === 0) return [];

            return model.findAll({ where: { id: { [Op.in]: uniq } }, raw: true });
        };

        // Run queries in parallel but only for non-empty id lists
        const [
            courses,
            challenges,
            badgeEntities,
            subTitles,
            levels,
        ] = await Promise.all([
            fetchIf(Courses, idsByModule.courses),
            fetchIf(Challenges, idsByModule.challenges),
            fetchIf(SystemSettingsBadges, idsByModule.badges),
            fetchIf(SystemSettingsSubTitle, idsByModule.sub_titles),
            fetchIf(SystemSettingsLevel, idsByModule.levels),
        ]);

        // Map results for O(1) lookup
        const mapById = (arr: any[]) => Object.fromEntries((arr || []).map((x) => [String(x.id), x]));
        const mapCourses = mapById(courses);
        const mapChallenges = mapById(challenges);
        const mapBadgeEntities = mapById(badgeEntities);
        const mapSubTitles = mapById(subTitles);
        const mapLevels = mapById(levels);

        // Build final badges with condition data + generated messages
        const finalBadges = badges.map((badge) => {
            if (badge.image) {
                badge.image = `${process.env.PROFILE_DOMAIN}/${badge.image}`;
            }

            const conditionData = (badge.conditions || []).map((c: any) => {
                let related: any = null;

                if (
                    c.module === MODULE_METRICS.courses.key &&
                    c.metric === MODULE_METRICS.courses.metrics.specific_courses.key
                ) {
                    related = mapCourses[String(c.value)];
                } else if (
                    c.module === MODULE_METRICS.challenge.key &&
                    c.metric === MODULE_METRICS.challenge.metrics.specific_challenges.key
                ) {
                    related = mapChallenges[String(c.value)];
                } else if (
                    c.module === MODULE_METRICS.badge.key &&
                    c.metric === MODULE_METRICS.badge.metrics.specific_badge.key
                ) {
                    related = mapBadgeEntities[String(c.value)];
                } else if (
                    c.module === MODULE_METRICS.sub_title.key &&
                    c.metric === MODULE_METRICS.sub_title.metrics.specific_subtitle.key
                ) {
                    related = mapSubTitles[String(c.value)];
                } else if (
                    c.module === MODULE_METRICS.level.key &&
                    c.metric === MODULE_METRICS.level.metrics.level_completed.key
                ) {
                    related = mapLevels[String(c.value)];
                }

                const message = generateMessage({
                    module: c.module,
                    metric: c.metric,
                    value: c.value,
                    course: { title: related?.title },
                    challenge: { title: related?.title },
                    badge: { title: related?.title },
                    sub_title: { title: related?.title },
                    level: { name: related?.name },
                });

                return {
                    message,
                    is_completed: !!c.is_completed,
                    progress: c.progress ?? 0,
                };
            });

            return {
                ...badge,
                conditionData,
            };
        });

        // Return final result
        return {
            success: true,
            message: "Badges fetched successfully",
            data: finalBadges,
        };
    } catch (error) {
        console.error("getCurrentUserBadges error", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "get_current_user_badges_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to fetch badges",
            data: [],
        };
    }
};

export const getUserAchievementsFromAdmin = async (user_id: string, type: string, username: string) => {
    try {
        const userData = await Users.findOne({ where: { id: user_id } });
        const user = userData?.toJSON()
        if (!user) {
            return { success: false, message: "User not found", data: [] };
        }
        const userAchievements = await UserGamificationHistory.findAll({
            where: {
                user_id: user.id,
                type
            },
            include: [
                ...(type === SYSTEM_SETTINGS_TYPES.BADGES ? [{
                    model: SystemSettingsBadges,
                    as: 'badge',
                    required: true,
                }] : []),
                ...(type === SYSTEM_SETTINGS_TYPES.SUBTITLES ? [{
                    model: SystemSettingsSubTitle,
                    as: 'subTitle',
                    required: true,
                }] : []),
            ],
            group: [
                'UserGamificationHistory.id',
                'UserGamificationHistory.type_id',
                ...(type === SYSTEM_SETTINGS_TYPES.BADGES ? ['badge.id'] : []),
                ...(type === SYSTEM_SETTINGS_TYPES.SUBTITLES ? ['subTitle.id'] : []),
            ],
        });


        let achievements: any[] = [];
        if (type === SYSTEM_SETTINGS_TYPES.BADGES) {
            achievements = userAchievements.map((history) => {
                const badge = history.badge!.get({ plain: true });
                if (badge.image) {
                    badge.image = `${process.env.PROFILE_DOMAIN}/${badge.image}`;
                }
                return badge;
            });
        } else if (type === SYSTEM_SETTINGS_TYPES.SUBTITLES) {
            achievements = userAchievements.map((history) => {
                const subTitle = history.subTitle!.get({ plain: true });
                return subTitle;
            });
        }

        return {
            success: true,
            message: "Achievements fetched successfully",
            data: achievements
        };
    } catch (error) {
        console.error("getCurrentUserBadges error", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "get_current_user_achievements_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return { success: false, message: "Failed to fetch achievements", data: [] };
    }
}

export const getCurrentUserXps = async (username: string) => {
    console.info("getCurrentUserXps username---------", username);
    try {
        const userData = await Users.findOne({ where: { username: username } });
        const user = userData?.toJSON()
        const xps = await SystemSettingsXp.findAll({
            attributes: {
                include: [
                    [
                        Sequelize.literal(`
                      CASE 
                        WHEN "userXps"."id" IS NOT NULL THEN true
                        ELSE false
                      END
                    `),
                        "is_achieved",
                    ],
                ],
            },
            include: [
                {
                    model: UserGamificationHistory,
                    as: "userXps",
                    attributes: [],
                    required: false,
                    where: {
                        user_id: user?.id,
                        type: SYSTEM_SETTINGS_TYPES.XP,
                    },
                },
                {
                    model: ModuleConditions,
                    as: "conditions",
                    required: false,
                    attributes: {
                        include: [
                            [
                                Sequelize.literal(`
                              CASE 
                                WHEN "conditions->userProgress"."progress" = 100 THEN true
                                ELSE false
                              END
                            `),
                                "is_completed",
                            ],
                            [Sequelize.literal(`"conditions->userProgress"."progress"`), "progress",],
                        ],
                    },
                    include: [
                        {
                            model: GamiFicationProgress,
                            as: "userProgress",
                            attributes: ["progress"],
                            required: false,
                            where: {
                                user_id: user?.id,
                            },
                        },
                    ],
                },
            ],
            order: [
                Sequelize.literal('"is_achieved" DESC'),
                ["createdAt", "DESC"],
            ],
            // limit: pageSize,
            // offset: (page - 1) * pageSize,
            subQuery: false,
        });
        const xpsWithConditions = await Promise.all(
            xps?.map(async (xp) => {
                const conditions = xp.get({ plain: true })?.conditions ?? [];
                const conditionData = await Promise.all(
                    conditions?.map(async (condition: ModuleConditions) => {
                        let course = null;
                        let challenge = null;
                        let badgeEntity = null;
                        let sub_title = null;
                        let level = null;

                        switch (true) {
                            case condition.module === MODULE_METRICS.courses.key &&
                                condition.metric === MODULE_METRICS.courses.metrics.specific_courses.key:
                                course = await Courses.findOne({ where: { id: condition.value }, raw: true });
                                break;

                            case condition.module === MODULE_METRICS.challenge.key &&
                                condition.metric === MODULE_METRICS.challenge.metrics.specific_challenges.key:
                                challenge = await Challenges.findOne({ where: { id: condition.value }, raw: true });
                                break;

                            case condition.module === MODULE_METRICS.badge.key &&
                                condition.metric === MODULE_METRICS.badge.metrics.specific_badge.key:
                                badgeEntity = await SystemSettingsBadges.findOne({ where: { id: condition.value }, raw: true });
                                break;

                            case condition.module === MODULE_METRICS.sub_title.key &&
                                condition.metric === MODULE_METRICS.sub_title.metrics.specific_subtitle.key:
                                sub_title = await SystemSettingsSubTitle.findOne({ where: { id: condition.value }, raw: true });
                                break;

                            case condition.module === MODULE_METRICS.level.key &&
                                condition.metric === MODULE_METRICS.level.metrics.level_completed.key:
                                level = await SystemSettingsLevel.findOne({ where: { id: condition.value }, raw: true });
                                break;
                        }

                        return {
                            ...condition,
                            course,
                            challenge,
                            badge: badgeEntity,
                            sub_title,
                            level,
                        };
                    })
                );
                // if (xp?.image) {
                //     badge.image = process.env.PROFILE_DOMAIN + "/" + badge?.image;
                // }
                return {
                    ...xp.get({ plain: true }) as SystemSettingsXp,
                    conditionData,
                    // is_achieved: badgesIds.includes(badge.id),
                };
            })
        );
        const xpsWithMessages = xpsWithConditions.map((xp) => {
            const conditionData = xp.conditionData.map((c) => {
                const message = generateMessage({
                    module: c.module,
                    metric: c.metric,
                    value: c.value,
                    course: { title: c?.course?.title },
                    challenge: { title: c?.challenge?.title },
                    badge: { title: c?.badge?.title },
                    sub_title: { title: c?.sub_title?.title },
                    level: { name: c?.level?.name },
                });
                return {
                    message,
                    is_completed: c.is_completed || false,
                    progress: c.progress || 0
                }
            });
            return {
                ...xp,
                conditionData,
            };
        });
        return {
            success: true,
            message: "Xps fetched successfully",
            // data: badgesWithMessages.sort((a, b) => Number(b.is_achieved) - Number(a.is_achieved))
            data: xpsWithMessages,
            // page: page,
            // pageSize: pageSize,
            // total: badges?.count
        };
    } catch (error) {
        console.error("getCurrentUserXps error", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "get_current_user_xps_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to fetch xps",
            data: [],
            // page: page,
            // pageSize: pageSize,
            // total: 0
        };
    }
}

export const getAudioFiles = async (username: string) => {
    try {
        const s3Client = new S3Client({ region: process.env.AWS_REGION! });
        const bucketName = process.env.FISLL_ASSETS_BUCKET || '';
        // const bucketName = "devnew-fisll-assets";
        const folderPrefix = "audioFiles/"; // folder path inside bucket
        let allFiles = [];
        let continuationToken;
        do {
            const params: any = {
                Bucket: bucketName,
                Prefix: folderPrefix,
                ContinuationToken: continuationToken,
            };
            const response = await s3Client.send(new ListObjectsV2Command(params));
            const fileNames =
                response.Contents?.map((item) => item.Key).filter(
                    (key) => key !== folderPrefix // ignore the folder itself
                ) || [];

            allFiles.push(...fileNames);

            continuationToken = response.IsTruncated
                ? response.NextContinuationToken
                : undefined;
        } while (continuationToken);

        const audioFiles = allFiles.map((file) => {
            return {
                name: file,
                url: `${process.env.PROFILE_DOMAIN}/${file}`,
            };
        });
        return {
            success: true,
            message: "Audio files fetched successfully",
            data: audioFiles
        };
    } catch (error) {
        console.error("getAudioFiles error", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "get_audio_files_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to fetch audio files",
            data: []
        };
    }
}

export const getCurrentUserSubTitles = async (username: string) => {
    console.info("getCurrentUserSubTitles username---------", username);
    try {
        const userData = await Users.findOne({ where: { username: username } });
        const user = userData?.toJSON()
        const subTitles = await SystemSettingsSubTitle.findAndCountAll({
            attributes: {
                include: [
                    [
                        Sequelize.literal(`
                      CASE 
                        WHEN "userSubtitles"."id" IS NOT NULL THEN true
                        ELSE false
                      END
                    `),
                        "is_achieved",
                    ],
                ],
            },
            include: [
                {
                    model: UserGamificationHistory,
                    as: "userSubtitles",
                    attributes: [],
                    required: false,
                    where: {
                        user_id: user?.id,
                        type: SYSTEM_SETTINGS_TYPES.SUBTITLES,
                    },
                },
                {
                    model: ModuleConditions,
                    as: "conditions",
                    required: false,
                    attributes: {
                        include: [
                            [
                                Sequelize.literal(`
                              CASE 
                                WHEN "conditions->userProgress"."progress" = 100 THEN true
                                ELSE false
                              END
                            `),
                                "is_completed",
                            ],
                            [Sequelize.literal(`"conditions->userProgress"."progress"`), "progress",],
                        ],
                    },
                    include: [
                        {
                            model: GamiFicationProgress,
                            as: "userProgress",
                            attributes: ["progress"],
                            required: false,
                            where: {
                                user_id: user?.id,
                            },
                        },
                    ],
                },
            ],
            order: [
                Sequelize.literal('"is_achieved" DESC'),
                ["createdAt", "DESC"],
            ],
            // limit: pageSize,
            // offset: (page - 1) * pageSize,
            subQuery: false,
        });
        const subtitlesWithConditions = await Promise.all(
            subTitles.rows.map(async (subTitle) => {
                const conditions = subTitle.get({ plain: true })?.conditions ?? [];
                const conditionData = await Promise.all(
                    conditions?.map(async (condition: ModuleConditions) => {
                        let course = null;
                        let challenge = null;
                        let badgeEntity = null;
                        let sub_title = null;
                        let level = null;

                        switch (true) {
                            case condition.module === MODULE_METRICS.courses.key &&
                                condition.metric === MODULE_METRICS.courses.metrics.specific_courses.key:
                                course = await Courses.findOne({ where: { id: condition.value }, raw: true });
                                break;

                            case condition.module === MODULE_METRICS.challenge.key &&
                                condition.metric === MODULE_METRICS.challenge.metrics.specific_challenges.key:
                                challenge = await Challenges.findOne({ where: { id: condition.value }, raw: true });
                                break;

                            case condition.module === MODULE_METRICS.badge.key &&
                                condition.metric === MODULE_METRICS.badge.metrics.specific_badge.key:
                                badgeEntity = await SystemSettingsBadges.findOne({ where: { id: condition.value }, raw: true });
                                break;

                            case condition.module === MODULE_METRICS.sub_title.key &&
                                condition.metric === MODULE_METRICS.sub_title.metrics.specific_subtitle.key:
                                sub_title = await SystemSettingsSubTitle.findOne({ where: { id: condition.value }, raw: true });
                                break;

                            case condition.module === MODULE_METRICS.level.key &&
                                condition.metric === MODULE_METRICS.level.metrics.level_completed.key:
                                level = await SystemSettingsLevel.findOne({ where: { id: condition.value }, raw: true });
                                break;
                        }

                        return {
                            ...condition,
                            course,
                            challenge,
                            badge: badgeEntity,
                            sub_title,
                            level,
                        };
                    })
                );
                return {
                    ...subTitle.get({ plain: true }) as SystemSettingsSubTitle,
                    conditionData,
                    // is_achieved: badgesIds.includes(badge.id),
                };
            })
        );
        const subtitlesWithMessages = subtitlesWithConditions.map((subTitle) => {
            const conditionData = subTitle.conditionData.map((c) => {
                const message = generateMessage({
                    module: c.module,
                    metric: c.metric,
                    value: c.value,
                    course: { title: c?.course?.title },
                    challenge: { title: c?.challenge?.title },
                    badge: { title: c?.badge?.title },
                    sub_title: { title: c?.sub_title?.title },
                    level: { name: c?.level?.name },
                });
                return {
                    message,
                    is_completed: c.is_completed || false,
                    progress: c.progress || 0
                }
            });
            return {
                ...subTitle,
                conditionData,
            };
        });
        return {
            success: true,
            message: "Subtitles fetched successfully",
            // data: badgesWithMessages.sort((a, b) => Number(b.is_achieved) - Number(a.is_achieved))
            data: subtitlesWithMessages,
            // page: page,
            // pageSize: pageSize,
            // total: subTitles.count,
        };
    } catch (error) {
        console.error("getCurrentUserSubTitles error", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "get_current_user_sub_titles_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to fetch sub titles",
            data: [],
            // page: page,
            // pageSize: pageSize,
            // total: 0,
        };
    }



}
export const getAllUserList = async (username: string) => {
    try {
        const users = await Users.findAll({
            where: {
                status: 'active',
                group: null,
                tenant_id: null
            },
        });
        const usersWithSignedUrls = await Promise.all(users.map(async (user) => {
            const userObj = user.toJSON();
            if (!!userObj.profile_url) {
                userObj.profile_url = getOptimizedImage(userObj.profile_url);
            }
            return {
                ...userObj
            }
        }));
        return usersWithSignedUrls || []
    } catch (error) {
        console.error("getAllUserList error", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "get_all_user_list_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return []
    }
}
export const addUserSandBox = async (userReq: AddUserSandBoxRequest, username: string) => {
    try {
        console.info("AddUserSandBoxRequest", userReq);
        if (userReq.user_id.length > 0) {
            await Promise.all(userReq.user_id.map(async (user_id) => {
                const users = await SandBoxUsers.findOne({
                    where: {
                        user_id: user_id,
                    },
                });
                if (!users) {
                    await SandBoxUsers.create({
                        user_id: user_id,
                    });
                }
            }));
        }
        return {
            success: true,
            message: "User added to sandbox successfully",
        };
    } catch (error) {
        console.error("addUserSandBox error", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "add_user_to_sandbox_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to add user to sandbox",
        };
    }
}
export const deleteUserToSandBox = async (username: string, user_id?: string) => {
    try {
        if (user_id) {
            await SandBoxUsers.destroy({
                where: {
                    user_id: user_id,
                },
                force: true
            });
        }
        return {
            success: true,
            message: "User removed from sandbox successfully",
        };
    } catch (error) {
        console.error("deleteUserToSandBox error", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "delete_user_from_sandbox_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to remove user from sandbox",
        };
    }
}
export const getUserToSandBox = async (page: number = 1, pageSize: number = 10, username: string) => {
    try {
        const users = await SandBoxUsers.findAndCountAll({
            limit: pageSize,
            offset: (page - 1) * pageSize,
        });
        return {
            data: users.rows,
            page: page,
            pageSize: pageSize,
            total: users.count,
        };
    } catch (error) {
        console.error("getUserToSandBox error", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "get_user_to_sandbox_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to fetch user",
        };
    }
}
export const updateSandBoxStatus = async (view: string, username: string) => {
    try {
        const result: any = await ddbDocClient.send(
            new GetCommand({
                TableName: process.env.GAMIFICATION_SETTING_TABLE_NAME!,
                Key: {
                    pk: 'sandbox',
                    sk: 'sandbox',
                },
            })
        );
        if (!result.Item) {
            await ddbDocClient.send(
                new PutCommand({
                    TableName: process.env.GAMIFICATION_SETTING_TABLE_NAME!,
                    Item: {
                        pk: 'sandbox',
                        sk: 'sandbox',
                        view: view,
                    },
                })
            );
        } else {
            await ddbDocClient.send(
                new UpdateCommand({
                    TableName: process.env.GAMIFICATION_SETTING_TABLE_NAME!,
                    Key: {
                        pk: 'sandbox',
                        sk: 'sandbox',
                    },
                    ExpressionAttributeNames: {
                        '#view': 'view', // alias for reserved keyword
                    },
                    ExpressionAttributeValues: {
                        ':view': view,
                    },
                    UpdateExpression: 'set #view = :view',
                })
            );
        }
        return {
            success: true,
            message: "Sandbox status updated successfully",
        };
    } catch (error) {
        console.error("updateSandBoxStatus error", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "update_sandbox_status_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to update sandbox status",
        };
    }
}
export const getSandBoxStatus = async (username: string) => {
    try {
        console.info("getSandBoxStatus", process.env.GAMIFICATION_SETTING_TABLE_NAME);
        const result: any = await ddbDocClient.send(
            new GetCommand({
                TableName: process.env.GAMIFICATION_SETTING_TABLE_NAME!,
                Key: {
                    pk: 'sandbox',
                    sk: 'sandbox',
                },
            })
        );
        return {
            success: true,
            message: "Sandbox status updated successfully",
            data: result.Item || null
        };
    } catch (error) {
        console.error("getSandBoxStatus error", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "get_sandbox_status_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to get sandbox status",
            data: null
        };
    }
}

export const getBrifeUserDtail = async (user_id?: string) => {
    try {
        const userData = await Users.findOne({ where: { id: user_id } });
        const user = userData?.toJSON()
        if (!user) {
            return {
                success: false,
                message: "User not found",
                data: null
            };
        }
        const userObj = user;
        if (!!userObj.profile_url) {
            userObj.profile_url = getOptimizedImage(userObj.profile_url);
        }
        return {
            success: true,
            message: "User fetched successfully",
            data: userObj || null
        };
    } catch (error) {
        console.error("getBrifeUserDtail error", error);
        return {
            success: false,
            message: "Failed to fetch user",
            data: null
        };
    }
}
export const getUserChatToken = async (username?: string) => {
    try {
        const cleaned = username?.replace(/-/g, "");
        const token = await generateUserToken(cleaned!)
        return { token: token };
    } catch (error) {
        console.error("getUserChatToken error", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "get_user_chat_token_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return { token: "" };
    }
}

const generateUserToken = async (userId: string) => {
    try {
        const secret = await getAppSecrets();
        const APP_ID = secret.AGORA_APP_ID || "";
        const APP_CERT = secret.AGORA_APP_CERT || "";
        // const APP_ID = process.env.AGORA_APP_ID || "";
        // const APP_CERT = process.env.AGORA_APP_CERT || "";
        const token = ChatTokenBuilder.buildUserToken(
            APP_ID,
            APP_CERT,
            userId,
            24 * 60 * 60 * 1000,
        );
        return token;
    } catch (error) {
        console.error("generateUserToken error", error);
        return "";
    }
}
export const getAgoraChatUsers = async (userids: string[], username: string) => {
    console.info("getAgoraChatUsers username---------", username);
    try {
        const userData = await Users.findOne({ where: { username: username } });
        const user = userData?.toJSON()
        if (!user) {
            return { success: false, message: "User not found" };
        }
        const getUsersDataPro = await Users.findAll({
            where: {
                agora_user_id: {
                    [Op.in]: userids,
                },
            },
        });
        const blockedUsersPro = await BlockFriends.findAll({
            where: { user_id: user.id },
            attributes: ["blocked_user_id"],
            raw: true,
            nest: true,
        });
        const [getUsers, blockedUsers] = await Promise.all([getUsersDataPro, blockedUsersPro]);
        const getUsersData = getUsers.map((user: any) => user.toJSON());
        const agoraUsers = await Promise.all(getUsersData.map(async (userObj) => {
            if (!!userObj.profile_url) {
                userObj.profile_url = getOptimizedImage(userObj.profile_url);
            }
            const isBlocked = blockedUsers.find(blockedUser => blockedUser.blocked_user_id === user.id);
            return {
                ...userObj,
                is_blocked: !!isBlocked
            }
        }));
        return {
            data: agoraUsers,
            success: true,
            message: "Success"
        }
    } catch (error) {
        console.error("generateUserToken error", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "get_agora_chat_users_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to generate game token",
            data: []
        }
    }
}

export const getAgoraGroupAndChat = async ({ list }: { list: { id: string, type: "GROUP" | "CHAT" }[] }, username: string) => {
    console.info("getAgoraGroupAndChat username---------", username);
    try {
        // Check If User is Authenticated or not
        const userData = await Users.findOne({ where: { username: username } });
        console.info("getAgoraGroupAndChat userData---------", userData);
        const user = userData?.toJSON()
        if (!user) {
            return { success: false, message: "User not found" };
        }

        // Filter the array by GROUPs & CHATs
        const chatIds = list.filter(item => item.type === 'CHAT').map(item => item.id);
        const groupIds = list.filter(item => item.type === 'GROUP').map(item => item.id);

        // Get the User Details
        const usersPromise = Users.findAll({
            where: { agora_user_id: { [Op.in]: chatIds } },
            attributes: ['id', 'first_name', 'last_name', 'display_name', 'profile_url', 'agora_user_id', 'username', 'about']
        });

        // Get the Group Details
        const groupsPromise = Groups.findAll({
            where: { agora_channel_id: { [Op.in]: groupIds } },
            raw: true,
            nest: true,
            include: [{
                model: GroupMembers,
                as: 'members',
                where: { user_id: user.id },
                attributes: ['is_favourite', 'is_muted', 'clearedAt', 'role'],
                required: false
            }]
        });

        // Get the blocked user
        const blockedUsersPromise = BlockFriends.findAll({
            where: { user_id: user.id },
            attributes: ['blocked_user_id'],
            raw: true
        });

        // Get the favourite & muted users
        const favouriteAndMutedPromise = ChatUsers.findAll({
            where: { actor_id: user.id },
            attributes: ['target_user_id', 'is_favourite', 'is_muted', 'clearedAt'],
            raw: true
        });

        // Check that current user is admin or not for the group


        // Get the user is friend or not
        const checkExistingFriendPromise = FriendRequest.findAll({
            where: {
                [Op.or]: [
                    { sender_id: user.id },
                    { receiver_id: user.id }
                ],
                status: 'accepted'
            },
            raw: true
        });

        const [usersData, groups, blockedUsers, favouriteAndMutedUsers, checkExistingFriend] = await Promise.all([usersPromise, groupsPromise, blockedUsersPromise, favouriteAndMutedPromise, checkExistingFriendPromise]);
        const users = usersData.map((user: any) => user.toJSON());
        console.info(users, "USER DATA")
        console.info(groups, "GROUPS DATA")
        console.info(blockedUsers, "BLOCKED USER DATA")
        console.info(favouriteAndMutedUsers, "FAVOURITE DATA")
        console.info(checkExistingFriend, "FRIEND DATA")
        const blockedUserIds = new Set(blockedUsers.map(bu => bu.blocked_user_id));

        const favouriteAndMutedMap = new Map(favouriteAndMutedUsers.map(fm => [fm.target_user_id, { is_favourite: fm.is_favourite, is_muted: fm.is_muted, clearedAt: fm.clearedAt }]));

        const friendMap = checkExistingFriend.map(fr => `${fr.sender_id}_${fr.receiver_id}`);


        const usersMap = new Map(users.map((u: any) => {
            if (u.profile_url) {
                u.profile_url = getOptimizedImage(u.profile_url);
            }
            return [u.agora_user_id, u];
        }));

        const groupsMap = new Map(groups.map((g: any) => {
            if (g.avatar) {
                g.avatar = `${process.env.PROFILE_DOMAIN}/${g.avatar}`;
            }
            return [g.agora_channel_id, g];
        }));

        const result = list.map(item => {
            if (item.type === 'CHAT') {
                const userDetail = usersMap?.get(item.id);
                console.info(userDetail, "USER_DETAILS");
                return userDetail ? {
                    ...userDetail,
                    name: userDetail.display_name || `${userDetail.first_name} ${userDetail.last_name}`,
                    is_blocked: blockedUserIds.has(userDetail.id),
                    agora_id: userDetail.agora_user_id,
                    profile: userDetail.profile_url,
                    is_favourite: favouriteAndMutedMap.get(userDetail.id)?.is_favourite || false,
                    is_muted: favouriteAndMutedMap.get(userDetail.id)?.is_muted || false,
                    clearedAt: favouriteAndMutedMap.get(userDetail.id)?.clearedAt || null,
                    is_friend: friendMap.includes(`${user.id}_${userDetail.id}`) || friendMap.includes(`${userDetail.id}_${user.id}`),
                    type: 'CHAT'
                } : null;
            } else if (item.type === 'GROUP') {
                const groupDetail = groupsMap.get(item.id);
                return groupDetail ? {
                    ...groupDetail,
                    agora_id: groupDetail.agora_channel_id,
                    profile: groupDetail.avatar,
                    group_type: groupDetail.type,
                    total_members: Number(groupDetail.total_members),
                    is_favourite: groupDetail?.members?.is_favourite || false,
                    is_muted: groupDetail?.members?.is_muted || false,
                    clearedAt: groupDetail?.members?.clearedAt || null,
                    is_admin: groupDetail?.members?.role === GROUP_MEMBER_ROLE.ADMIN || groupDetail?.members?.role === GROUP_MEMBER_ROLE.OWNER || false,
                    invite_link: `${groupDetail.invite_link}?type=group&group_id=${groupDetail.id}`,
                    type: 'GROUP'
                } : null;
            }
            return null;
        }).filter(item => item !== null);

        return {
            success: true,
            message: "Agora groups and chats fetched successfully",
            data: result
        };
    } catch (error) {
        console.error("getAgoraGroupAndChat error", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "get_agora_group_and_chat_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Failed to get agora groups and chats",
            data: []
        }
    }
}

export const sendNotifications = async ({ userIds, title, body, extra }: { userIds: string[], title: string, body: string, extra: string }, username: string) => {
    try {
        const usersData = await Users.findAll({
            where: {
                id: { [Op.in]: userIds },
                username: { [Op.ne]: username },
                notification: true,
            },
            attributes: ['id', 'fcm_token']
        });
        const users = usersData.map((user: any) => user.toJSON());
        const result = await sendMutipleNotification({
            firebaseToken: users.map(user => user.fcm_token),
            title,
            body,
            extra: {
                ...JSON.parse(extra || "{}"),
            },
        });
        return {
            success: true,
            message: "Notifications sent successfully",
        };
    } catch (error) {
        console.error("sendMutipleNotification error", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "send_notifications_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "Error sending notifications",
        };
    }
}

export const addOldUserToAgora = async (username: string) => {
    try {
        const secret = await getAppSecrets();
        const APP_ID = secret.AGORA_APP_ID || "";
        const APP_CERT = secret.AGORA_APP_CERT || "";
        const AGORA_ORG = secret.AGORA_ORG || "";
        const AGORA_APP = secret.AGORA_APP || "";
        // const APP_ID = process.env.AGORA_APP_ID || "";
        // const APP_CERT = process.env.AGORA_APP_CERT || "";
        // const AGORA_ORG = process.env.AGORA_ORG || "";
        // const AGORA_APP = process.env.AGORA_APP || "";
        const token = ChatTokenBuilder.buildAppToken(
            APP_ID,
            APP_CERT,
            3600,
        );
        const getUsersData = await Users.findAll({
            where: {
                status: STATUS.active.value,
            },
            attributes: ['id', 'username', 'agora_user_id'],
        });
        const password = "123456";
        try {
            await Promise.all(
                getUsersData.map(async (user) => {
                    const userObj = user.toJSON();

                    if (!userObj.username) return; // skip if invalid

                    const cleanedUsername = userObj.username.replace(/-/g, "");

                    // Update user record
                    await Users.update(
                        { agora_user_id: cleanedUsername },
                        { where: { id: userObj.id } }
                    );

                    // Create user in Agora
                    try {
                        const response = await axios.post(
                            `https://a41.chat.agora.io/${AGORA_ORG}/${AGORA_APP}/users`,
                            { username: cleanedUsername, password },
                            { headers: { Authorization: `Bearer ${token}` } }
                        );

                        console.info("User added in Agora:", response.data);
                    } catch (error) {
                        console.error("Agora user creation failed:", {
                            username: cleanedUsername,
                            error: error
                        });
                    }
                })
            );
            console.info("All users processed successfully.");
        } catch (error) {
            console.error("Unexpected error in user processing:", error);
        }
        console.info("usersData addOldUserToAgora", JSON.stringify(getUsersData));
        return true
    } catch (error) {
        console.error("generateUserToken error", error);
        const customLogData = {
            service_type: "TenantUser",
            type: "add_old_user_to_agora_failed",
            error: JSON.stringify(error),
            data: [],
        }
        await addCustomLog(customLogData);
        return false
    }
}

export const addAllUserToGroup = async () => {
    try {
        const params = {
            UserPoolId: process.env.USER_POOL,
        };
        let userList = await getUserListFromCognito(params);
        for (const user of userList) {
            try {
                await cognito.send(
                    new AdminAddUserToGroupCommand({
                        UserPoolId: process.env.USER_POOL!,
                        Username: user.Username!,
                        GroupName: 'user'
                    })
                );
                console.info(`Added User ===> ${user.Username} to user group`);
            } catch (err: any) {
                if (err.name === "ResourceConflictException") {
                    // User already in group — safe to ignore
                    console.warn(`User ${user.Username} already in group`);
                } else {
                    console.error(`Failed for ${user.Username}`, err);
                }
            }
        }
        return true

    } catch (error) {
        console.error("addAllUserToGroup error", error);
        return false
    }
}


export const converUserIntoPII = async () => {
    try {
        const users = await Users.findAll({
            attributes: [
                "id",
                "email",
                "username",
                "display_name",
            ],
            raw: true,
            nest: true,
        });
        console.log("users", JSON.stringify(users));

        await Promise.all(
            users.map((user) => {
                const { id } = user;

                return Users.update(
                    {
                        email: encryptPII(user.email),
                        username: encryptPII(user.username),
                        // display_name: encryptPII(user.display_name),
                    },
                    { where: { id } }
                );
            })
        );
        const data = await Users.findAll({
            attributes: [
                "id",
                "email",
                "username",
                "display_name",
            ],
        });
        return data.map((d) => d.toJSON())
    } catch (error) {
        console.log("converUserIntoPII error", error);
        return error
    }
}
