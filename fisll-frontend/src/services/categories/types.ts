export type Category = {
	id: string;
	title: string;
	description: string;
	status: string;
};

export type CreateCategoryRequest = {
	title: string;
	description: string;
	status: string;
};

export type UpdateCategoryRequest = CreateCategoryRequest & {
	id: string;
};

export type GetCategoryListResponse = {
	data: Category[];
	total?: number;
	message: string;
	success: boolean;
};

export enum CONSTANT_CATEGORIES {
	FAITH = "faith",
	INTEGRITY = "integrity",
	SACRIFICE = "sacrifice",
	LEADERSHIP = "leadership",
	LEGACY = "legacy"
}