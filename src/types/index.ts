import { UserRole } from "@/generated/prisma/client";

export type SafeUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  jobTitle: string | null;
  phone: string | null;
  image: string | null;
  isActive: boolean;
  createdAt: Date;
};

export type CreateUserInput = {
  name: string;
  email: string;
  password?: string;
  role: UserRole;
  jobTitle?: string;
  phone?: string;
  image?: string;
};