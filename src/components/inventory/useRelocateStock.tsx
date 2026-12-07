import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseMutationResult } from "@tanstack/react-query";
import { toast } from "sonner";

import { LiveToastMessage } from "@/components/shared/LiveToastMessage";
import { useLanguage } from "@/hooks/useLanguage";
import { relocateStock } from "@/service/inventoryService";
import { getApiErrorMessage } from "@/utils/apiError";
import type { RelocateStockPayload } from "@/types/inventory";

const AFFECTED_QUERIES = ["inventory-tree", "inventory-bin-items", "inventory-unplaced", "inventory-locate"];

/** Moves batches to a bin and refreshes everything on the floor plan that shows them. */
export function useRelocateStock(onDone: () => void): UseMutationResult<unknown, Error, RelocateStockPayload> {
  const { t, language } = useLanguage();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: RelocateStockPayload) => relocateStock(payload),
    onSuccess: () => {
      for (const key of AFFECTED_QUERIES) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
      toast.success(<LiveToastMessage getMessage={(tr) => tr.inventoryMoveSuccess} />);
      onDone();
    },
    onError: (error) => toast.error(getApiErrorMessage(error, language, t.unexpectedError)),
  });
}
