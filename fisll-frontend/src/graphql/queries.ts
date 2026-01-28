export const getTenants = /* GraphQL */ `
	query getTenants($page: Int!, $pageSize: Int!, $is_deleted: Boolean!, $search: String!) {
		getTenants(page: $page, pageSize: $pageSize, is_deleted: $is_deleted, search: $search) {
			page
			pageSize
			total
			data {
				address
				created_at
				deleted_at
				email
				group
				id
				name
				phone
				status
				updated_at
				username
			}
		}
	}
`;
export const getRoleQuery = /* GraphQL */ `
	query getRoles($is_deleted: Boolean, $search: String) {
		getRoles(is_deleted: $is_deleted, search: $search) {
			message
			success
			data {
				id
				display_name
				role_name
				status
				description
				createdAt
				deletedAt
				updatedAt
				userCount
				Permissions {
					id
					module_id
					role_id
					can_create
					can_delete
					can_update
					can_view
				}
			}
		}
	}
`;

export const getModulesQuery = /* GraphQL */ `
	query getRoleModulesList {
		getRoleModulesList {
			id
			label
			parent
			path
			slug
			dynamic_path
			status
		}
	}
`;

export const getTenantStaff = /* GraphQL */ `
	# , $search: String!
	#  search: $search
	query getTenantUser($page: Int!, $pageSize: Int!, $is_deleted: Boolean!) {
		getTenantUser(page: $page, pageSize: $pageSize, is_deleted: $is_deleted) {
			page
			pageSize
			total
			data {
				about
				createdAt
				deletedAt
				email
				first_name
				group
				last_name
				phone
				status
				updatedAt
				enable_mfa
				id
				role {
					description
					display_name
					role_name
				}
			}
		}
	}
`;

export const getUserDetailQuery = /* GraphQL */ `
	query getUserDetails($username: String!) {
		getUserDetails(username: $username) {
			id
			email
			username
			profile_url
			first_name
			last_name
			notification
			enable_mfa
			title
			phone
			about
			createdAt
			deletedAt
			updatedAt
			status
			display_name
			role {
				display_name
			}
			modules {
				label
				id
				dynamic_path
				parent
				status
				slug
				path
				permission {
					can_view
					can_update
					can_delete
					can_create
				}
			}
			gamification_sub_title {
				id
				title
			}
		}
	}
`;
export const getUserListQuery = /* GraphQL */ `
	query getUserList($page: Int!, $pageSize: Int!, $is_deleted: Boolean, $search: String, $sort_by: String, $sort_order: String) {
		getUserList(page: $page, pageSize: $pageSize, is_deleted: $is_deleted, search: $search, sort_by: $sort_by, sort_order: $sort_order) {
			page
			pageSize
			total
			data {
				username
				about
				display_name
				first_name
				last_name
				email
				profile_url
				enable_mfa
				deletedAt
				createdAt
				country_code
				phone
				status
				updatedAt
				group
				id
			}
		}
	}
`;

export const getUserActivityLog = /* GraphQL */ `
	query getUserLogs($username: String!) {
		getUserLogs(username: $username) {
			last_login {
				clientType
				created_at
				type
			}
			profile_update {
				created_at
				data
				type
			}
		}
	}
`;

