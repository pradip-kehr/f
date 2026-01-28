import axios from "axios";
import { toast } from "react-toastify";
import { useMutation, useQuery } from "@tanstack/react-query";
import { getFileExtension } from "@thirteen-13/string-utility";
import { generateUploadCourseDocLinkQuery, getCourseById, getCourseCategories, getCourseModuleByIdQuery, getCourseModuleQuery, getCourseModuleReviewsQuery, getCourses, getCourseSubscribers, getInCompletedCoursesUserQuery, getModuleSectionsQuery, getRequiredCourses, getSectionWithModuleAndCourse, getUserWithSectionTaskQuery } from "@/graphql/queries";
import { apiClient, getMimeType, REFETCH_INTERVAL_MEDIUM, REFETCH_INTERVAL_SHORT } from "@/util";
import { CourseDataType, GetCategoryListResponse, GetCoursesResponse, GetCoursesReq, GetCourseModuleResponse, CourseModuleDataType, GetModuleSectionResponse, ModuleSectionDataType, CreateModuleSectionReq, CourseSUbscriberUserType, UserWithSectionTask, SectionDataTypeRes, CourseSubscribersDataType, CourseModuleReviewDataType, } from "./types";
import { approveCourseTaskMutation, createCourseModuleMutation, createCourseMutation, createSectionMutation, deleteCourseModuleMutation, deleteCourseModuleReviewMutation, deleteCourseMutation, deleteSectionMutation, generateCourseThumbnailUploadUrl, sendNotificationForCourseMeeting, storeCourseModuleReviewMutation, updateCourseModuleMutation, updateCourseSectionProgress, updateRequiredCourses, updateSectionMutation, uploadCourseIntroVideoMutation } from "@/graphql/mutation";
import { queryClient } from "@/hooks/queryClient";

export const useGetCourseList = ({ page, limit, search, category, status, onSuccess }: GetCoursesReq) => useQuery({
    queryKey: ["useGetCourseList", { page, limit, category, search, status }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getCourses,
            variables: {
                getCourseAdminReq: {
                    category: category == "all" ? "" : category,
                    page,
                    pageSize: limit,
                    search,
                    status: status == "all" ? "" : status
                }
            }
        }) as { data: { getAllCourses: GetCoursesResponse } };
        if (res?.data?.getAllCourses?.data) {
            onSuccess?.(res?.data?.getAllCourses?.data);
            return res?.data?.getAllCourses;
        }
        onSuccess?.([]);
        return {
            data: [] as CourseDataType[],
            message: "failed to fetch Games",
            success: false,
            page: page,
            pageSize: limit,
            total: 0,
            course_stats: undefined
        };
    },
    retry: 1,
    staleTime: REFETCH_INTERVAL_MEDIUM
})

export const useGenerateCourseUploadUrl = (onSuccess?: ({ file_path }: { file_path: string }) => void) => useMutation({
    mutationKey: ["useGenerateCourseUploadUrl"],
    mutationFn: async ({ content_type, file_type, hash }: { content_type?: string, file_type?: string, hash?: string }) => {
        const res = await apiClient.graphql({
            query: generateUploadCourseDocLinkQuery,
            variables: {
                uploadDocSignArgs: {
                    file_type,
                    content_type,
                    hash: hash
                }
            }
        }) as { data: { generateUploadDocumentSignedUrl: { file_path: string, signedUrl: string, message: string } } }

        if (!res?.data?.generateUploadDocumentSignedUrl?.signedUrl || res?.data?.generateUploadDocumentSignedUrl?.file_path === "") {
            toast.error("Failed to process the file. please upload again")
            return undefined;
        }
        return res.data?.generateUploadDocumentSignedUrl
    },
    onSuccess: (data) => {
        onSuccess?.({ file_path: data?.file_path || "" });
    },
    onError: (error) => {
        console.error(error)
        toast.error("Failed to process the file. please upload again")
    }
})

