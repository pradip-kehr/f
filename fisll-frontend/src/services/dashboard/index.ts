import {
  getUsersCountsQuery,
  getDailyActiveUsersQuery,
  getReelsViewsQuery,
  getReelsLikesQuery,
  getNewReelsQuery,
  getTopCourseSubscribersQuery,
  getTopHashtagQuery,
} from "@/graphql/queries";
import { apiClient, REFETCH_INTERVAL_MEDIUM } from "@/util";
import { useQuery } from "@tanstack/react-query";
import {
  GetDailyActiveUsersResponse,
  GetNewReelsResponse,
  GetReelsLikesResponse,
  GetReelsViewsResponse,
  GetTopCourseSubscribersResponse,
  GetTopHashtagResponse,
  GetUsersCountsResponse,
} from "./type";

export const useGetUsersCounts = (interval: "day" | "week" | "month") => {
  return useQuery<GetUsersCountsResponse, Error>({
    queryKey: ["getUsersCounts",interval],
    queryFn: async () => {
      const res = (await apiClient.graphql({
        query: getUsersCountsQuery, // <-- your GraphQL document
        variables: { interval }, 
      })) as { data: GetUsersCountsResponse };

      if (!res?.data) {
        throw new Error("Failed to fetch Users Counts");
      }

      return res.data;
    },
    retry: 1,
    staleTime: REFETCH_INTERVAL_MEDIUM,
  });
};

// ------------------- Daily Active Users -------------------
export const useGetDailyActiveUsers = (interval: "day" | "week" | "month") => {
  return useQuery<GetDailyActiveUsersResponse, Error>({
    queryKey: ["getDailyActiveUsers", interval], // ✅ cache key changes per interval
    queryFn: async () => {
      const res = (await apiClient.graphql({
        query: getDailyActiveUsersQuery,
        variables: { interval }, // ✅ pass interval dynamically
      })) as { data: GetDailyActiveUsersResponse };

      if (!res?.data) {
        throw new Error("Failed to fetch Daily Active Users");
      }
      return res.data;
    },
    retry: 1,
    staleTime: REFETCH_INTERVAL_MEDIUM,
  });
};


export const useGetReelsViews = (interval: "day" | "week" | "month") => {
  return useQuery<GetReelsViewsResponse, Error>({
    queryKey: ["getReelsViews", interval],
    queryFn: async () => {
      const res = (await apiClient.graphql({
        query: getReelsViewsQuery,
        variables: { interval },
      })) as { data: GetReelsViewsResponse };

      if (!res?.data) {
        throw new Error("Failed to fetch Reels Views");
      }
      return res.data;
    },
    retry: 1,
    staleTime: REFETCH_INTERVAL_MEDIUM,
  });
};

export const useGetReelsLikes = (interval: "day" | "week" | "month") => {
  return useQuery<GetReelsLikesResponse, Error>({
    queryKey: ["getReelsLikes", interval],
    queryFn: async () => {
      const res = (await apiClient.graphql({
        query: getReelsLikesQuery,
        variables: { interval },        
      })) as { data: GetReelsLikesResponse };

      if (!res?.data) {
        throw new Error("Failed to fetch Reels Likes");
      }
      return res.data;
    },
    retry: 1,
    staleTime: REFETCH_INTERVAL_MEDIUM,
  });
};

export const useGetNewReels = (interval: "day" | "week" | "month") => {
  return useQuery<GetNewReelsResponse, Error>({
    queryKey: ["getNewReels", interval],
    queryFn: async () => {
      const res = (await apiClient.graphql({
        query: getNewReelsQuery,
        variables: { interval },        
      })) as { data: GetNewReelsResponse };

      if (!res?.data) {
        throw new Error("Failed to fetch New Reels");
      }
      return res.data;
    },
    retry: 1,
    staleTime: REFETCH_INTERVAL_MEDIUM,
  });
};

// ✅ Hook for Top Game Subscribers
export const useGetTopCourseSubscribers = (interval: "day" | "week" | "month") => {
  return useQuery<GetTopCourseSubscribersResponse, Error>({
    queryKey: ["getTopCourseSubscribers", interval],
    queryFn: async () => {
      const res = (await apiClient.graphql({
        query: getTopCourseSubscribersQuery,
        variables: { interval },
      })) as { data: GetTopCourseSubscribersResponse };

      if (!res?.data) {
        throw new Error("Failed to fetch Top Game Subscribers");
      }
      return res.data;
    },
    retry: 1,
    staleTime: REFETCH_INTERVAL_MEDIUM,
  });
};

// ✅ Hook for Top Hashtags
export const useGetTopHashtag = (interval: "day" | "week" | "month" | "two_month") => {
  return useQuery<GetTopHashtagResponse, Error>({
    queryKey: ["getTopHashtag", interval],
    queryFn: async () => {
      const res = (await apiClient.graphql({
        query: getTopHashtagQuery,
        variables: { interval },
      })) as { data: GetTopHashtagResponse };

      if (!res?.data) {
        throw new Error("Failed to fetch Top Hashtags");
      }
      return res.data;
    },
    retry: 1,
    staleTime: REFETCH_INTERVAL_MEDIUM,
  });
};

