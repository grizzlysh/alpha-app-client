import type { JSX } from "react";
import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, Loader2, AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useLanguage } from "@/hooks/useLanguage";
import { useNameFormat } from "@/hooks/useNameFormat";
import { getApiErrorMessage } from "@/utils/apiError";
import type { StockReturn } from "@/types/stockReturn";
import { completeStockReturn, updateStockReturn } from "@/service/stockReturnService";
import { getSigners } from "@/service/userService";

export interface StockReturnCompleteModalProps {
  stockReturn: StockReturn;
  onClose: () => void;
  onSuccess: (updated: StockReturn) => void;
}

export function StockReturnCompleteModal({
  stockReturn,
  onClose,
  onSuccess,
}: StockReturnCompleteModalProps): JSX.Element {
  const queryClient = useQueryClient();
  const { t, language } = useLanguage();
  const fmt = useNameFormat();
  // A return made without a signer gets one here, right before completing.
  const missingSignedBy = !stockReturn.signedByUser;
  const [signedByUuid, setSignedByUuid] = useState("");

  const { data: signersData } = useQuery({
    queryKey: ["users-signers", "PHARMACIST"],
    // Only pharmacists with an active practice license can sign.
    queryFn: () => getSigners("PHARMACIST"),
    staleTime: 5 * 60 * 1000,
    enabled: missingSignedBy,
  });
  const signerOptions = useMemo(
    () => (signersData?.data ?? []).map((u) => ({ value: u.uuid, label: fmt(u.name) })),
    [fmt, signersData?.data]
  );

  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;

  const mutation = useMutation({
    mutationFn: async () => {
      if (missingSignedBy) {
        const signed = await updateStockReturn(stockReturn.uuid, { signedByUuid });
        if (!signed.success) return signed;
      }
      return completeStockReturn(stockReturn.uuid);
    },
    onSuccess: (res) => {
      if (res.success && res.data) {
        queryClient.invalidateQueries({ queryKey: ["stock-returns"] });
        toast.success(t.srCompleteSuccess);
        onSuccessRef.current(res.data);
      } else {
        toast.error(res.message[language]);
      }
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, language, t.unexpectedError));
    },
  });

  const isPending = mutation.isPending;

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !isPending) onClose();
      }}
    >
      <DialogContent
        className="max-w-sm p-0"
        onInteractOutside={(e) => {
          if (isPending) e.preventDefault();
        }}
      >
        <DialogHeader className="flex flex-row items-center gap-3 space-y-0 border-b border-border px-6 py-4">
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-success/10">
            <CheckCircle2 className="h-4 w-4 text-success" />
          </div>
          <DialogTitle className="text-base">{t.srCompleteConfirmTitle}</DialogTitle>
        </DialogHeader>

        <div className="px-6 py-5">
          <DialogDescription className="text-sm text-muted-foreground">
            {t.srCompleteConfirmDesc}
          </DialogDescription>
          <div className="mt-3 rounded-lg bg-muted px-3 py-2 text-sm">
            <p className="font-medium text-foreground">{stockReturn.returnNumber}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              <span className="name-case">{stockReturn.distributor.name}</span>
            </p>
            {stockReturn.details.length > 0 && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {stockReturn.details.length}{" "}
                {stockReturn.details.length === 1 ? t.srSingular : t.srPlural}
              </p>
            )}
          </div>

          {missingSignedBy && (
            <div className="mt-4 space-y-1.5">
              <Label>{t.srSignedBy}</Label>
              <Combobox
                value={signedByUuid}
                onValueChange={setSignedByUuid}
                options={signerOptions}
                placeholder={t.srSelectSignedBy}
                disabled={isPending}
              />
              {!signedByUuid && (
                <p className="flex items-start gap-1.5 text-xs text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
                  {t.srCompleteNoSignerWarning}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-border px-6 py-4">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isPending}
            className="rounded-xl"
          >
            {t.cancel}
          </Button>
          <Button
            type="button"
            variant="success"
            disabled={isPending || (missingSignedBy && !signedByUuid)}
            onClick={() => mutation.mutate()}
            className="min-w-[9rem] gap-2 rounded-xl"
          >
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {t.srCompleting}
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                {t.srComplete}
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