export const useGenerateCourseThumbnailUploadUrl = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useGenerateCourseThumbnailUploadUrl"],
    mutationFn: async ({ file_type, hash }: { file_type: string, hash: string }) => {
        const res = await apiClient.graphql({
            query: generateCourseThumbnailUploadUrl,
            variables: {
                uploadCourseImageReq: {
                    file_extension: getMimeType(file_type),
                    hash: hash
                }
            }
        }) as { data: { uploadCourseImages: { file_path: string, signedUrl: string, } } }

        if (!res?.data?.uploadCourseImages?.signedUrl) {
            toast.error("Failed to process the image. please upload again")
            return undefined;
        }
        return res.data?.uploadCourseImages
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        console.error(error)
        toast.error("Failed to process the doc. please upload again")
    }
})

export const useUploadThumbnail = (onSuccess?: () => void) => {
    return useMutation({
        mutationKey: ["useUploadThumbnail"],
        mutationFn: async ({ uploadUrl, file, hash }: { uploadUrl: string, file: File, hash: string }) => {
            await axios.put(uploadUrl, file, {
                headers: {
                    "Content-Type": `image/${getMimeType(getFileExtension(file.name))}`,
                    "Content-MD5": hash
                }
            })
        },
        onSuccess: () => {
            onSuccess?.();
        },
        onError: (error) => {
            console.log(error, "upload Thumbnail Error")
            toast.error(error?.message || "Failed to update thumbnail. Please try again.");
        }
    })
}

export const useCreateCourse = ({ onSuccess }: { onSuccess?: () => void }) => useMutation({
    mutationKey: ["useCreateCourse"],
    mutationFn: async (newCourse: Partial<CourseDataType>) => {
        const res = await apiClient.graphql({
            query: createCourseMutation,
            variables: {
                createCourseReq: newCourse
            }
        }) as { data: { createCourse: { success: boolean, message: string } } }
        if (res?.data?.createCourse?.success) {
            queryClient.invalidateQueries({ queryKey: ["useGetCourseList"] })
            toast.success(`${newCourse?.id ? "Game updated" : "Game created"} successfully!`)
            if (newCourse?.id) {
                queryClient.invalidateQueries({ queryKey: ["useGetCourseById", { id: newCourse?.id }] })
            }
        } else {
            throw new Error(res?.data?.createCourse?.message || "Failed to save game details.")
        }
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        toast.error(error?.message || "Failed to save game details. Please try again.");
    },
})

export const useGetCourseById = (id: string) => useQuery({
    queryKey: ["useGetCourseById", { id }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getCourseById,
            variables: {
                id
            }
        }) as { data: { getCourseById: { data: CourseDataType, message: string, success: boolean } } };
        if (res?.data?.getCourseById?.data) {
            return res?.data?.getCourseById;
        }
        return {
            data: {} as CourseDataType,
            message: "failed to fetch Games",
            success: false,
        };
    },
    enabled: !!id,
    staleTime: REFETCH_INTERVAL_SHORT
})

export const useDeleteCourse = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useDeleteCourse"],
    mutationFn: async (id: string) => {
        const res = await apiClient.graphql({
            query: deleteCourseMutation,
            variables: {
                id
            }
        }) as { data: { deleteCourse: { success: boolean, message: string } } }
        if (res?.data?.deleteCourse?.success) {
            queryClient.invalidateQueries({ queryKey: ["useGetCourseList"] })
            toast.success("Game deleted successfully!")
        } else {
            throw new Error(res?.data?.deleteCourse?.message || "Failed to delete game. Please try again.")
        }
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        toast.error(error?.message || "Failed to delete game. Please try again.");
    },
});

export const useGetCourseCategories = () =>
    useQuery({
        queryKey: ["useGetCourseCategories"],
        queryFn: async () => {
            const res = await apiClient.graphql({
                query: getCourseCategories,
            }) as { data: { getCategoryList: GetCategoryListResponse } };

            if (res?.data?.getCategoryList?.data) {
                return res.data.getCategoryList;
            }

            return {
                data: [],
                message: "Failed to fetch game categories",
                success: false
            };
        },
        retry: 1,
        staleTime: 9999999
    });

export const useGetCourseModule = ({ course_id, page, pageSize, search }: { course_id: string, page: number, pageSize: number, search: string }) => useQuery({
    queryKey: ["useGetCourseModule", { course_id }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getCourseModuleQuery,
            variables: {
                getCourseModules: {
                    course_id,
                    page: page,
                    pageSize: pageSize,
                    search: search,
                }
            }
        }) as { data: { getCourseModules: GetCourseModuleResponse } };
        if (res?.data?.getCourseModules?.data) {
            return res?.data?.getCourseModules;
        }
        return {
            data: [] as CourseModuleDataType[],
            message: "failed to fetch Games",
            success: false,
            total: 0,
            page: page,
            pageSize: pageSize,
        };
    },
    enabled: !!course_id,
    staleTime: REFETCH_INTERVAL_SHORT
})

