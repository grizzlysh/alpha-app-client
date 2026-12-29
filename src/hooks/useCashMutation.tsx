import { useMutation, useQueryClient, type UseMutationResult } from "@tanstack/react-query";
import { toast } from "sonner";

import { LiveToastMessage } from "@/components/shared/LiveToastMessage";
import type { Translations } from "@/configs/i18n";
import { CURRENT_SHIFT_KEY } from "@/hooks/useCurrentShift";
import { useLanguage } from "@/hooks/useLanguage";
import type { ApiResponse } from "@/types/api";
import { getApiErrorMessage } from "@/utils/apiError";

/** First part of every cash book query key. */
export const CASH_KEY = "cash";

interface UseCashMutationOptions {
  onDone?: () => void;
  successKey?: keyof Translations;
  /** First parts of other query keys to refresh. */
  refresh?: string[];
}

/** A change to the cash book: refreshes its queries (and the shift, whose till it may touch) and reports the outcome. */
export function useCashMutation<V>(
  mutationFn: (values: V) => Promise<ApiResponse<unknown>>,
  { onDone, successKey = "cashSaved", refresh = [] }: UseCashMutationOptions = {}
): UseMutationResult<ApiResponse<unknown>, unknown, V> {
  const { t, language } = useLanguage();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (res) => {
      if (!res.success) {
        toast.error(res.message[language]);
        return;
      }
      for (const key of [CASH_KEY, CURRENT_SHIFT_KEY, "shifts", "shift", "notifications", ...refresh]) {
        void queryClient.invalidateQueries({ queryKey: [key] });
      }
      toast.success(<LiveToastMessage getMessage={(tr) => String(tr[successKey])} />);
      onDone?.();
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, language, t.unexpectedError));
    },
  });
}
