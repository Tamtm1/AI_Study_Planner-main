import api from "@/lib/axios";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  role: "parent" | "student";
  is_active: boolean;
  created_at: string;
}

export const profileApi = {
  me: async (): Promise<Profile> => (await api.get<{ data: Profile }>("/api/v1/users/me")).data.data,
  update: async (value: { full_name: string; phone: string | null }): Promise<Profile> =>
    (await api.put<{ data: Profile }>("/api/v1/users/me", value)).data.data,
};
