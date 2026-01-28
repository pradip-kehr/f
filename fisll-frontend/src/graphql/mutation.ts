export const createTenant = /* GraphQL */ `
	mutation createTenant($tenantReq: tenantRequest) {
		createTenant(tenantReq: $tenantReq) {
			message
			success
		}
	}
`;
export const updateTenant = /* GraphQL */ `
	mutation UpdateTenant($tenantReq: tenantRequest) {
		updateTenant(tenantReq: $tenantReq) {
			message
			success
		}
	}
`;
export const deleteTenant = /* GraphQL */ `
	mutation deleteTenant($tenantId: String) {
		deleteTenant(tenantId: $tenantId) {
			message
			success
		}
	}
`;
export const restoreTenantMutation = /* GraphQL */ `
	mutation recoverTenant($tenantId: String) {
		recoverTenant(tenantId: $tenantId) {
			message
			success
		}
	}
`;

export const createRoleMutation = /* GraphQL */ `
	mutation createRole($roleReq: roleRequest) {
		createRole(roleReq: $roleReq) {
			message
			success
		}
	}
`;

export const updateRoleMutation = /* GraphQL */ `
	mutation updateRole($roleReq: roleRequest) {
		updateRole(roleReq: $roleReq) {
			message
			success
		}
	}
`;
export const deleteRoleMutation = /* GraphQL */ `
	mutation deleteRole($roleId: String) {
		deleteRole(roleId: $roleId) {
			message
			success
		}
	}
`;

export const createTenantStaff = /* GraphQL */ `
	mutation createTenantUser($tenantUserReq: tenantUserRequest) {
		createTenantUser(tenantUserReq: $tenantUserReq) {
			message
			success
		}
	}
`;
export const updateTenantStaff = /* GraphQL */ `
	mutation updateTenantUser($tenantUserReq: tenantUserRequest) {
		updateTenantUser(tenantUserReq: $tenantUserReq) {
			message
			success
		}
	}
`;
export const deleteTenantStaff = /* GraphQL */ `
	mutation deleteTenantUser($id: String) {
		deleteTenantUser(id: $id) {
			message
			success
		}
	}
`;
export const recoverTenantStaff = /* GraphQL */ `
	mutation recoverTenantUser($id: String) {
		recoverTenantUser(id: $id) {
			message
			success
		}
	}
`;

export const getS3UploadUrlForProfile = /* GraphQL */ `
	mutation uploadUserProfileImage($uploadUserProfileImageReq: uploadUserProfileImageReq) {
		uploadUserProfileImage(uploadUserProfileImageReq: $uploadUserProfileImageReq) {
			signedUrl
			file_path
		}
	}
`;
export const saveReelData = /* GraphQL */ `
	mutation createReel($createReelReq: CreateReelReq) {
		createReel(createReelReq: $createReelReq) {
			message
			success
		}
	}
`;
export const updateReelData = /* GraphQL */ `
	mutation updateReelData($updateReelReq: UpdateReelReq) {
		updateReelData(updateReelReq: $updateReelReq) {
			message
			success
		}
	}
`;
export const deleteReelData = /* GraphQL */ `
	mutation deleteReelData($id: String!) {
		deleteReelData(id: $id) {
			message
			success
		}
	}
`;

export const deleteCommentData = /* GraphQL */ `
	mutation deleteComment($deleteCommentReq: DeleteCommentReq) {
		deleteComment(deleteCommentReq: $deleteCommentReq) {
			message
			success
		}
	}
`;
export const createCourseMutation = /* GraphQL */ `
	mutation createCourse($createCourseReq: createCourseRequest) {
		createCourse(createCourseReq: $createCourseReq) {
			message
			success
		}
	}
`;
export const generateCourseThumbnailUploadUrl = /* GraphQL */ `
	mutation uploadCourseImages($uploadCourseImageReq: uploadCourseImageReqest!) {
		uploadCourseImages(uploadCourseImageReq: $uploadCourseImageReq) {
			signedUrl
			file_path
		}
	}
`;

export const deleteCourseMutation = /* GraphQL */ `
	mutation deleteCourse($id: String!) {
		deleteCourse(id: $id) {
			message
			success
		}
	}
`;

