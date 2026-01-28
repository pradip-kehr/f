// import { BlockFriends, ChatUsers, CourseSubscribers, Reels, Users } from "../../models";
import { BlockFriends } from "../../db/models/BlockFriends";
import { ChatUsers } from "../../db/models/ChatUsers";
import { CourseSubscribers } from "../../db/models/CourseSubscribers";
import { Reels } from "../../db/models/Reels";
import { Users } from "../../db/models/Users";
import { FriendRequest } from "../../db/models/FriendRequest";
// import { FriendRequest } from "../../models/FriendRequest";
import { Op, where, fn, col } from "sequelize";
import { blockFriendRequest, FRIEND_REQUEST_STATUS, FriendRequestLogData, getBlockUserRequest, getFriendRequest, SendFrendRequest } from "../models/friendRequest";
import { sendNotification } from "../pushNotification";
import { appendToS3JsonFile, createBranchIODeepLink, GenaralAppendToS3JsonFile, getOptimizedImage, storeUserLogActivity } from "../helper";
import { Client } from '@opensearch-project/opensearch';
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand, PutCommandInput } from "@aws-sdk/lib-dynamodb";
import { addCustomLog } from "../helper/addCustomeLog";
import { ERROR_LOG, STATUS } from "../comman/constance";

// Initialize DynamoDB Client
const client = new DynamoDBClient({});
const ddbDocClient = DynamoDBDocumentClient.from(client);

async function logFriendRequestToS3(
    username: string | undefined,
    type: string,
    data: any
): Promise<void> {
    if (!username) return;

    try {
        const bucket = process.env.FISLL_ASSETS_BUCKET || '';
        const key = `user-logs/${username}.json`;
        const logData: FriendRequestLogData = {
            type,
            data: data.toJSON ? data.toJSON() : data,
            created_at: new Date().toISOString()
        };

        await Promise.all([
            appendToS3JsonFile(bucket, key, type, logData),
            GenaralAppendToS3JsonFile(bucket, username, logData)
        ]);
    } catch (err) {
        console.error(`Failed to log ${type} to S3:`, err);
    }
}

export async function sendFriendRequest(request: SendFrendRequest, username: string) {
    try {
        // Input validation
        if (!request?.sender_id || !request?.receiver_id) {
            return { success: false, message: "Invalid request parameters" };
        }

        if (request.sender_id === request.receiver_id) {
            return { success: false, message: "You cannot send a friend request to yourself." };
        }

        // Parallel database queries
        const [senderUser, receiverUser, existingRequest] = await Promise.all([
            Users.findByPk(request.sender_id),
            Users.findByPk(request.receiver_id),
            FriendRequest.findOne({
                where: {
                    [Op.or]: [
                        { sender_id: request.sender_id, receiver_id: request.receiver_id },
                        { sender_id: request.receiver_id, receiver_id: request.sender_id },
                    ]
                }
            })
        ]);

        if (!receiverUser) {
            return { success: false, message: "User not available" };
        }
        //
        if (!senderUser) {
            return { success: false, message: "Sender not found" };
        }

        // Handle existing request
        if (existingRequest) {
            switch (existingRequest.status) {
                case 'pending':
                    await existingRequest.destroy({ force: true });
                    return { success: false, message: "Friend request cancelled successfully." };

                case 'accepted':
                    if (request.is_cancelled) {
                        await existingRequest.destroy({ force: true });
                        return { success: true, message: "Friend request cancelled successfully." };
                    }
                    return { success: false, message: "You are already friends." };

                case 'rejected':
                    await existingRequest.destroy({ force: true });
                    return { success: true, message: "Friend request rejected successfully." };
            }
        }
        if (request.is_cancelled) {
            return { success: true, message: "Friend request cancelled successfully." };
        }

        // Create new friend request
        const newRequest = FriendRequest.create({
            sender_id: request.sender_id,
            receiver_id: request.receiver_id,
        });

        // Send notification if enabled
        const notification = (receiverUser.fcm_token && receiverUser.notification) ? sendNotification({
            firebaseToken: receiverUser.fcm_token,
            title: "FISLL",
            body: `You have received a new friend request from ${senderUser.display_name}`,
            extra: {
                type: 'friend_request',
                senderId: request.sender_id,
                receiverId: request.receiver_id,
            },
        }) : Promise.resolve(null);
        const [createFriendRequest, notificationRes] = await Promise.allSettled([
            newRequest,
            notification
        ]);
        console.info("createFriendRequest", createFriendRequest, notificationRes);
        const params: PutCommandInput = {
            TableName: process.env.NOTIFICATIONS_TABLE,
            Item: {
                pk: `USER#${receiverUser.id}`,
                sk: Date.now(),
                title: "Friend Request",
                message: `You have received a new friend request from ${senderUser.display_name}`,
                sender_id: request.sender_id,
                receiver_id: request.receiver_id,
                type: "friend_request",
                status: 'unread',
                readed_at: null,
                created_at: new Date().toISOString(),
            },
        };
        const storeNotification = await ddbDocClient.send(new PutCommand(params));

        return {
            success: true,
            message: "Friend request sent successfully.",
            data: newRequest
        };

    } catch (error) {
        console.error("Failed to process friend request Error:", error);
        const customLogData = {
            service_type: "sendFriendRequest",
            type: "failed_to_send_friend_request",
            error: JSON.stringify(error),
            data: {
                type: "send_friend_request",
                sender_id: request.sender_id,
                receiver_id: request.receiver_id,
                status: 'pending',
                created_at: new Date().toISOString(),
            },
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "An error occurred while processing your request."
        };
    }
}