export const generateReelUploadUrl = /* GraphQL */ `
	query generateUploadVideoSignedUrl($uploadVideoSignedUrlReq: UploadVideoSignedUrlArgType) {
		generateUploadVideoSignedUrl(uploadVideoSignedUrlReq: $uploadVideoSignedUrlReq) {
			signedUrl
			file_path
		}
	}
`;
export const getReelsDataAdmin = /* GraphQL */ `
	query getReelsDataAdmin($getReelDataAdminRequest: GetReelsDataAdminRequest) {
		getReelsDataAdmin(getReelDataAdminRequest: $getReelDataAdminRequest) {
			data {
				id
				category
				created_by
				createdAt
				deletedAt
				description
				name
				status
				tags
				updatedAt
				updated_by
				has_audio
				videoUrl
				streamingUrl
				video_sign_url
				thumbnail
				duration
				total_likes
				total_comments
				total_views
				is_challenge
                visibility
				creator {
					display_name
					email
					first_name
					id
					last_name
					profile_url
					username
					user_profile
				}
			}
			total_active
			total_likes
			total_reels
			page
			pageSize
			total
			message
			success
		}
	}
`;
export const getReelDetailById = /* GraphQL */ `
	query getReelDetailById($id: String!) {
		getReelDetailById(id: $id) {
			data {
				id
				category
				created_by
				createdAt
				deletedAt
				description
				name
				status
				tags
				updatedAt
				updated_by
				videoUrl
				video_sign_url
				thumbnail
				duration
				total_likes
				total_comments
				total_views
				total_reports
				is_challenge
                visibility
				creator {
					display_name
					email
					first_name
					id
					last_name
					profile_url
					username
					user_profile
				}
			}
			message
			success
		}
	}
`;
export const getPrayerList = /* GraphQL */ `
	query getPray($page: Int!, $pageSize: Int!, $search: String, $sortBy: String = "createdAt", $sortOrder: String = "desc") {
		getPray(page: $page, pageSize: $pageSize, search: $search, sortBy: $sortBy, sortOrder: $sortOrder) {
			success
			message
			page
			pageSize
			total
			data {
				id
				time
				user_id
				event_id
				latitude
				longitude
				createdAt
				user {
					id
					first_name
					last_name
				}
			}
		}
	}
`;
export const getReelReport = /* GraphQL */ `
	query getReelReport($getReelReportRequest: getReelReportRequest) {
		getReelReport(
			getReelReportRequest: $getReelReportRequest
		) {
			message
			page
			pageSize
			success
			total
			data {
			createdAt
			id
			reason
			reel_id
			user_id
			user {
				username
				profile_url
				notification
				longitude
				latitude
				last_name
				id
				first_name
				fcm_token
				enable_mfa
				email
				display_name
				current_sub_title
				country_code
				about
			}
			}
		}
	}
`
export const getComments = /* GraphQL */ `
	query getCommentsData($getCommentsDataReq: GetCommentsDataReq) {
		getCommentsData(getCommentsDataReq: $getCommentsDataReq) {
			success
			pageSize
			message
			exclusive_start_key {
				comment_id
				reel_id
			}
			data {
				comment
				comment_id
				createdAt
				created_by
				display_name
				email
				first_name
				is_liked
				last_name
				like_count
				profile_url
				reel_id
				reply_count
				updated_by
				user_id
			}
		}
	}
`;
export const getCommentReplies = /* GraphQL */ `
	query getCommentRepliesData($getCommentRepliesDataReq: GetCommentRepliesDataReq) {
		getCommentRepliesData(getCommentRepliesDataReq: $getCommentRepliesDataReq) {
			data {
				comment
				comment_id
				created_by
				createdAt
				display_name
				email
				first_name
				is_liked
				last_name
				like_count
				profile_url
				reel_id
				reply_count
				updated_by
				user_id
			}
			exclusive_start_key {
				comment_id
				reel_id
			}
			message
			pageSize
			success
		}
	}
`;
export const getReelLikes = /* GraphQL */ `
	query getReelLikes($getReelLikesReq: GetReelLikesReq) {
		getReelLikes(getReelLikesReq: $getReelLikesReq) {
			message
			pageSize
			success
			total
			data {
				username
				user_id
				reel_id
				profile_url
				like_id
				first_name
				last_name
				display_name
				createdAt
			}
			exclusive_start_key {
				like_id
				reel_id
			}
		}
	}
`;

export const getPrayerListForMap = /* GraphQL */ `
	query getPrayerUsersByDateRange($startDate: String, $search: String, $pageSize: Int, $page: Int, $endDate: String) {
		getPrayerUsersByDateRange(startDate: $startDate, search: $search, pageSize: $pageSize, page: $page, endDate: $endDate) {
			success
			message
			page
			pageSize
			total
			data {
				id
				time
				user_id
				event_id
				latitude
				longitude
				createdAt
				user {
					id
					first_name
					last_name
					profile_url
				}
			}
		}
	}
`;

export const getCourses = /* GraphQL */ `
	query getAllCourses($getCourseAdminReq: GetCourseAdminRequest) {
		getAllCourses(getCourseAdminReq: $getCourseAdminReq) {
			data {
				category {
					description
					id
					title
				}
				creator {
					display_name
					email
					first_name
					id
					last_name
					profile_url
					username
				}
				category_id
				createdAt
				created_by
				deletedAt
				description
				id
				is_active
				is_subscribed
				level_required
				module_count
				subscriber_count
				thumbnail
				title
				updatedAt
				xp_required
				level_id
				badge_id
				title_id
				internal_process_status
				video_url
				gamification_level {
					id
					name
				}
				gamification_badge {
					id
					title
					image
				}
				gamification_title {
					id
					name
				}
			}
			course_stats {
				active_count
				draft_count
				total_subscribers
			}
			page
			pageSize
			total
			success
			message
		}
	}
`;