export const createCourseModuleMutation = /* GraphQL */ `
	mutation createCourseModule($courseModule: CreateCourseModuleRequest) {
		createCourseModule(courseModule: $courseModule) {
			message
			success
		}
	}
`;
export const updateCourseModuleMutation = /* GraphQL */ `
	mutation updateCourseModule($courseModule: UpdateCourseModuleRequest) {
		updateCourseModule(courseModule: $courseModule) {
			message
			success
		}
	}
`;
export const deleteCourseModuleMutation = /* GraphQL */ `
	mutation deleteCourseModule($id: String!) {
		deleteCourseModule(id: $id) {
			message
			success
		}
	}
`;
export const createSectionMutation = /* GraphQL */ `
	mutation createModuleSection($moduleSection: CreateModuleSectionRequest) {
		createModuleSection(moduleSection: $moduleSection) {
			message
			success
		}
	}
`;
export const updateSectionMutation = /* GraphQL */ `
	mutation updateModuleSection($moduleSection: UpdateModuleSectionRequest) {
		updateModuleSection(moduleSection: $moduleSection) {
			message
			success
		}
	}
`;
export const deleteSectionMutation = /* GraphQL */ `
	mutation deleteModuleSection($id: String!) {
		deleteModuleSection(id: $id) {
			message
			success
		}
	}
`;
export const createChallengeMutation = /* GraphQL */ `
	mutation createChallenge($createChallengeReq: CreateChallengeRequest) {
		createChallenge(createChallengeReq: $createChallengeReq) {
			success
			message
			data {
				course_id
				createdAt
				description
				id
				instructions
				status
				title
				updatedAt
				xp
				tags
			}
		}
	}
`;
export const updateRequiredCourses = /* GraphQL */ `
	mutation updateRequiredCoursesAdmin($updateRequiredCoursesAdminReq: [UpdateRequiredCoursesAdminRequest]) {
		updateRequiredCoursesAdmin(updateRequiredCoursesAdminReq: $updateRequiredCoursesAdminReq) {
			success
			message
		}
	}
`;

export const updateCourseSectionProgress = /* GraphQL */ `
	mutation updateSectionProgress($sectionProgressReq: sectionProgressRequest) {
		updateSectionProgress(sectionProgressReq: $sectionProgressReq) {
			data {
				createdAt
				earned_xp
				updatedAt
			}
			message
			success
		}
	}
`;

export const sendNotificationForCourseMeeting = /* GraphQL */ `
	mutation sendNotificationForCourseMeeting($id: String!, $section_id: String!) {
		sendNotificationForCourseMeeting(id: $id, section_id: $section_id) {
			message
			success
		}
	}
`;
export const approveCourseTaskMutation = /* GraphQL */ `
	mutation approveCourseTask($approveCourseTaskReq: ApproveCourseTaskReq) {
		approveCourseTask(approveCourseTaskReq: $approveCourseTaskReq) {
			message
			success
		}
	}
`;
export const uploadCourseIntroVideoMutation = /* GraphQL */ `
	mutation uploadCourseIntroVideo($uploadCourseVideoReq: UploadCourseVideoReq) {
		uploadCourseIntroVideo(uploadCourseVideoReq: $uploadCourseVideoReq) {
			file_path
			signedUrl
		}
	}
`;

export const updateReelChallengeMutation = /* GraphQL */ `
	mutation updateReelChallenge($updateReelChallengeReq: UpdateReelChallengeReq) {
		updateReelChallenge(updateReelChallengeReq: $updateReelChallengeReq) {
			message
			success
		}
	}
`;

export const updateChallengeMutation = /* GraphQL */ `
	mutation updateChallenge($createChallengeReq: UpdateChallengeRequest) {
		updateChallenge(createChallengeReq: $createChallengeReq) {
			message
			success
		}
	}
`;

export const changeChallengeReelStatusMutation = /* GraphQL */ `
	mutation changeChallengeReelStatus($changeChallengeReelStatusReq: changeChallengeReelStatusRequest) {
		changeChallengeReelStatus(changeChallengeReelStatusReq: $changeChallengeReelStatusReq) {
			message
			success
		}
	}
`;