export const useCreateCourseModule = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useCreateCourseModule"],
    mutationFn: async (newCourseModule: Partial<CourseModuleDataType>) => {
        const res = await apiClient.graphql({
            query: createCourseModuleMutation,
            variables: {
                courseModule: newCourseModule
            }
        }) as { data: { createCourseModule: { success: boolean, message: string } } }
        if (res?.data?.createCourseModule?.success) {
            queryClient.invalidateQueries({ queryKey: ["useGetCourseModule"] })
            toast.success(`${newCourseModule.title} created successfully!`)
        } else {
            throw new Error(res?.data?.createCourseModule?.message || "Failed to save game module details.")
        }
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        toast.error(error?.message || "Failed to save game module details. Please try again.");
    },
});

export const useUpdateCourseModule = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useUpdateCourseModule"],
    mutationFn: async (newCourseModule: Partial<CourseModuleDataType>) => {
        const res = await apiClient.graphql({
            query: updateCourseModuleMutation,
            variables: {
                courseModule: newCourseModule
            }
        }) as { data: { updateCourseModule: { success: boolean, message: string } } }
        if (res?.data?.updateCourseModule?.success) {
            queryClient.invalidateQueries({ queryKey: ["useGetCourseModule"] })
            toast.success(`${newCourseModule.title} updated successfully!`)
        } else {
            throw new Error(res?.data?.updateCourseModule?.message || "Failed to save game module details.")
        }
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        toast.error(error?.message || "Failed to save game module details. Please try again.");
    },
});

export const useDeleteCourseModule = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useDeleteCourseModule"],
    mutationFn: async (id: string) => {
        const res = await apiClient.graphql({
            query: deleteCourseModuleMutation,
            variables: {
                id
            }
        }) as { data: { deleteCourseModule: { success: boolean, message: string } } }
        if (res?.data?.deleteCourseModule?.success) {
            queryClient.invalidateQueries({ queryKey: ["useGetCourseModule"] })
            toast.success("Module deleted successfully!")
        } else {
            throw new Error(res?.data?.deleteCourseModule?.message || "Failed to delete module.")
        }
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        toast.error(error?.message || "Failed to delete module. Please try again.");
    },
});

export const useGetModuleSections = ({ module_id, page, pageSize, search }: { module_id: string; page: number; pageSize: number; search: string }) => useQuery({
    queryKey: ["useGetModuleSections", { module_id }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getModuleSectionsQuery,
            variables: {
                getModuleSections: {
                    module_id,
                    page: page,
                    pageSize: pageSize,
                    search: search,
                }
            }
        }) as { data: { getModuleSections: GetModuleSectionResponse } };
        if (res?.data?.getModuleSections?.data) {
            return res?.data?.getModuleSections;
        }
        return {
            data: [] as ModuleSectionDataType[],
            message: "failed to fetch Module Sections",
            success: false,
            page: page,
            pageSize: pageSize,
        };
    },
    enabled: !!module_id,
    staleTime: REFETCH_INTERVAL_MEDIUM
})

export const useCreateSection = ({ onSuccess, course_id }: { onSuccess?: () => void, course_id: string }) => useMutation({
    mutationKey: ["useCreateSection"],
    mutationFn: async (newSection: Partial<CreateModuleSectionReq>) => {
        const res = await apiClient.graphql({
            query: createSectionMutation,
            variables: {
                moduleSection: newSection
            }
        }) as { data: { createModuleSection: { success: boolean, message: string } } }
        if (res?.data?.createModuleSection?.success) {
            queryClient.invalidateQueries({ queryKey: ["useGetCourseModule", { course_id }] })
            toast.success(`${newSection?.id ? "Section updated" : "Section created"} successfully!`)
            // if (newSection?.id) {
            //     queryClient.invalidateQueries({ queryKey: ["", { id: newSection?.id }] })
            // }
            return res.data?.createModuleSection;
        } else {
            throw new Error(res?.data?.createModuleSection?.message || "Failed to save section details.")
        }
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        toast.error(error?.message || "Failed to save section details. Please try again.");
    },
})