export const getCourseCategories = `query getCategoryList {
  getCategoryList {
    data {
      description
      id
      title
    }
    message
    success
  }
}`;
export const generateUploadCourseDocLinkQuery = /* GraphQL */ `
	query generateUploadDocumentSignedUrl($uploadDocSignArgs: UploadDocSignArgType) {
		generateUploadDocumentSignedUrl(uploadDocSignArgs: $uploadDocSignArgs) {
			signedUrl
			file_path
			message
		}
	}
`;
export const getCourseById = /* GraphQL */ `
	query getCourseById($id: String!) {
		getCourseById(id: $id) {
			data {
				id
				title
				description
				createdAt
				created_by
				deletedAt
				is_active
				level_required
				module_count
				subscriber_count
				xp_required
				level_id
				badge_id
				title_id
				thumbnail
				video_url
				internal_process_status
                completion_message
                instructor_ids
				creator {
					display_name
					email
					first_name
					id
					last_name
					profile_url
					username
				}
				category {
					description
					id
					title
				}
				gamification_level {
					id
					name
				}
				gamification_badge {
					id
					title
					image
				}
				gamification_title {
					id
					name
				}
				user_eligibility {
					title {
						id
						is_completed
						name
						text
					}
					badge {
						id
						image
						is_completed
						title
						text
					}
					level {
						id
						is_completed
						name
						text
					}
				}
			}
			message
			success
		}
	}
`;
export const getCourseModuleQuery = /* GraphQL */ `
	query getCourseModules($getCourseModules: GetCourseModuleRequest) {
		getCourseModules(getCourseModules: $getCourseModules) {
			data {
				sections {
					createdAt
					description
					duration
					id
					module_id
					order
					source
					status
					title
					type
					updatedAt
					task_type
					task_interval
					task_count
					referral_count
					auto_approve_task
				}
				course_id
				createdAt
				deletedAt
				description
				id
				title
				updatedAt
				status
				xp
				order
				min_required_sections
                learning_objective
                key_takeaways
			}
			message
			page
			pageSize
			total
			success
		}
	}
`;
export const getModuleSectionsQuery = /* GraphQL */ `
	query getModuleSections($getModuleSections: GetModuleSectionRequest) {
		getModuleSections(getModuleSections: $getModuleSections) {
			data {
				createdAt
				description
				duration
				id
				module_id
				order
				source
				title
				type
				updatedAt
				status
			}
			message
			page
			pageSize
			success
		}
	}
`;
export const getQuestionnaire = /* GraphQL */ `
	query getQuestionnaire($getQuestionnaireReq: GetQuestionnaireRequest) {
		getQuestionnaire(getQuestionnaireReq: $getQuestionnaireReq) {
			success
			message
			data {
				updatedAt
				status
				section_id
				question_type
				question_text
				question_options
				question_description
				order_number
				is_required
				id
				createdAt
				correct_answer
			}
		}
	}
`;

export const getChallenges = /* GraphQL */ `
	query getAllChallenges($getAllChallengesReq: GetChallengeAdminRequest) {
		getAllChallenges(getAllChallengesReq: $getAllChallengesReq) {
			data {
				creator {
					display_name
					first_name
					id
					last_name
				}
				course {
					description
					id
					thumbnail
					title
					module_count
				}
				course_id
				createdAt
				description
				id
				status
				title
				updatedAt
				xp
				tags
				total_tag_reels
				auto_approve
				video_url
				thumbnail
				internal_status
			}
			message
			page
			pageSize
			success
			total
		}
	}
`;
export const getRequiredCourses = /* GraphQL */ `
	query getRequiredCoursesAdmin {
		getRequiredCoursesAdmin {
			success
			message
			data {
				category {
					title
				}
				id
				level
				is_subscribed
				parent_id
				title
				thumbnail
				required_order
				creator {
					display_name
				}
			}
		}
	}
`;

export const getInCompletedCoursesUserQuery = /* GraphQL */ `
	query getInCompleteCourseUsers($id: String!, $section_id: String!) {
		getInCompleteCourseUsers(id: $id, section_id: $section_id) {
			message
			success
			data {
				course_id
				display_name
				first_name
				email
				id
				last_name
				profile_url
				user_id
				username
			}
		}
	}
`;
export const getUserWithSectionTaskQuery = /* GraphQL */ `
	query getUserWithSectionTask($sectionTasksDataRequest: SectionTasksDataRequest!) {
		getUserWithSectionTask(sectionTasksDataRequest: $sectionTasksDataRequest) {
			message
			success
			page
			pageSize
			total
			data {
				course_tasks {
					content_file_type
					course_id
					createdAt
					deletedAt
					id
					module_id
					section_id
					source
					status
					tags
					thumbnail
					updatedAt
					user_id
					comment
					auto_approved
				}
				display_name
				email
				first_name
				id
				last_name
				profile_url
				status
				username
			}
		}
	}
`;

export const getSectionWithModuleAndCourse = /* GraphQL */ `
	query getSectionWithModuleAndCourseData($courseId: String!, $section_id: String!) {
		getSectionWithModuleAndCourseData(courseId: $courseId, section_id: $section_id) {
			data {
				course_name
				createdBy
				description
				duration
				id
				module_id
				module_name
				order
				source
				status
				title
				type
				updatedBy
				task_type
				task_interval
				task_count
				referral_count
				auto_approve_task
			}
			message
			success
			in_review_tasks_count
			rejected_tasks_count
			approved_tasks_count
		}
	}
`;

