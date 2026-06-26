export interface Profile {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
  role?: { name: string } | null;
}
