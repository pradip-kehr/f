import { toast } from "react-toastify";
import { apiClient } from "@/util";
import { useMutation, useQuery } from "@tanstack/react-query";
import { CreateCategoryRequest, GetCategoryListResponse, UpdateCategoryRequest } from "./types";
import { queryClient } from "@/hooks/queryClient";
import { deleteCategoryQuery, getCategoryAdminListQuery } from "@/graphql/queries";
import { createCategoryMutation, updateCategoryMutation } from "@/graphql/mutation";

export const useGetCategories = (page?: number, pageSize?: number, search?: string) =>
	useQuery({
		queryKey: ["useGetCategoriesList", { page, pageSize, search }],
		queryFn: async () => {
			const res = (await apiClient.graphql({
				query: getCategoryAdminListQuery,
				variables: {
					page,
					pageSize,
					search,
				},
			})) as { data: { getCategoryAdminList: GetCategoryListResponse } };

			if (res?.data?.getCategoryAdminList?.data) {
				return res.data.getCategoryAdminList;
			}

			return {
				data: [],
				message: "Failed to fetch course categories",
				success: false,
			};
		},
		retry: 1,
		staleTime: 9999999,
	});

export const DeleteCategory = async (id: string, onSuccess?: () => void) => {
	const res = (await apiClient.graphql({
		query: deleteCategoryQuery,
		variables: {
			id,
		},
	})) as { data: { deleteCategory: { success: boolean; message: string } } };
	if (res?.data?.deleteCategory?.success) {
		queryClient.invalidateQueries({ queryKey: ["useGetCategoriesList"] });
		queryClient.invalidateQueries({ queryKey: ["useGetCourseCategories"] });
		toast.success("Category deleted successfully!");
		onSuccess?.();
	} else {
		throw new Error("Failed to delete category.");
	}
};

export const useCreateCategory = (onSuccess?: (data: { success: boolean; message: string }) => void) =>
	useMutation({
		mutationFn: async (categoryData: CreateCategoryRequest) => {
			const res = (await apiClient.graphql({
				query: createCategoryMutation,
				variables: {
					createCategoryReq: categoryData,
				},
			})) as { data: { createCategory: { success: boolean; message: string } } };

			if (!res?.data?.createCategory?.success) {
				throw new Error(res?.data?.createCategory?.message || "Failed to create category.");
			}
			return res.data.createCategory;
		},
		onSuccess: (data) => {
			queryClient.invalidateQueries({ queryKey: ["useGetCategoriesList"] });
			queryClient.invalidateQueries({ queryKey: ["useGetCourseCategories"] });
			toast.success("Category created successfully!");
			onSuccess?.(data);
		},
		onError: (error: Error) => {
			toast.error(error.message || "An unexpected error occurred.");
		},
	});

export const useUpdateCategory = (onSuccess?: () => void) =>
	useMutation({
		mutationFn: async (categoryData: UpdateCategoryRequest) => {
			const res = (await apiClient.graphql({ query: updateCategoryMutation, variables: { updateCategoryReq: categoryData } })) as { data: { updateCategory: { success: boolean; message: string } } };
			if (!res?.data?.updateCategory?.success) {
				throw new Error(res?.data?.updateCategory?.message || "Failed to update category.");
			}
			return res.data.updateCategory;
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["useGetCategoriesList"] });
			queryClient.invalidateQueries({ queryKey: ["useGetCourseCategories"] });
			toast.success("Category updated successfully!");
			onSuccess?.();
		},
		onError: (error: Error) => {
			toast.error(error.message || "An unexpected error occurred while updating the category.");
		},
	});