export const useUpdateSection = ({ onSuccess, course_id }: { onSuccess?: () => void, course_id: string }) => useMutation({
    mutationKey: ["useUpdateSection"],
    mutationFn: async (newSection: Partial<CreateModuleSectionReq>) => {
        const res = await apiClient.graphql({
            query: updateSectionMutation,
            variables: {
                moduleSection: newSection
            }
        }) as { data: { updateModuleSection: { message: string, success: string } } }
        if (res?.data?.updateModuleSection?.success) {
            queryClient.invalidateQueries({ queryKey: ["useGetCourseModule", { course_id }] })
            queryClient.invalidateQueries({ queryKey: ["useGetQuestionnaire", { section_id: newSection?.id }] })
            queryClient.invalidateQueries({ queryKey: ["useGetSectionDetails", { course_id, section_id: newSection?.id }] })
            queryClient.invalidateQueries({ queryKey: ["getTaskSections",] })
            toast.success(`${newSection?.id ? "Section updated" : "Section created"} successfully!`)
        } else {
            throw new Error(res?.data?.updateModuleSection?.message || "Failed to save section details.")
        }
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        toast.error(error?.message || "Failed to save section details. Please try again.");
    },
});

export const useDeleteSection = ({ onSuccess, course_id }: { onSuccess?: () => void, course_id: string }) => useMutation({
    mutationKey: ["useDeleteSection"],
    mutationFn: async (id: string) => {
        const res = await apiClient.graphql({
            query: deleteSectionMutation,
            variables: {
                id
            }
        }) as { data: { deleteModuleSection: { message: string, success: string } } }
        if (res?.data?.deleteModuleSection?.success) {
            queryClient.invalidateQueries({ queryKey: ["useGetCourseModule", { course_id }] })
            toast.success("Section deleted successfully!")
        } else {
            throw new Error(res?.data?.deleteModuleSection?.message || "Failed to delete section.")
        }
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        toast.error(error?.message || "Failed to delete section. Please try again.");
    },
});

export const useUploadCourseContent = (onSuccess?: () => void) => {
    return useMutation({
        mutationKey: ["useUploadCourseContent"],
        mutationFn: async ({ uploadUrl, file }: { uploadUrl: string, file: File }) => {
            await axios.put(uploadUrl, file, {
                headers: {
                    "Content-Type": file.type
                }
            })
        },
        onSuccess: () => {
            onSuccess?.();
        },
        onError: (error) => {
            console.log(error, "upload Thumbnail Error")
            toast.error(error?.message || "Failed to update thumbnail. Please try again.");
        }
    })
}

export const useUpdateRequiredCourses = ({ onSuccess }: { onSuccess?: () => void }) => useMutation({
    mutationKey: ["useUpdateRequiredCourses"],
    mutationFn: async (newSection: { id?: string; level?: string, required_order?: number, parent_id?: string }[]) => {
        const res = await apiClient.graphql({
            query: updateRequiredCourses,
            variables: {
                updateRequiredCoursesAdminReq: newSection
            }
        }) as { data: { updateRequiredCoursesAdmin: { success: boolean, message: string } } }
        if (res?.data?.updateRequiredCoursesAdmin?.success) {
            queryClient.invalidateQueries({ queryKey: ["useGetRequiredCourses"] })
            toast.success(`Required games updated successfully!`)
        } else {
            throw new Error("Failed to update required games.")
        }
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        toast.error(error?.message || "Failed to update required games. Please try again.");
    },
});

export const useGetRequiredCourses = () => useQuery({
    queryKey: ["useGetRequiredCourses"],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getRequiredCourses,
        }) as { data: { getRequiredCoursesAdmin: { data: Partial<CourseDataType>[], message: string, success: boolean } } };
        if (res?.data?.getRequiredCoursesAdmin?.data) {
            return res?.data?.getRequiredCoursesAdmin;
        }
        return {
            data: [] as CourseDataType[],
            message: "failed to fetch Games",
            success: false,

        };
    },
    retry: 1,
    staleTime: REFETCH_INTERVAL_MEDIUM
})

