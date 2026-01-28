export type TitleDataType = {
  id: string;
  name: string;
}

export type getTitleResponse = {
    data: TitleDataType[];
    message: string;
    success: boolean;
};