export async function getFriendList({ id, page = 1, pageSize = 10, search = "" }: getFriendRequest, username: string) {
    const whereClause = {
        [Op.and]: [
            {
                [Op.or]: [
                    { sender_id: id },
                    { receiver_id: id }
                ],
                status: 'accepted',
                deletedAt: null,
            },
            search ? {
                [Op.or]: [
                    where(fn('LOWER', fn('concat', col('sender.first_name'), ' ', col('sender.last_name'))), {
                        [Op.like]: `%${search.toLowerCase()}%`
                    }),
                    where(fn('LOWER', fn('concat', col('receiver.first_name'), ' ', col('receiver.last_name'))), {
                        [Op.like]: `%${search.toLowerCase()}%`
                    })
                ]
            } : {}
        ]
    };

    try {
        const getFriendRequestList = await FriendRequest.findAndCountAll({
            include: [
                {
                    model: Users,
                    as: 'sender',
                    required: true,
                    // attributes: ['id', 'first_name', 'last_name', 'username']
                },
                {
                    model: Users,
                    as: 'receiver',
                    required: true,
                    // attributes: ['id', 'first_name', 'last_name', 'username']
                },
            ],
            where: whereClause,
            limit: pageSize,
            offset: (page - 1) * pageSize,
            order: [['createdAt', 'DESC']]
        });

        const formattedData = await Promise.all(getFriendRequestList.rows.map(async (request) => {
            const reqJson = request.toJSON();
            const friendUser = reqJson.sender_id === id ? reqJson.receiver : reqJson.sender;
            if (friendUser && friendUser.profile_url) {
                friendUser.profile_url = getOptimizedImage(friendUser?.profile_url)
            }
            return {
                ...friendUser,
                user_id: friendUser.id,
                friend_request_id: reqJson.id,
                sender_id: reqJson.sender_id,
                receiver_id: reqJson.receiver_id,
                status: reqJson.status,
            };
        }));

        return {
            message: "Friend List fetched successfully.",
            success: true,
            data: formattedData,
            page,
            pageSize,
            total: getFriendRequestList.count,
        };

    } catch (error) {
        console.error("Failed to fetch friend list:", error);
        const customLogData = {
            service_type: "getFriendList",
            type: "failed_to_fetch_friend_list",
            error: ERROR_LOG.error,
            data: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return { success: false, message: "Failed to fetch friend list" };
    }
}

export async function getPendingFriendRequest({ id, page = 1, pageSize = 10, search = "" }: getFriendRequest, username: string) {
    const whereClause: any = {
        receiver_id: id,
        status: 'pending', // Assuming you want to fetch only pending requests
    };

    if (search) {
        whereClause[Op.or] = [
            where(
                fn('LOWER', fn('concat', col('sender.first_name'), ' ', col('sender.last_name'))),
                { [Op.like]: `%${search.toLowerCase()}%` }
            ),
        ];
    }

    try {
        const getFriendRequestList = await FriendRequest.findAndCountAll({
            include: [
                {
                    model: Users,
                    as: 'sender',
                    required: true,
                    // attributes: ['id', 'first_name', 'last_name', 'username'], // Include only necessary user fields
                },
            ],
            where: whereClause,
            limit: pageSize,
            offset: (page - 1) * pageSize,
            order: [['createdAt', 'DESC']], // Order by createdAt in descending order
        });
        const formattedData = await Promise.all(
            getFriendRequestList.rows.map(async (request) => {
                const reqJson = request.toJSON();
                const senderUser = reqJson.sender;
                if (senderUser && senderUser.profile_url) {
                    senderUser.profile_url = getOptimizedImage(senderUser?.profile_url)
                }

                return {
                    ...senderUser,
                    user_id: senderUser.id,
                    friend_request_id: reqJson.id,
                    sender_id: reqJson.sender_id,
                    receiver_id: reqJson.receiver_id,
                    status: reqJson.status,
                };
            })
        );

        return {
            message: 'Pending friend list fetched successfully.',
            success: true,
            data: formattedData,
            page,
            pageSize,
            total: getFriendRequestList.count,
        };
    } catch (error) {
        console.error('Failed to fetch pending friend list:', error);
        const customLogData = {
            service_type: "getPendingFriendRequest",
            type: "failed_to_fetch_pending_friend_list",
            error: ERROR_LOG.error,
            data: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return { success: false, message: 'Failed to fetch pending friend list.' };
    }
}

export async function getSendFriendRequest({ id, page = 1, pageSize = 10, search = "" }: getFriendRequest, username: string) {
    const whereClause: any = {};
    if (search) {
        whereClause[Op.or] = [
            where(
                fn('LOWER', fn('concat', col('receiver.first_name'), ' ', col('receiver.last_name'))),
                { [Op.like]: `%${search.toLowerCase()}%` }
            ),
        ];
    }
    try {
        const getFriendRequestList = await FriendRequest.findAndCountAll({
            include: [
                {
                    model: Users,
                    as: 'receiver',
                    where: whereClause,
                    required: true
                },
            ],
            where: {
                sender_id: id,
                status: 'pending',
            },
            limit: pageSize,
            offset: (page - 1) * pageSize,
            order: [['createdAt', 'DESC']] // Order by createdAt in descending order            
        });

        console.info("Get Friend Request Data", getFriendRequestList.rows.map((user) => user.toJSON()));

        // Process the friend list to return the OTHER user as friend
        const formattedData = await Promise.all(getFriendRequestList.rows.map(async (request) => {
            const reqJson = request.toJSON();
            const receiverUser = reqJson.receiver;
            if (receiverUser && receiverUser.profile_url) {
                receiverUser.profile_url = getOptimizedImage(receiverUser?.profile_url)
            }
            return {
                ...receiverUser,
                user_id: receiverUser.id,
                friend_request_id: reqJson.id,
                sender_id: reqJson.sender_id,
                receiver_id: reqJson.receiver_id,
                status: reqJson.status,
            };
        }));
        console.info("receiverUser formattedData ", formattedData);
        return {
            message: "Send friend request list fetched successfully.",
            success: true,
            data: formattedData,
            page: page,
            pageSize: pageSize,
            total: getFriendRequestList.count,
        };
    } catch (error) {
        console.error("Faild to fetch send friend request list.", error);
        const customLogData = {
            service_type: "getSendFriendRequest",
            type: "failed_to_fetch_send_friend_request_list",
            error: ERROR_LOG.error,
            data: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return { success: false, message: "Faild to fetch send friend request list." };
    }
}

export async function updateFriendRequest(user_id: string, status: string, username: string) {
    // This function is a placeholder for future implementation
    try {
        const user = await Users.findOne({ where: { username } });
        const userData = user?.toJSON()
        const senderData = await Users.findOne({ where: { id: user_id } });
        const senderUser = senderData?.toJSON()

        if (!userData) {
            return { success: false, message: "User data not found" };
        }

        const checkExists = await FriendRequest.findOne({
            where: {
                [Op.or]: [
                    { sender_id: user_id, receiver_id: userData.id },
                    { receiver_id: user_id, sender_id: userData.id }
                ]
            }
        });

        if (!checkExists) {
            return { success: false, message: "Friend request not found" };
        }

        if (checkExists.status === status) {
            return { success: false, message: "Friend request already updated" };
        }

        if (!FRIEND_REQUEST_STATUS.includes(status)) {
            return { success: false, message: "Invalid status" };
        }

        const updateData = {
            status
        };

        if (status === 'accepted') {
            const updateFriendRequest = await FriendRequest.update(updateData, {
                where: { id: checkExists.id },
                returning: true
            });

            // try {
            //     if (userData.username) {
            //         const bucket = process.env.FISLL_ASSETS_BUCKET || '';
            //         const key = `user-logs/${userData.username}.json`;
            //         const logData = {
            //             type: "accepted_friend_request",
            //             data: updateFriendRequest[1][0].toJSON(),
            //             created_at: new Date().toISOString()
            //         };
            //         await appendToS3JsonFile(bucket, key, 'accepted_friend_request', logData);
            //         await GenaralAppendToS3JsonFile(bucket, userData.username, logData);
            //     }
            // } catch (err) {
            //     console.error('Failed to log friend request to S3:', err);
            // }

            if (senderUser?.fcm_token && senderUser?.notification) {
                await sendNotification({
                    firebaseToken: senderUser.fcm_token,
                    title: "FISLL",
                    body: `Your friend request ${status} from ${userData.display_name}`,
                    extra: {
                        type: 'friend_request',
                        senderId: senderUser.id,
                        receiverId: userData.id,
                    },
                });
            }
            const params: PutCommandInput = {
                TableName: process.env.NOTIFICATIONS_TABLE,
                Item: {
                    pk: `USER#${senderUser?.id}`,
                    sk: Date.now(),
                    title: "Friend Request",
                    message: `Your friend request ${status} from ${userData.display_name}`,
                    sender_id: senderUser?.id,
                    receiver_id: userData.id,
                    type: "friend_request",
                    status: 'unread',
                    readed_at: null,
                    created_at: new Date().toISOString(),
                },
            };
            const storeNotification = await ddbDocClient.send(new PutCommand(params));
            console.info("storeNotification 1", storeNotification);
            return {
                message: "Friend request accepted successfully.",
                success: true
            };
        } else if (status === 'rejected') {
            const updateFriendRequest = await FriendRequest.destroy({
                where: { id: checkExists.id },
                force: true
            });
            // try {
            //     if (userData.username) {
            //         const bucket = process.env.FISLL_ASSETS_BUCKET || '';
            //         const key = `user-logs/${userData.username}.json`;
            //         const logData = {
            //             type: "rejected_friend_request",
            //             data: checkExists.toJSON(),
            //             created_at: new Date().toISOString()
            //         };
            //         await appendToS3JsonFile(bucket, key, 'rejected_friend_request', logData);
            //         await GenaralAppendToS3JsonFile(bucket, userData.username, logData);
            //     }
            // } catch (err) {
            //     console.error('Failed to log friend request to S3:', err);
            // }

            return {
                message: "Friend request not accepted",
                success: true
            };
        }
        return { success: true, message: "Friend request not accepted" };
    } catch (error) {
        console.error("Failed to update friend request", error);
        const customLogData = {
            service_type: "updateFriendRequest",
            type: "failed_to_update_friend_request",
            error: ERROR_LOG.error,
            data: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            message: "Failed to update friend request.",
            success: false
        };
    }
}

export async function searchFriendsList(page: number = 1, pageSize: number = 10, search?: string, username?: string) {
    try {
        console.info("searchResponse END", new Date().getTime());
        const whereClause = { status: { [Op.ne]: 'deleted' } };
        const getAlluser = await Users.findAndCountAll({ // NEED_TO_CHECK
            where: {
                username: { [Op.notIn]: [username] },
                tenant_id: null,
                group: null,
                ...whereClause,
                [Op.or]: [
                    where(
                        fn("LOWER", fn("concat", col("first_name"), " ", col("last_name"))),
                        {
                            [Op.iLike]: `%${search?.toLowerCase()}%`,
                        }
                    ),
                    where(
                        fn("LOWER", col("display_name")),
                        {
                            [Op.iLike]: `%${search?.toLowerCase()}%`,
                        }
                    )
                ]
            },
            limit: pageSize,
            offset: (page - 1) * pageSize,
            // attributes: ['id', 'first_name', 'last_name', 'email', 'about', 'display_name', 'phone', 'profile_url']
        });

        // const userIds = getAlluser.rows.map(user => user.id);

        // const friendRequests = await FriendRequest.findAll({
        //     where: {
        //     [Op.or]: [
        //         { sender_id: userData.id, receiver_id: { [Op.in]: userIds } },
        //         { receiver_id: userData.id, sender_id: { [Op.in]: userIds } },
        //     ]
        //     },
        //     attributes: ['id', 'sender_id', 'receiver_id', 'status']
        // });

        // const friendUserIds = new Set();
        // const friendStatus:any = {};
        // const friendSenderId:any = {};
        // friendRequests.forEach(fr => {
        //     const [id, statusId] = fr.sender_id === userData.id 
        //     ? [fr.receiver_id, fr.sender_id]
        //     : [fr.sender_id, fr.receiver_id];
        //     friendUserIds.add(id);
        //     friendStatus[id] = fr.status;
        //     friendSenderId[id] = fr.sender_id;
        // });

        const isFriendData = await Promise.all(getAlluser.rows.map(async (user) => {
            const userObj = user.toJSON();
            // userObj.is_friend = friendUserIds.has(userObj.id);
            // userObj.status = friendStatus[userObj.id];
            // userObj.sender_id = friendSenderId[userObj.id];
            if (userObj && userObj.profile_url) {
                userObj.profile_url = getOptimizedImage(userObj?.profile_url)
            }
            return userObj;
        }));

        console.info("usersWithSignedUrls", isFriendData);
        return {
            page,
            pageSize,
            data: isFriendData,
            total: getAlluser.count,
        };
    } catch (error) {
        console.error("searchFriendsList Error", error);
        const customLogData = {
            service_type: "searchFriendsList",
            type: "failed_to_search_friends",
            error: ERROR_LOG.error,
            data: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return { success: false, message: "Friend Not Found" }
    }

}

export async function unFriend(user_id: string, unfriend_user_id: string, username?: string) {
    try {
        const user = await Users.findOne({ where: { id: user_id } });
        const userData = user?.toJSON()
        const checkExists = await FriendRequest.findOne({
            where: {
                [Op.or]: [
                    { sender_id: user_id, receiver_id: unfriend_user_id },
                    { receiver_id: user_id, sender_id: unfriend_user_id }
                ],
                status: 'accepted'
            }
        });
        if (!checkExists) {
            return { success: false, message: "Friend Not Found" }
        }
        const deleteResponse = await FriendRequest.destroy({
            where: { id: checkExists?.id },
            force: true
        });
        // try {
        //     const bucket = process.env.FISLL_ASSETS_BUCKET || '';
        //     const key = `user-logs/${userData?.username}.json`;
        //     const logData = { type: "unfriend_request", data: checkExists?.toJSON(), created_at: new Date().toISOString() };
        //     await appendToS3JsonFile(bucket, key, 'unfriend_request', logData);
        //     await GenaralAppendToS3JsonFile(bucket, userData?.username || '', logData)
        // } catch (err) {
        //     console.error('Failed to log friend request to S3:', err);
        // }
        return { success: true, message: "Friend remove from your friend list." }
    } catch (error) {
        console.error("unFriend Error", error);
        const customLogData = {
            service_type: "unFriend",
            type: "unfriend_request",
            error: ERROR_LOG.error,
            data: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return { success: false, message: "Friend Not UnFriend Error" }
    }
}

export async function getUserProfileAPI(user_id: string, username?: string) {
    try {
        if (!username) {
            return { success: false, message: "Username is required" };
        }

        // Fetch user login data and profile data in parallel
        const [userLoginData, user] = await Promise.all([
            Users.findOne({
                where: { username },
                attributes: ['id']
            }),
            Users.findOne({
                where: { id: user_id, status: 'active' },
                attributes: { exclude: ['password'] }
            })
        ]);
        const userLogin = userLoginData?.toJSON()
        const userData = user?.toJSON()
        if (!userLoginData || !userData) {
            return { success: false, message: "User not found." };
        }

        // Parallelize all database queries
        const [
            totalFriends,
            blockStatus,
            chatUserStatus,
            friendStatus,
            mutualFriendsCount,
            courseSubscribersCount,
            reelsCount,
            challengeReelsCount,
        ] = await Promise.all([
            // Count total friends
            FriendRequest.count({
                where: {
                    status: 'accepted',
                    deletedAt: null,
                    [Op.or]: [
                        { sender_id: user_id },
                        { receiver_id: user_id }
                    ]
                }
            }),

            // Check block status in both directions
            BlockFriends.findOne({
                where: {
                    [Op.or]: [
                        { user_id: userLogin.id, blocked_user_id: user_id },
                        { user_id: user_id, blocked_user_id: userLogin.id }
                    ]
                },
                attributes: ['user_id', 'blocked_user_id']
            }),

            // Check Mute status
            ChatUsers.findOne({
                where: {
                    actor_id: userLogin.id,
                    target_user_id: user_id,
                },
                attributes: ['is_muted', 'is_favourite']
            }),

            // Check friend status
            FriendRequest.findOne({
                where: {
                    deletedAt: null,
                    [Op.or]: [
                        { sender_id: userLogin.id, receiver_id: user_id },
                        { sender_id: user_id, receiver_id: userLogin.id }
                    ]
                },
                attributes: ['status', 'sender_id', 'receiver_id']
            }),
            // Calculate mutual friends if not blocked
            calculateMutualFriends(user_id, userLogin.id),
            CourseSubscribers.count({
                where: { user_id: user_id }
            }),

            Reels.count({
                where: {
                    created_by: user_id,
                    status: { [Op.ne]: STATUS.deleted.value },
                    is_challenge: false,
                }
            }),
            Reels.count({
                where: {
                    created_by: user_id,
                    status: { [Op.ne]: STATUS.deleted.value },
                    is_challenge: true,
                }
            }),
        ]);

        // Process block status
        const isBlocked = !!blockStatus;
        const isBlockedByCurrentUser = blockStatus?.user_id === userLogin.id;
        const status = isBlocked ? 'blocked' : friendStatus?.status || null;
        // const friend_user_id = friendStatus?.sender_id === userLogin.id ? friendStatus?.sender_id : friendStatus?.receiver_id;
        const friend_user_id = friendStatus?.sender_id
        const is_muted = chatUserStatus?.is_muted || false;
        const is_favourite = chatUserStatus?.is_favourite || false;

        // Process profile image URL
        const userObj = userData;
        console.info("userObj helo", JSON.stringify(userObj), JSON.stringify(userData), JSON.stringify(userLogin));
        if (userObj.profile_url) {
            userObj.profile_url = getOptimizedImage(userObj?.profile_url)
        }

        // Prepare response based on block status
        if (isBlockedByCurrentUser) {
            return {
                id: userObj.id,
                friend_user_id,
                first_name: userObj.first_name,
                last_name: userObj.last_name,
                profile_url: userObj.profile_url,
                is_blocked: isBlocked,
                status
            };
        }

        return {
            ...userObj,
            is_friend: status === 'accepted',
            friend_user_id,
            status,
            is_blocked: isBlocked,
            is_muted,
            is_favourite,
            total_friend: totalFriends,
            mutual_friend: mutualFriendsCount,
            total_reels: reelsCount,
            total_challenges: challengeReelsCount,
            subscribs_course_count: courseSubscribersCount
        };

    } catch (error) {
        console.error("getUserProfileAPI Error:", error);
        const customLogData = {
            service_type: "getUserProfileAPI",
            type: "failed_to_get_user_profile",
            error: ERROR_LOG.error,
            data: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return {
            success: false,
            message: "An error occurred while fetching user profile."
        };
    }
}

// export async function testBranchDeepLink() {
//     try {
//         const result = await createBranchIODeepLink('34382448-9061-7044-a107-1e42c67a06e1', 'f5674b2d-a614-4601-bdc8-3156fe392716', 'reel');
//         console.info('Branch link:', result);
//         return result;
//     } catch (error) {
//         console.error("testBranchDeepLink:Error", error);
//         return { success: false, message: "Failed Deep Link creation." };
//     }
// }

async function calculateMutualFriends(user_id: string, other_user_id: string): Promise<number> {
    // Use a single query to find mutual friends
    const mutualFriends = await FriendRequest.findAll({
        attributes: ['sender_id', 'receiver_id'],
        where: {
            status: 'accepted',
            deletedAt: null,
            [Op.or]: [
                // User's friends
                { sender_id: user_id },
                { receiver_id: user_id },
                // Other user's friends
                { sender_id: other_user_id },
                { receiver_id: other_user_id }
            ]
        }
    });

    // Process in memory
    const userFriends = new Set<string>();
    const otherUserFriends = new Set<string>();

    mutualFriends.forEach(friend => {
        if (friend.sender_id === user_id || friend.receiver_id === user_id) {
            const friendId = friend.sender_id === user_id ? friend.receiver_id : friend.sender_id;
            userFriends.add(friendId);
        }
        if (friend.sender_id === other_user_id || friend.receiver_id === other_user_id) {
            const friendId = friend.sender_id === other_user_id ? friend.receiver_id : friend.sender_id;
            otherUserFriends.add(friendId);
        }
    });

    // Count mutual friends
    console.info("userFriends", userFriends);
    console.info("otherUserFriends", otherUserFriends);
    return [...userFriends].filter(id => otherUserFriends.has(id)).length;
}
export async function blockFriend(request: blockFriendRequest, username?: string) {
    try {
        // Check if the block already exists
        const user = await Users.findOne({ where: { id: request.user_id, status: 'active' } });
        const userExists = user?.toJSON()
        const blockedUser = await Users.findOne({ where: { id: request.blocked_user_id, status: 'active' } });
        const blockedUserExists = blockedUser?.toJSON()
        if (!userExists) {
            return { success: false, message: "user does not exist" };
        }
        if (!blockedUserExists) {
            return { success: false, message: "blocke user does not exist" };
        }
        const checkFriend = await FriendRequest.findOne({
            where: {
                [Op.or]: [
                    { sender_id: request.user_id, receiver_id: request.blocked_user_id },
                    { sender_id: request.blocked_user_id, receiver_id: request.user_id },
                ]
            }
        });

        const existingBlock = await BlockFriends.findOne({
            where: {
                user_id: request.user_id,
                blocked_user_id: request.blocked_user_id
            }
        });
        if (existingBlock) {
            return { success: false, message: "User is already blocked." };
        }

        // Create a new block record
        const blockFriend = await BlockFriends.create({
            user_id: request.user_id,
            blocked_user_id: request.blocked_user_id
        }, { returning: true });
        try {
            const tableName = process.env.USER_LOG_ACTIVITY_TABLE;
            const logData = { type: "block_friend", data: blockFriend?.toJSON(), created_at: new Date().toISOString() };
            if (tableName) {
                await storeUserLogActivity(userExists?.id, 'block_friend', logData, tableName)
            }
        } catch (err) {
            console.error('Failed to log friend request to S3:', err);
        }
        // delete Friend request
        if (checkFriend) {
            const deleteFriendRequest = await FriendRequest.destroy({ where: { id: checkFriend?.id }, force: true })
        }
        return { success: true, message: "User blocked successfully." };
    } catch (error) {
        console.error("blockFriend Error:", error);
        const customLogData = {
            service_type: "blockFriend",
            type: "block_friend",
            error: ERROR_LOG.error,
            data: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return { success: false, message: "Failed to block user." };
    }
}
export async function unblockFriend(request: blockFriendRequest, username: string) {
    try {
        // Check if the block already exists
        const user = await Users.findOne({ where: { id: request.user_id, status: 'active' } });
        const userExists = user?.toJSON()
        const existingBlock = await BlockFriends.findOne({
            where: {
                user_id: request.user_id,
                blocked_user_id: request.blocked_user_id
            }
        });
        if (!existingBlock) {
            return { success: false, message: "User is not blocked" };
        }

        // Create a new block record
        await BlockFriends.destroy({
            where: {
                user_id: request.user_id,
                blocked_user_id: request.blocked_user_id
            },
            force: true,
        });
        // try {
        //     const bucket = process.env.FISLL_ASSETS_BUCKET || '';
        //     const key = `user-logs/${userExists?.username}.json`;
        //     const logData = { type: "unblock_friend", data: existingBlock?.toJSON(), created_at: new Date().toISOString() };
        //     await appendToS3JsonFile(bucket, key, 'unblock_friend', logData);
        //     await GenaralAppendToS3JsonFile(bucket, userExists?.username || '', logData)
        // } catch (err) {
        //     console.error('Failed to log friend request to S3:', err);
        // }
        return { success: true, message: "User unblocked successfully." };
    } catch (error) {
        console.error("blockFriend Error:", error);
        const customLogData = {
            service_type: "unblockFriend",
            type: "unblock_friend",
            error: ERROR_LOG.error,
            data: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return { success: false, message: "Failed to block user." };
    }
}
export const getBlockedUsers = async ({ user_id, page = 1, pageSize = 10, search }: getBlockUserRequest, username: string) => {
    try {
        let blockedUserWhere = {};
        if (search) {
            blockedUserWhere = {
                [Op.or]: [
                    { first_name: { [Op.like]: `%${search}%` } },
                    { last_name: { [Op.like]: `%${search}%` } },
                    // { username: { [Op.like]: `%${search}%` } }
                ]
            };
        }
        const blockedList = await BlockFriends.findAndCountAll({
            where: { user_id },
            include: [
                {
                    model: Users,
                    as: 'blocked',
                    required: true,
                    where: blockedUserWhere
                }
            ],
            limit: pageSize,
            offset: (page - 1) * pageSize,
            order: [['createdAt', 'DESC']]
        });

        console.info("blockedListblockedList", JSON.stringify(blockedList));
        const formattedData = await Promise.all(blockedList.rows.map(async (block) => {
            const blockJson = block.toJSON();
            console.info("blockJson ", blockJson);
            const user = blockJson.blocked;
            if (user && user.profile_url) {
                user.profile_url = getOptimizedImage(user?.profile_url)
            }
            return {
                ...user,
                user_id: user.id,
                status: "blocked",
                createdAt: blockJson.createdAt,
                updatedAt: blockJson.updatedAt,
                deletedAt: blockJson.deletedAt
            };
        }));
        console.info("formattedData Blocked", formattedData);
        return {
            success: true,
            message: "Blocked users fetched successfully.",
            data: formattedData,
            page,
            pageSize,
            total: blockedList.count
        };
    } catch (error) {
        console.error("getBlockedUsers Error:", error);
        const customLogData = {
            service_type: "getBlockedUsers",
            type: "failed_to_fetch_blocked_users",
            error: ERROR_LOG.error,
            data: error,
            created_at: new Date().toISOString(),
        };
        await addCustomLog(customLogData);
        return { success: false, message: "Failed to fetch blocked users." };
    }
}