export const useGetInCompletedCoursesUser = ({ id, section_id }: { id?: string, section_id?: string }) => useQuery({
    queryKey: ["useGetInCompletedCoursesUser", { id, section_id }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getInCompletedCoursesUserQuery,
            variables: {
                id,
                section_id,
            }
        }) as { data: { getInCompleteCourseUsers: { data: CourseSUbscriberUserType[], message: string, success: boolean } } };
        if (res?.data?.getInCompleteCourseUsers?.data) {
            return res?.data?.getInCompleteCourseUsers;
        }
        return {
            data: [] as CourseSUbscriberUserType[],
            message: "failed to fetch Games",
            success: false,

        };
    },
    retry: 1,
    enabled: !!id && !!section_id,
    // staleTime: REFETCH_INTERVAL_MEDIUM
});

export const useUpdateCourseSectionProgress = ({ onSuccess }: { onSuccess?: (user_id: string) => void }) => useMutation({
    mutationKey: ["useUpdateCourseSectionProgress"],
    mutationFn: async ({ progress, section_id, user_id }: { progress: number, section_id: string, user_id: string }) => {
        const res = await apiClient.graphql({
            query: updateCourseSectionProgress,
            variables: {
                sectionProgressReq: {
                    user_id,
                    progress,
                    section_id,
                }
            }
        }) as { data: { updateSectionProgress: { data: { createdAt: string, earned_xp: number, updatedAt: string }, message: string, success: boolean } } };
        if (res?.data?.updateSectionProgress?.success) {
            onSuccess?.(user_id);
            return res?.data?.updateSectionProgress;
        }
        throw new Error("Failed to update user attended. Please try again.");
    },
    retry: 1,
    onError: (error) => {
        toast.error(error?.message || "Failed to update user attended. Please try again.");
    },
    onSuccess: () => {
        toast.success("User attended updated successfully!", { toastId: "unique" });
    },
});

export const useSendNotificationForCourseMeeting = ({ onSuccess }: { onSuccess?: () => void }) => useMutation({
    mutationKey: ["useSendNotificationForCourseMeeting"],
    mutationFn: async ({ id, section_id }: { id: string, section_id: string }) => {
        const res = await apiClient.graphql({
            query: sendNotificationForCourseMeeting,
            variables: {
                id,
                section_id,
            }
        }) as { data: { sendNotificationForCourseMeeting: { message: string, success: boolean } } };
        if (res?.data?.sendNotificationForCourseMeeting?.success) {
            onSuccess?.();

            return res?.data?.sendNotificationForCourseMeeting;
        }
        throw new Error("Failed to send notification. Please try again.");
    },
    retry: 1,
    onError: (error) => {
        toast.error(error?.message || "Failed to send notification. Please try again.");
    },
    onSuccess: () => {
        toast.success("Notification sent successfully!", { toastId: "unique" });
    },
});

export const useGetUserWithSectionTask = ({ page, pageSize, search, status, section_id }: { page: number, pageSize: number, search: string, status: string, section_id: string }) => useQuery({
    queryKey: ["useGetUserWithSectionTask", { page, pageSize, search, status, section_id }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getUserWithSectionTaskQuery,
            variables: {
                sectionTasksDataRequest: {
                    page,
                    pageSize,
                    search,
                    status,
                    section_id
                }
            }
        }) as { data: { getUserWithSectionTask: { data: UserWithSectionTask[], message: string, success: boolean, total: number, page: number, pageSize: number } } };
        if (res?.data?.getUserWithSectionTask?.data) {
            return res?.data?.getUserWithSectionTask;
        }
        return {
            data: [] as UserWithSectionTask[],
            message: "failed to fetch Games",
            success: false,
            total: 0,
            page: page,
            pageSize: pageSize,

        };
    },
    retry: 1,
    staleTime: REFETCH_INTERVAL_MEDIUM
});

export const useGetSectionDetails = ({ course_id, section_id }: { course_id: string, section_id: string }) => useQuery({
    queryKey: ["useGetSectionDetails", { course_id, section_id }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getSectionWithModuleAndCourse,
            variables: {
                courseId: course_id,
                section_id: section_id
            }
        }) as {
            data: {
                getSectionWithModuleAndCourseData: {
                    data: SectionDataTypeRes, message: string, success: boolean,
                    in_review_tasks_count: number;
                    rejected_tasks_count: number;
                    approved_tasks_count: number;
                }
            }
        };
        if (res?.data?.getSectionWithModuleAndCourseData?.data) {
            return res?.data?.getSectionWithModuleAndCourseData;
        }
        return {
            data: {} as SectionDataTypeRes,
            message: "failed to fetch Games",
            success: false,
            in_review_tasks_count: 0,
            rejected_tasks_count: 0,
            approved_tasks_count: 0,
        };
    },
    retry: 1,
    enabled: !!course_id && !!section_id,
    staleTime: REFETCH_INTERVAL_MEDIUM
});

