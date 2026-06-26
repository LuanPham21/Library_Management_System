import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { AuthService } from "../services/auth.service";
import { authStorage } from "../lib/config/auth.config";
import type {
  ChangePasswordPayload,
  ProfileResponse,
  UpdateProfilePayload,
} from "../lib/types/auth.type";

export const profileKeys = {
  all: ["profile"] as const,
  me: () => [...profileKeys.all, "me"] as const,
};

export const useProfile = () =>
  useQuery({
    queryKey: profileKeys.me(),
    queryFn: AuthService.getMe,
    enabled: authStorage.isLoggedIn(),
    staleTime: 5 * 60_000,
  });

export const useUpdateProfile = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateProfilePayload) => AuthService.update(payload),
    onSuccess: (data) => {
      queryClient.setQueryData<ProfileResponse>(profileKeys.me(), data);
    },
  });
};

export const useChangePassword = () =>
  useMutation({
    mutationFn: (payload: ChangePasswordPayload) =>
      AuthService.changePassword(payload),
  });