export const getAllCourseSubmittedTask = /* GraphQL */ `
	query getAllCourseSubmittedTasksData($allCourseSubmittedTasksRequest: AllCourseSubmittedTasksRequest!) {
		getAllCourseSubmittedTasksData(allCourseSubmittedTasksRequest: $allCourseSubmittedTasksRequest) {
			data {
				about
				country_code
				course_tasks {
					comment
					content_file_type
					course {
						description
						id
						title
					}
					course_id
					createdAt
					deletedAt
					id
					module {
						description
						id
						title
					}
					module_id
					section {
						course_name
						createdBy
						description
						duration
						id
						module_id
						module_name
						order
						referral_count
						auto_approve_task
						source
						status
						task_count
						task_interval
						task_type
						title
						type
						updatedBy
					}
					section_id
					source
					status
					tags
					thumbnail
					updatedAt
					user_id
				}
				createdAt
				deletedAt
				display_name
				email
				enable_mfa
				fcm_token
				first_name
				group
				id
				last_name
				image_proccess
				level
				notification
				phone
				profile_url
				referral_by
				referral_code
				status
				tenant_id
				updatedAt
				username
				xp_points
			}
			page
			pageSize
			total
		}
	}
`;
export const getTaskSectionsQuery = /* GraphQL */ `
	query getTaskSections($taskSectionsRequest: TaskSectionsRequest) {
		getTaskSections(taskSectionsRequest: $taskSectionsRequest) {
			data {
				auto_approve_task
				createdAt
				created_by
				deletedAt
				description
				duration
				id
				internal_process_status
				module_id
				order
				referral_count
				source
				status
				task_count
				task_interval
				task_type
				title
				type
				updatedAt
				approved_tasks_count
				rejected_tasks_count
				in_review_tasks_count
				course_module {
					course {
						description
						id
						title
						thumbnail
					}
					description
					id
					title
				}
			}
			page
			pageSize
			total
			message
			success
		}
	}
`;
export const getReelsWithoutChallengeQuery = /* GraphQL */ `
	query getReelsWithoutChallenge($getReelDataAdminRequest: GetReelsDataAdminRequest) {
		getReelsWithoutChallenge(getReelDataAdminRequest: $getReelDataAdminRequest) {
			data {
				id
				category
				created_by
				createdAt
				deletedAt
				description
				name
				status
				tags
				updatedAt
				updated_by
				videoUrl
				streamingUrl
				video_sign_url
				thumbnail
				duration
				total_likes
				total_comments
				total_views
                visibility
				creator {
					display_name
					email
					first_name
					id
					last_name
					profile_url
					user_profile
				}
			}
			page
			pageSize
			total
			message
			success
		}
	}
`;
export const getChallengListStatsQuery = /* GraphQL */ `
	query getChallengListStats {
		getChallengListStats {
			message
			success
			total
			total_active
			total_draft
		}
	}
`;

export const getChallengeByIdQuery = /* GraphQL */ `
	query getChallengeById($id: String!) {
		getChallengeById(id: $id) {
			data {
				course {
					description
					id
					module_count
					thumbnail
					title
					category {
						id
						title
						description
					}
					creator {
						display_name
						first_name
						id
						last_name
					}
				}
				course_id
				createdAt
				creator {
					display_name
					first_name
					id
					last_name
				}
				description
				id
				instructions
				status
				tags
				title
				updatedAt
				xp
				auto_approve
				video_url
				thumbnail
				internal_status
			}
			message
			success
		}
	}
`;
export const getUserMatrixByUserId = /* GraphQL */ `
	query getUserMatrixByUserId($userId: String!, $start: String!, $end: String!) {
		getUserMatrixByUserId(userId: $userId, start: $start, end: $end) {
			data {
				event_type
				count
			}
			message
			success
		}
	}
`;
export const getReelViews = `query getUserReelView($id: String!) {
    getUserReelView(id:$id) {
      data {
        user_id   
        watch_time
        createdAt 
        user {
          first_name
          last_name
          display_name
          id
          profile_url   
          email 
        }
      }
      message
      success
    }
  }
`;
export const getReelsByChallengeId = /* GraphQL */ `
	query getReelsBychallengeId($getReelsByChallengeIdReq: GetChallengeReelsRequest) {
		getReelsByChallengeId(getReelsByChallengeIdReq: $getReelsByChallengeIdReq) {
			data {
				id
				name
				description
				category
				created_by
				updated_by
				videoUrl
				tags
				status
				createdAt
				updatedAt
				deletedAt
				creator {
					id
					first_name
					last_name
					email
					username
					display_name
					user_profile
					profile_url
				}
				streamingUrl
				total_likes
				total_comments
				total_views
				video_sign_url
				thumbnail
				duration
				is_liked
				deep_link
				share_count
				challenge_id
				visibility
				is_challenge
				location
                visibility
			}
			message
			success
			page
			pageSize
			total
		}
	}
`;