export const useApproveCourseTaskMutation = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useApproveCourseTaskMutation"],
    mutationFn: async ({ user_id, section_id, task_id, status, comment }: { user_id: string, section_id: string, task_id?: string, status?: string, comment?: string }) => {
        const res = await apiClient.graphql({
            query: approveCourseTaskMutation,
            variables: {
                approveCourseTaskReq: {
                    user_id,
                    section_id,
                    task_id,
                    status,
                    comment,
                }
            }
        }) as { data: { approveCourseTask: { message: string, success: boolean } } };
        if (res?.data?.approveCourseTask?.success) {
            queryClient.invalidateQueries({ queryKey: ["useGetUserWithSectionTask", { section_id }] })
            toast.success(`Task ${status} successfully!`, { toastId: "unique" });
            return res?.data?.approveCourseTask;
        }
        throw new Error(res?.data?.approveCourseTask?.message || "Failed to update task status. Please try again.");
    },
    retry: 1,
    onError: (error) => {
        toast.error(error?.message || `Failed to update task status. Please try again.`);
    },
    onSuccess: () => {
        onSuccess?.();
    },
});

export const useUploadCourseIntroVideo = (onSuccess?: ({ file_path }: { file_path: string }) => void) => useMutation({
    mutationKey: ["useUploadCourseIntroVideo"],
    mutationFn: async ({ file_type, hash }: { content_type?: string, file_type?: string, hash?: string }) => {
        const res = await apiClient.graphql({
            query: uploadCourseIntroVideoMutation,
            variables: {
                uploadCourseVideoReq: {
                    file_extension: file_type,
                    hash: hash
                }
            }
        }) as { data: { uploadCourseIntroVideo: { file_path: string, signedUrl: string, message: string } } }

        if (!res?.data?.uploadCourseIntroVideo?.signedUrl || res?.data?.uploadCourseIntroVideo?.file_path === "") {
            toast.error("Failed to process the the video. please upload again")
            return undefined;
        }
        return res.data?.uploadCourseIntroVideo
    },
    onSuccess: (data) => {
        onSuccess?.({ file_path: data?.file_path || "" });
    },
    onError: (error) => {
        console.error(error)
        toast.error("Failed to process the video. please upload again")
    }
})
export const useGetCourseSubscribers = ({ page, pageSize, search, course_id }: { page: number, pageSize: number, search: string, course_id: string }) => useQuery({
    queryKey: ["useGetCourseSubscribers", { page, pageSize, search, course_id }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getCourseSubscribers,
            variables: {
                getCourseSubscribersReq: {
                    page: page,
                    pageSize,
                    search: search,
                    course_id: course_id

                }
            }
        }) as { data: { getCourseSubscribers: { data: CourseSubscribersDataType[], message: string, success: boolean, total: number, page: number, pageSize: number } } };
        if (res?.data?.getCourseSubscribers?.data) {
            return res?.data?.getCourseSubscribers;
        }
        return {
            data: [] as CourseSubscribersDataType[],
            message: "failed to fetch Games",
            success: false,
            page: page,
            pageSize: pageSize,
            total: 0,
        };
    },
    enabled: !!course_id,
    retry: 1,
    staleTime: REFETCH_INTERVAL_MEDIUM
});

export const useGetCourseModuleById = (id: string) => useQuery({
    queryKey: ["getCourseModuleById", { id }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getCourseModuleByIdQuery,
            variables: {
                id
            }
        }) as { data: { getCourseModuleById: { data: CourseModuleDataType, message: string, success: boolean } } };
        if (res?.data?.getCourseModuleById?.data) {
            return res?.data?.getCourseModuleById;
        }
        return {
            data: {} as CourseModuleDataType,
            message: "failed to fetch Courses",
            success: false,
        };
    },
    enabled: !!id,
    retry: 1,
    staleTime: REFETCH_INTERVAL_MEDIUM
})

