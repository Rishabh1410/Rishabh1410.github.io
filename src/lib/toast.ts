import { toast } from "sonner";

export const showToast = {
  success: (message: string, description?: string) => {
    if (typeof window !== "undefined") {
      toast.success(message, { description });
    }
  },
  error: (message: string, description?: string) => {
    if (typeof window !== "undefined") {
      toast.error(message, { description });
    }
  },
  info: (message: string, description?: string) => {
    if (typeof window !== "undefined") {
      toast.info(message, { description });
    }
  },
  warning: (message: string, description?: string) => {
    if (typeof window !== "undefined") {
      toast.warning(message, { description });
    }
  },
  loading: (message: string, description?: string) => {
    if (typeof window !== "undefined") {
      return toast.loading(message, { description });
    }
    return undefined;
  },
  dismiss: (id?: string | number) => {
    if (typeof window !== "undefined") {
      toast.dismiss(id);
    }
  },
};

export default showToast;