export const getChallengeIntroUploadUrlQuery = /* GraphQL */ `
	mutation uploadChallengeIntroVideo($uploadChallengeIntroVideoReq: UploadChallengeIntroVideoReq) {
		uploadChallengeIntroVideo(uploadChallengeIntroVideoReq: $uploadChallengeIntroVideoReq) {
			file_path
			signedUrl
		}
	}
`;
export const deleteChallengeMutation = /* GraphQL */ `
	mutation deleteChallenge($id: String!) {
		deleteChallenge(id: $id) {
			message
			success
		}
	}
`;

export const createLevelMutation = /* GraphQL */ `
	mutation addSystemSettingsLevel($addSystemSettingsLevelRequest: addSystemSettingsLevelRequest) {
		addSystemSettingsLevel(addSystemSettingsLevelRequest: $addSystemSettingsLevelRequest) {
			message
			success
		}
	}
`;
export const updateLevelMutation = /* GraphQL */ `
	mutation updateSystemSettingsLevels($updateSystemSettingsLevelRequest: updateSystemSettingsLevelRequest) {
		updateSystemSettingsLevels(updateSystemSettingsLevelRequest: $updateSystemSettingsLevelRequest) {
			message
			success
		}
	}
`;
export const deleteLevelMutation = /* GraphQL */ `
	mutation deleteSystemSettingsLevels($id: String!, $type: String!) {
		deleteSystemSettingsLevels(id: $id, type: $type) {
			message
			success
		}
	}
`;

export const addSystemSettingsLevelMutation = /* GraphQL */ `
	mutation AddNotificationRules($notificationRuleReq: notificationRuleRequest) {
		AddNotificationRules(notificationRuleReq: $notificationRuleReq) {
			message
			success
		}
	}
`;

export const generateUploadBadgeUrlMutation = /* GraphQL */ `
	mutation uploadSystemSettingsImages($upaloadBageImageRequest:upaloadBageImageRequest) {
		uploadSystemSettingsImages(upaloadBageImageRequest:$upaloadBageImageRequest) {
			file_path
			signedUrl
		}
	}
`;

export const createCategoryMutation = /* GraphQL */ `
	mutation createCategory($createCategoryReq: createCategoryRequest) {
		createCategory(createCategoryReq: $createCategoryReq) {
			success
			message
			data {
				id
				title
				description
			}
		}
	}
`;

export const updateCategoryMutation = /* GraphQL */ `
	mutation updateCategory($updateCategoryReq: updateCategoryRequest) {
		updateCategory(updateCategoryReq: $updateCategoryReq) {
			success
			message
		}
	}
`;

export const addUserSandBoxMutation = /* GraphQL */ `
	mutation addUserSandBox($addUserSandBoxReq: AddUserSandBoxRequest) {
		addUserSandBox(addUserSandBoxReq: $addUserSandBoxReq) {
			message
			success
		}
	}
`;

export const storeCourseModuleReviewMutation = /* GraphQL */ `
	mutation storeCourseModuleReview($courseModuleReview: SaveCourseModuleReviewType) {
		storeCourseModuleReview(courseModuleReview: $courseModuleReview) {
			message
			success
		}
	}
`;

export const deleteCourseModuleReviewMutation = /* GraphQL */ `
	mutation deleteCourseModuleReviewByAdmin($id:String!) {
		deleteCourseModuleReviewByAdmin(id:$id) {
			message
			success
		}
	}
`;

export const generateCohortAvatarUploadUrlMutation = /* GraphQL */ `
	mutation uploadGroupProfileImage($uploadGroupImageReq:uploadGroupImageReq) {
		uploadGroupProfileImage(uploadGroupImageReq:$uploadGroupImageReq) {
			signedUrl
			file_path
		}
	}
`;

export const createGroupMutation = /* GraphQL */ `
	mutation createCohortGroup($createGroupRequests: createGroupRequests) {
		createCohortGroup(createGroupRequests: $createGroupRequests) {
			message
			success
			data {
				id
				name
				description
				avatar
				created_by
				total_members
				agora_channel_id
			}
		}
	}`;