export const getChallengeReelStats = /* GraphQL */ `
	query getChallengeReelStats($id: String!) {
		getChallengeReelStats(id: $id) {
			admin_reels
			message
			none_admin_reels
			success
			total_reels
		}
	}
`;
export const getChallengeByUserId = /* GraphQL */ `
	query getChallengeByUserId($user_id: String!, $is_challenge: Boolean!, $page: Int!, $limit: Int!) {
		getChallengeByUserId(user_id: $user_id, is_challenge: $is_challenge, page: $page, limit: $limit) {
			data {
				id
				name
				description
				status
				duration
				createdAt
				updatedAt
				tags
				category
				visibility
			}
			page
			pageSize
			total
			message
			success
		}
	}
`;

export const getUserCoursesAdmin = /* GraphQL */ `
	query getUserCoursesAdmin($getCoursesUserReq: GetCourseUserRequest) {
		getUserCoursesAdmin(getCoursesUserReq: $getCoursesUserReq) {
			data {
				id
				title
				description
				course_progress
				earned_xp
				thumbnail
				video_url
				createdAt
				updatedAt
			}
			message
			success
		}
	}
`;
export const getUserXpPointsHistory = /* GraphQL */ `
	query getUserXpPointsHistoryAdmin($id: String!, $page: Int!, $pageSize: Int!) {
		getUserXpPointsHistoryAdmin(id: $id, page: $page, pageSize: $pageSize) {
			data {
				module_title
				earned_xp
				createdAt
			}
			page
			pageSize
			total
			message
			success
		}
	}
`;

export const getReelsByTag = /* GraphQL */ `
	query getReelsByTags($getReelsByTagReq: getReelsByTagReq) {
		getReelsByTags(getReelsByTagReq: $getReelsByTagReq) {
			data {
				category
				challenge_id
				createdAt
				created_by
				creator {
					display_name
					email
					first_name
					id
					last_name
					profile_url
					user_profile
					username
				}
				deep_link
				deletedAt
				description
				duration
				id
				is_challenge
				is_liked
				location
				name
				share_count
				status
				streamingUrl
				tags
				thumbnail
				total_comments
				total_likes
				total_views
				updatedAt
				updated_by
				videoUrl
				video_sign_url
				visibility
			}
			message
			page
			pageSize
			success
			total
			total_active
			total_likes
			total_reels
		}
	}
`;
export const getUserCommentHistory = /* GraphQL */ `
	query userCommentHistory($id: String!, $exclusive_start_key: lastEvaluatedKeyLike) {
		userCommentHistory(id: $id, exclusive_start_key: $exclusive_start_key) {
			exclusive_start_key {
				comment_id
				reel_id
				user_id
			}
			data {
				description
				createdAt
				comment_id
				commentAt
				comment
				id
				name
				reel_id
				total_views
				total_likes
				total_comments
			}
		}
	}
`;

export const getUserLikeHistory = /* GraphQL */ `
	query getUserLikeHistory($id: String!) {
		getUserLikeHistory(id: $id) {
			success
			message
			data {
					likedAt
					description
					name
					reel_id
					total_comments
					total_likes
					total_views
				}
		}
	}
`;
export const getCourseSubscribers = /* GraphQL */ `
	query getCourseSubscribers($getCourseSubscribersReq: GetCourseSubscribers) {
		getCourseSubscribers(getCourseSubscribersReq: $getCourseSubscribersReq) {
			data {
				course_id
				display_name
				email
				first_name
				last_name
				phone
				profile_url
				status
				updatedAt
				user_id
				username
				id
				createdAt
				deletedAt
				completion_ratio
			}
			message
			page
			pageSize
			success
			total
		}
	}
`;

export const getUsersCountsQuery = /* GraphQL */ `
	query getUsersCounts($interval: String!) {
		getUsersCounts(interval: $interval) {
			starter_user_count
			new_signup_users_count
			member_user_count
			daily_active_users_count
			active_users_count
		}
	}
`;

export const getDailyActiveUsersQuery = /* GraphQL */ `
	query getDailyActiveUsers($interval: String!) {
		getDailyActiveUsers(interval: $interval) {
			name
			data {
				x
				y
			}
		}
	}
`;

export const getReelsViewsQuery = /* GraphQL */ `
	query getReelsViews($interval: String!) {
		getReelsViews(interval: $interval) {
			name
			data {
				x
				y
			}
		}
	}
`;

