import type { JSX } from "react";
import { Wallet } from "lucide-react";

import { DebtPaymentModal } from "@/components/shared/DebtPaymentModal";
import { useCan } from "@/hooks/usePermission";
import { addSalePayment } from "@/service/saleService";
import type { Sale } from "@/types/sale";
import { saleOutstanding } from "./salesUtils";

export interface SalePaymentAddModalProps {
  sale: Sale;
  onClose: () => void;
  onSuccess: () => void;
}

/** An instalment on a credit sale. */
export function SalePaymentAddModal({ sale, onClose, onSuccess }: SalePaymentAddModalProps): JSX.Element {
  const canManage = useCan()("cash.manage");
  return (
    <DebtPaymentModal
      icon={Wallet}
      reference={
        <>
          {sale.saleNumber} · <span className="name-case">{sale.customer.name}</span>
        </>
      }
      owed={saleOutstanding(sale)}
      limitShort={!canManage}
      refresh={["sales", "sale"]}
      onPay={({ amount, ...values }) => addSalePayment(sale.uuid, { ...values, paidAmount: amount })}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}