export const updateGroupMutation = /* GraphQL */ `
	mutation updateGroup($updateGroupRequest: updateGroupRequest) {
		updateGroup(updateGroupRequest: $updateGroupRequest) {
			message
			success
			data {
				id
				name
				description
				avatar
				created_by
				total_members
				agora_channel_id
			}
		}
	}`;

export const addGroupMembersMutation = /* GraphQL */ `
	mutation addGroupMembers($addRemoveGroupMemberRequest: addRemoveGroupMemberRequest) {
		addGroupMembers(addRemoveGroupMemberRequest: $addRemoveGroupMemberRequest) {
			message
			success
		}
	}`;
export const removeGroupMembersMutation = /* GraphQL */ `
	mutation removeGroupMembers($addRemoveGroupMemberRequest: addRemoveGroupMemberRequest) {
		removeGroupMembers(addRemoveGroupMemberRequest: $addRemoveGroupMemberRequest) {
			message
			success
		}
	}`;

export const sendNotificationMutation = /* GraphQL */ `
    mutation sendNotificationToUserOrGroup($sendNotificationToUserOrGroupRequest: sendNotificationToUserOrGroupRequest) {
      sendNotificationToUserOrGroup(sendNotificationToUserOrGroupRequest: $sendNotificationToUserOrGroupRequest) {
        message
        success
      }
    }
`;

export const createNfcTag = /* GraphQL */ `
	mutation createNfcTag($nfcTagRequest: nfcTagRequest) {
		createNfcTag(nfcTagRequest: $nfcTagRequest) {
		  message
		  success
		}
	}
`;

export const updateNfcTag = /* GraphQL */ `
	mutation updateNfcTag($nfcTagRequest: nfcTagRequest) {
		updateNfcTag(nfcTagRequest: $nfcTagRequest) {
			message
			success
		}
	}
`;

export const deleteNfcTag = /* GraphQL */ `
	mutation deleteNfcTag($ids: [String!]) {
		deleteNfcTag(ids: $ids) {
			message
			success
		}
	}
`;

export const validateNfcTag = /* GraphQL */ `
	mutation validateNfcTag($validateNfcTagRequest: validateNfcTagRequest) {
		validateNfcTag(validateNfcTagRequest: $validateNfcTagRequest) {
			message
			success
			link
		}
	}
`;

export const updateGroupLeaveRequestMutation = /* GraphQL */ `
mutation leaveRequestApprovedReject($leaveGroupRequest: leaveGroupRequest){
	leaveRequestApprovedReject(leaveGroupRequest: $leaveGroupRequest){
		message
		success
	}
}`;

export const likeForumMutation = /* GraphQL */ `
    mutation createForumLike($createForumLikeReq:CreateForumLikeRequest) {
      createForumLike(createForumLikeReq:$createForumLikeReq) {
        message
        success
      }
    }
`;

export const createForumCommentMutation = /* GraphQL */ `
    mutation MyMutation($createForumReplyReq:CreateForumReplyRequest) {
      createForumReply(createForumReplyReq: $createForumReplyReq) {
        message
        success
      }
    }
`;


export const likeForumCommentMutation = /* GraphQL */ `
    mutation createForumReplyLike($createForumReplyLikeReq:CreateForumReplyLikeRequest) {
      createForumReplyLike(createForumReplyLikeReq: $createForumReplyLikeReq) {
        message
        success
      }
    }
`;
export const createGroupForumMutation = /* GraphQL */ `
	mutation createForum($createForumReq: CreateForumRequest) {
		createForum(createForumReq: $createForumReq) {
			message
			success		
		}
	}`;
export const updateGroupForumMutation = /* GraphQL */ `
	mutation updateForum($updateForumReq: UpdateForumRequest) {
		updateForum(updateForumReq: $updateForumReq) {
			message
			success		
		}
	}`;

export const deleteGroupForumMutation = /* GraphQL */ `
mutation deleteForum($forumId: String!) {
  deleteForum(forumId: $forumId) {
    message
    success
  }
}`
