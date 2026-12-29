import type { JSX } from "react";
import { useRef } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Tag, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { MoneyInput } from "@/components/ui/money-input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useLanguage } from "@/hooks/useLanguage";
import { getApiErrorMessage } from "@/utils/apiError";
import type { Stock } from "@/types/stock";
import { updateStockPrice } from "@/service/stockService";
import { formatCurrency } from "./stockUtils";

// ── Schema ────────────────────────────────────────────────────────────────────

const schema = z.object({ sellingPrice: z.number().nullable() });

interface FormValues {
  sellingPrice: number | null;
}

// ── Component ─────────────────────────────────────────────────────────────────

export interface StockUpdatePriceModalProps {
  stock: Stock;
  onClose: () => void;
  onSuccess: () => void;
}

export function StockUpdatePriceModal({
  stock,
  onClose,
  onSuccess,
}: StockUpdatePriceModalProps): JSX.Element {
  const queryClient = useQueryClient();
  const { t, language } = useLanguage();
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      sellingPrice: stock.sellingPrice ?? null,
    },
  });

  const mutation = useMutation({
    mutationFn: (values: FormValues) => updateStockPrice(stock.uuid, { sellingPrice: values.sellingPrice }),
    onSuccess: (res) => {
      if (res.success) {
        queryClient.invalidateQueries({ queryKey: ["stocks"] });
        onSuccessRef.current();
      } else {
        toast.error(res.message[language]);
      }
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, language, t.unexpectedError));
    },
  });

  const isPending = mutation.isPending;

  function onSubmit(values: FormValues): void {
    mutation.mutate(values);
  }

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
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
            <Tag className="h-4 w-4 text-primary" />
          </div>
          <DialogTitle className="text-base">{t.stockUpdatePriceTitle}</DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)}>
          <div className="px-6 py-5">
            {/* Medicine context */}
            <div className="mb-5 rounded-xl bg-muted/50 px-4 py-3">
              <p className="text-sm font-medium name-case text-foreground">
                {stock.medicine.name}
              </p>
              <div className="mt-1.5 flex gap-3 text-xs text-muted-foreground">
                <span>{t.stockBasePrice}: {formatCurrency(stock.basePrice)}</span>
                <span>·</span>
                <span>{t.stockCalculatedPrice}: {formatCurrency(stock.calculatedPrice)}</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="price-input">{t.stockSellingPriceLabel}</Label>
              <Controller
                control={form.control}
                name="sellingPrice"
                render={({ field }) => (
                  <MoneyInput
                    id="price-input"
                    value={field.value}
                    onChange={field.onChange}
                    placeholder={t.stockSellingPricePlaceholder}
                    invalid={!!form.formState.errors.sellingPrice}
                  />
                )}
              />
              <p className="text-xs text-muted-foreground">{t.stockClearPriceHint}</p>
            </div>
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
              type="submit"
              disabled={isPending}
              className="min-w-[6rem] rounded-xl"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t.stockUpdatePriceSaving}
                </>
              ) : (
                t.stockUpdatePriceSave
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
