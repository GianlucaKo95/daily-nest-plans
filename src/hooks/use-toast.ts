import { toast as sonner } from "sonner";

interface ToastInput { title: string; description?: string; variant?: "destructive" }

export const toast = ({ title, description, variant }: ToastInput) =>
  void (variant === "destructive" ? sonner.error(title, { description }) : sonner(title, { description }));

const api = { toast };
export const useToast = () => api;
