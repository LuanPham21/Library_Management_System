import api from "../lib/config/axios.config";
import type { LoginPayload } from "../lib/dto/auth.dto";
import type {
  ProfileResponse,
  UpdateProfilePayload,
  ChangePasswordPayload,
} from "../lib/types/auth.type";

export const AuthService = {
  login: async (payload: LoginPayload) => {
    const { data } = await api.post("/auth/login", payload);
    return data;
  },

  profile: async () => {
    const { data } = await api.post("/auth/profile");
    return data;
  },

  getMe: async (): Promise<ProfileResponse> => {
    const { data } = await api.get<ProfileResponse>("/auth/profile");
    return data;
  },

  update: async (payload: UpdateProfilePayload): Promise<ProfileResponse> => {
    const { data } = await api.patch<ProfileResponse>("/auth/profile", payload);
    return data;
  },

  changePassword: async (payload: ChangePasswordPayload): Promise<void> => {
    await api.patch("/auth/change-password", payload);
  },
};