export const getReelsLikesQuery = /* GraphQL */ `
	query getReelsLikes($interval: String!) {
		getReelsLike(interval: $interval) {
			name
			data {
				x
				y
			}
		}
	}
`;

export const getNewReelsQuery = /* GraphQL */ `
	query getNewReels($interval: String!) {
		getNewReels(interval: $interval) {
			name
			data {
				x
				y
			}
		}
	}
`;

export const getTopCourseSubscribersQuery = /* GraphQL */ `
	query getTopCourseSubscribers($interval: String!) {
		getTopCourseSubscribers(interval: $interval) {
			title
			subscribe_count
			course_id
		}
	}
`;

export const getTopHashtagQuery = /* GraphQL */ `
	query getTopHashtag($interval: String!) {
		getTopHashtag(interval: $interval) {
			tag_name
			tag_id
			tag_count
		}
	}
`;

export const getFriendListQuery = /* GraphQL */ `
	query getFriendList($getFriendReq: FriendListRequest) {
		getFriendList(getFriendReq: $getFriendReq) {
			total
			success
			pageSize
			page
			message
			data {
				about
				createdAt
				display_name
				email
				status
				username
				profile_url
				id
				last_name
				first_name
			}
		}
	}
`;

export const getUserAchievementsFromAdmin = /* GraphQL */ `
	query getUserAchievementsFromAdmin($user_id: String!, $type: String!) {
		getUserAchievementsFromAdmin(user_id: $user_id, type: $type) {
			message
			success
			data {
				id
				image
				title
			}
		}
	}
`;

export const getCurrentUserLevelDetailsQuery = /* GraphQL */ `
	query getCurrentUserBadges($user_id: String!) {
		getCurrentUserLevelDetails(user_id: $user_id) {
			message
			success
			data {
				current_level
				progress
				logic_type
				conditions {
					is_completed
					message
				}
			}
		}
	}
`;


export const getUserEventActivityLogQuery = /* GraphQL */ `
	query getUserEvent($userId: String!) {
		getUserEvent(userId: $userId) {
			amplitude_id
			event_type
			event_time
			app
			amplitude_event_type
			city
			client_event_time
			client_upload_time
			country
			data_type
			device_type
			device_model
			device_manufacturer
			device_id
			device_family
			device_carrier
			device_brand
			event_id
			session_id
			source_id
			server_upload_time
			server_received_time
			sample_rate
			region
			raw_event_type
			platform
			os_name
			os_version
			partner_id
			paying
			language
			is_attribution_event
			ip_address
			library
			location_lat
			location_lng
			os
			start_version
			user_creation_time
			user_id
			uuid
			version_name
		}
	}
`;

export const getUserViewReelsListQuery = /* GraphQL */ `
	query getUserViewReelsList($id: String!, $page: Int!, $pageSize: Int!) {
		getUserViewReelsList(id: $id, page: $page, pageSize: $pageSize) {
			data {
				id
				user_id
				watch_time
				reel_id
				createdAt
				reel {
						id
						name
						description
						total_likes
						total_views
						total_comments
					  }
			}
			page
			pageSize
			total
			message
			success
		}
	}
`;

export const getSystemSettingsQuery = /* GraphQL */ `
	query getSystemSettingsLevels($page: Int, $search: String, $pageSize: Int, $type: String) {
		getSystemSettingsLevels(page: $page, pageSize: $pageSize, search: $search, type: $type) {
			data {
				color
				conditions {
					sub_title {
						id
						title
					}
					course {
						id
						title
						thumbnail
					}
					challenge {
						id
						title
					}
					badge {
						id
						title
						image
					}
					level {
						id
						name
					}
					id
					createdAt
					metric
					module
					operator
					value
				}
				createdBy
				description
				display_order
				id
				is_active
				logic_type
				name
				image
				title
				xp_points
				frequency
                order
			}
			message
			page
			pageSize
			success
			total
		}
	}
`;
export const getLevelSelectOptionsQuery = /* GraphQL */ `
	query getSystemSettingsLevels($page: Int, $search: String, $pageSize: Int, $type: String) {
		getSystemSettingsLevels(page: $page, pageSize: $pageSize, search: $search, type: $type) {
			data {
				image
				display_order
				id
				name
				title
				conditions {
					module
				}
			}
			message
			page
			pageSize
			success
			total
		}
	}
`;
export const getNotificationRulesQuery = /* GraphQL */ `
	query getNotificationRules($page: Int, $pageSize: Int) {
		getNotificationRules(page: $page, pageSize: $pageSize) {
			page
			pageSize
			total
			data {
				active
				frequency
				title
				message
				name
				sk
				pk
				type
				conditions {
					operator
					value
				}
			}
		}
	}
`;
export const deleteNotificationRuleQuery = `
query deleteNotificationRule($pk:String!,$sk:String!) {
  deleteNotificationRule(pk: $pk sk:$sk) {
    success
    message
  }
}
`;

