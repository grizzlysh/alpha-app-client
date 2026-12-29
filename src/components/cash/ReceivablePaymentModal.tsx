import type { JSX } from "react";
import { useQuery } from "@tanstack/react-query";
import { Wallet } from "lucide-react";

import { SalePaymentAddModal } from "@/components/sales/SalePaymentAddModal";
import { DebtPaymentModal } from "@/components/shared/DebtPaymentModal";
import { useLanguage } from "@/hooks/useLanguage";
import { useCan } from "@/hooks/usePermission";
import { addReceivablePayment } from "@/service/receivableService";
import { getSale } from "@/service/saleService";
import type { Receivable } from "@/types/receivable";

interface ReceivablePaymentModalProps {
  receivable: Receivable;
  onClose: () => void;
}

/** A payment on something a customer owes; a credit sale is paid on the sale itself. */
export function ReceivablePaymentModal({ receivable, onClose }: ReceivablePaymentModalProps): JSX.Element | null {
  const { t } = useLanguage();
  const canManage = useCan()("cash.manage");
  const isSale = receivable.kind === "SALE";
  const { data: sale } = useQuery({
    queryKey: ["sale", receivable.uuid],
    queryFn: () => getSale(receivable.uuid),
    enabled: isSale,
    staleTime: 0,
    gcTime: 0,
    select: (res) => res.data ?? undefined,
  });
  if (isSale) return sale ? <SalePaymentAddModal sale={sale} onClose={onClose} onSuccess={onClose} /> : null;
  return (
    <DebtPaymentModal
      icon={Wallet}
      reference={
        <>
          {t.receivableOld} · <span className="name-case">{receivable.customerName}</span>
        </>
      }
      owed={receivable.outstanding}
      limitShort={!canManage}
      onPay={({ accountUuid: _unused, ...values }) => addReceivablePayment(receivable.uuid, values)}
      onClose={onClose}
      onSuccess={onClose}
    />
  );
}