export const useGetCourseModuleReviews = ({ module_id, page, pageSize, search, order }: { module_id: string, page: number, pageSize: number, search: string, order: "desc" | "asc", parent_id?: string }) => useQuery({
    queryKey: ["useGetCourseModuleReviews", { module_id, page, pageSize, search, order }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getCourseModuleReviewsQuery,
            variables: {
                getCourseModuleReview: {
                    module_id,
                    page: page,
                    pageSize: pageSize,
                    search: search,
                    order: order,
                }
            }
        }) as { data: { getCourseModuleReview: { page: number, pageSize: number, total: number, data: CourseModuleReviewDataType[], message: string, success: boolean } } };
        if (res?.data?.getCourseModuleReview?.data) {
            return res?.data?.getCourseModuleReview;
        }
        return {
            data: [] as CourseModuleReviewDataType[],
            message: "failed to fetch Courses",
            success: false,
            page: page,
            pageSize: pageSize,
            total: 0,
        };
    },
    enabled: !!module_id,
    retry: 1,
    staleTime: REFETCH_INTERVAL_MEDIUM
});
export const useGetCourseModuleReviewReplies = ({ module_id, page, pageSize, search, order, parent_id }: { module_id: string, page: number, pageSize: number, search: string, order: "desc" | "asc", parent_id?: string }) => useQuery({
    queryKey: ["useGetCourseModuleReviewReplies", { module_id, page, pageSize, search, order, parent_id }],
    queryFn: async () => {
        const res = await apiClient.graphql({
            query: getCourseModuleReviewsQuery,
            variables: {
                getCourseModuleReview: {
                    module_id,
                    page: page,
                    pageSize: pageSize,
                    search: search,
                    parent_id: parent_id,
                    order: order,
                }
            }
        }) as { data: { getCourseModuleReview: { page: number, pageSize: number, total: number, data: CourseModuleReviewDataType[], message: string, success: boolean } } };
        if (res?.data?.getCourseModuleReview?.data) {
            return res?.data?.getCourseModuleReview;
        }
        return {
            data: [] as CourseModuleReviewDataType[],
            message: "failed to fetch Courses",
            success: false,
            page: page,
            pageSize: pageSize,
            total: 0,
        };
    },
    enabled: !!module_id,
    retry: 1,
    staleTime: REFETCH_INTERVAL_MEDIUM
});
export const useStoreCourseModuleReview = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useStoreCourseModuleReview"],
    mutationFn: async (courseModuleReview: Partial<CourseModuleReviewDataType>) => {
        const res = await apiClient.graphql({
            query: storeCourseModuleReviewMutation,
            variables: {
                courseModuleReview: {
                    module_id: courseModuleReview?.module_id,
                    parent_id: courseModuleReview?.parent_id,
                    content: courseModuleReview?.content,
                }
            }
        }) as { data: { storeCourseModuleReview: { message: string, success: string } } }
        if (res?.data?.storeCourseModuleReview?.success) {
            queryClient.invalidateQueries({
                queryKey: ["useGetCourseModuleReviews",],
            })
            toast.success(`Reply saved successfully!`, { toastId: "unique" });
        } else {
            throw new Error("Failed to save review.")
        }
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        toast.error(error?.message || "Failed to save review. Please try again.");
    },
});
export const useDeleteCourseModuleReview = (onSuccess?: () => void) => useMutation({
    mutationKey: ["useDeleteCourseModuleReview"],
    mutationFn: async (id: string) => {
        const res = await apiClient.graphql({
            query: deleteCourseModuleReviewMutation,
            variables: {
                id
            }
        }) as { data: { deleteCourseModuleReviewByAdmin: { message: string, success: string } } }
        if (res?.data?.deleteCourseModuleReviewByAdmin?.success) {
            queryClient.invalidateQueries({ queryKey: ["useGetCourseModuleReviews",] })
            toast.success("Review deleted successfully!", { toastId: "unique" });
        } else {
            throw new Error("Failed to delete review.")
        }
    },
    onSuccess: () => {
        onSuccess?.();
    },
    onError: (error) => {
        toast.error(error?.message || "Failed to delete review. Please try again.");
    },
});