export const getCategoryAdminListQuery = `
	query getCategoryAdminListQuery($search: String, $pageSize: Int, $page: Int) {
		getCategoryAdminList(search: $search, pageSize: $pageSize, page: $page) {
			total
			success
			pageSize
			message
			page
			data {
				createdAt
				deletedAt
				description
				id
				status
				title
				updatedAt
			}
		}
	}
`;

export const deleteCategoryQuery = `
query deleteCategoryQuery($id:String!) {
  deleteCategory(id: $id) {
    message
    success
  }
}
`;

export const getAllTitles = `
	query getAllTitles {
		getAllTitles {
    message
    success
    data {
      id
      name
    }
  }
}`;
export const getAllUserListQuery = /* GraphQL */ `
	query getAllUserList {
		getAllUserList {
			display_name
			email
			first_name
			last_name
			id
			profile_url
			status
			agora_user_id
		}
	}
`;

export const deleteUserToSandBoxQuery = `
query deleteUserToSandBox($user_id: String!) {
  deleteUserToSandBox(user_id: $user_id) {
    success
    message
  }
}
`
export const getUserToSandBoxQuery = /* GraphQL */ `
query getUserToSandBox($page: Int, $pageSize: Int) {
	getUserToSandBox(page: $page, pageSize: $pageSize) {
		total
		pageSize
		page
		data {
			createdAt
			id
			user_id
		}
	}
}`;

export const getSandBoxStatusQuery = /* GraphQL */ `
query getSandBoxStatus {
	getSandBoxStatus {
		message
		success
		data {
			view
			pk
			sk
		}
	}
}`;

export const updateSandBoxStatusQuery = /* GraphQL */ `
query updateSandBoxStatus($view: String!) {
	updateSandBoxStatus(view: $view) {
	  message
	  success
	}
  }`

export const getSearchHashTagsQuery = /* GraphQL */ `
	query getSearchHashTags($searchText: String!) {
		getSearchHashtags(searchText: $searchText) {
			id
    		tag_name
		}
	}
`;
export const getCourseModuleByIdQuery = /* GraphQL */ `
	query getCourseModuleById($id: String!) {
		getCourseModuleById(id: $id) {
            data {
              createdAt
              deletedAt
              description
              id
              key_takeaways
              learning_objective
              order
              title
              updatedAt
              xp
              status
              course{
                id
                title
              }
              creator{
                display_name
                email
                first_name
                id
                last_name
                profile_url
                username
              }
            }
            message
            success
		}
	}
`;
export const getCourseModuleReviewsQuery = /* GraphQL */ `
    query getCourseModuleReview($getCourseModuleReview: GetCourseModuleReviewRequest) {
        getCourseModuleReview(getCourseModuleReview: $getCourseModuleReview) {
            data {
                id
                parent_id
                module_id
                user_id
                content
                createdAt
                updatedAt
                deletedAt
                created_by
                updated_by
                reply_count
                creator{
                    id
                    first_name
                    last_name
                    email
                    username
                    display_name
                    profile_url
                    about
                }
            }
            message
            success
            page
            pageSize
            total
        }
    }
`;

export const getGroupsListQuery = /* GraphQL */ `
query getGroupsList($getGroupsListRequest: getGroupsListRequest) {
    getGroupsList(getGroupsListRequest: $getGroupsListRequest) {
        success
        message
        data {
            id
            name
            description
            avatar
			type
            admin_only
            allow_member_leave
            allow_forum
            allow_member_forum
            creator {
				id				
				first_name
				last_name   
				username    
                display_name
				agora_user_id
				profile_url
			}
            total_members
            agora_channel_id
            createdAt
			members {
				id
				user_id
				first_name
				last_name   
				username    
                display_name
				agora_user_id
				profile_url
				role
                is_muted
			}
        }
        page
        pageSize
        total
    }
}`;
export const getInstructorsQuery = /* GraphQL */ `
	query getInstructorData {
		getInstructorData {
            success
            message
            data{
                id
                first_name
                last_name
                email
                display_name
                profile_url
            }
		}
	}
`;
export const getGroupCountQuery = /* GraphQL */ `
query getGroupCount {
    getGroupCount {
        message
        success
        data {
            public_count
            cohort_count
            total_count
        }
    }
}`;

export const getUserTokenQuery = `
query getUserChatToken {
    getUserChatToken {
        token
    }
}`
export const getNfcTags = /* GraphQL */ `
	query getNfcTags($getNfcTagsRequest: getNfcTagsRequest) {
		getNfcTags(getNfcTagsRequest: $getNfcTagsRequest) {
			message
			page
			pageSize
			success
			total
			data {
				id
				reel {
					id
					name
					thumbnail
				}
				course {
					id
					title
					thumbnail
				}
				challenge {
					id
					title
				}
				profile {
					id
					first_name
					last_name
					profile_url
				}
				badge {
					id
					title
					image
				}
				xp {
					id
					name
				}
				subtitle {
					id
					title
				}
				tap_count
				token
				target_type
				target_id
			}
		}
	}`;

export const getNfcTag = /* GraphQL */ `
	query getNfcTagDetail($id: String) {
		getNfcTagDetail(id: $id) {
			success
			message
			data {
				id
				reel {
					id
					name
					thumbnail
				}
				course {
					id
					title
					thumbnail
				}
				challenge {
					id
					title
				}
				profile {
					id
					first_name
					last_name
					profile_url
				}
				badge {
					id
					title
					image
				}
				xp {
					id
					name
				}
				subtitle {
					id
					title
				}
				tap_count
				token
				target_type
				target_id
			}
		}
	}`;

export const getCohortGroupLeaveRequestQuery = /* GraphQL */ `
query getCohortGroupLeaveRequest($group_id: String!) {
    getCohortGroupLeaveRequest(group_id: $group_id) {
	data {
		id
		user_id
		group_id
		status
		createdAt
		updatedAt
		user {
			id
			first_name
			last_name
			email
			username
			profile_url
			agora_user_id
		}
	}
	message
	success
	}
}`;
export const getBranchDataQuery = /* GraphQL */`
    query getBranchIoMetaData($url: String!) {
        getBranchIoMetaData(url: $url) {
            data
            success
            message
        }
}`;
export const getForumsList = /* GraphQL */`
	query getForums($getForumsReq: GetForumsRequest) {
	getForums(getForumsReq: $getForumsReq) {
		data {
			course_id
			createdAt
			id
			is_favourite
			like_count
			liked
			post_description
			reply_count
			source
			title
			category
			user {
				profile_url
				last_name
				id
				first_name
				display_name
				about
			}
		}
		message
		success
	}
}`;

export const getGroupDetailsForAdminQuery = /* GraphQL */`
	query getGroupDetailsForAdmin($group_id: String!) {
		getGroupDetailsForAdmin(group_id: $group_id) {
		success
		message
		data {
			admin_only
			agora_channel_id
			allow_forum
			allow_member_leave
			avatar
			clearedAt
			createdAt
			type
			total_members
			name
			is_muted
			is_favourite
			invite_link
			id
			description
			creator {
				agora_user_id
				display_name
				first_name
				id
				is_blocked
				is_muted
				profile_url
				last_name
				role
				state
				user_id
				username
			}
		}
	}
}`;

export const generateForumImageUploadUrlQuery = /* GraphQL */ `
	query uploadForumImageSignURL($uploadForumImageSignURLReq: uploadForumImageSignURLRequest) {
		uploadForumImageSignURL(uploadForumImageSignURLReq: $uploadForumImageSignURLReq) {
			signedUrl
			file_path
			message
		}
	}
`;
export const getForumDetailByIdQuery = /* GraphQL */ `
    query getForumDetailById($getForumDetailByIdReq:GetForumDetailByIdRequest) {
      getForumDetailById(getForumDetailByIdReq: $getForumDetailByIdReq) {
        data {
          category
          course_id
          createdAt
          id
          post_description
          source
          title
          like_count
          reply_count
          liked
          course {
            id
            title
          }
          group{
            id
            name
          }
          replies {
            comment
            createdAt
            id
            is_liked
            like_count
            source
            user {
              about
              display_name
              first_name
              id
              last_name
              profile_url
            }
            user_id
          }
          user {
            about
            display_name
            first_name
            id
            last_name
            profile_url
          }
        }
        message
        success
      }
    }
`;

export const getUploadForumCommentImageSignUrl = /* GraphQL */ `
    query uploadForumReplyImageSignURL($uploadForumReplyImageSignURLReq: uploadForumImageSignURLRequest){
      uploadForumReplyImageSignURL(uploadForumReplyImageSignURLReq: $uploadForumReplyImageSignURLReq) {
        file_path
        message
        signedUrl
      }
    }
`;

export const getGroupReportsQuery = `
	query MyQuery ($getGroupReportsRequest: getGroupReportsRequest) {
	getGroupReports(
		getGroupReportsRequest: $getGroupReportsRequest
	) {
		message
		success
		page
		pageSize
		total
		data {
			id
			actor_id
			reason
			target_id
			type
			createdAt
			updatedAt
			user {
				about
				profile_url
				username
				notification
				longitude
				id
				first_name
				last_name
				display_name
				email
			}
		}
	}
}`
