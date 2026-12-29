import type { JSX } from "react";
import { useQuery } from "@tanstack/react-query";
import { Wallet } from "lucide-react";

import { InvoicePaymentAddModal } from "@/components/invoices/InvoicePaymentAddModal";
import { DebtPaymentModal } from "@/components/shared/DebtPaymentModal";
import { useLanguage } from "@/hooks/useLanguage";
import { getInvoice } from "@/service/invoiceService";
import { addPayablePayment } from "@/service/payableService";
import type { Payable } from "@/types/payable";

interface PayablePaymentModalProps {
  payable: Payable;
  onClose: () => void;
}

/** A payment on something the pharmacy owes; an invoice is paid on the invoice itself. */
export function PayablePaymentModal({ payable, onClose }: PayablePaymentModalProps): JSX.Element | null {
  const { t } = useLanguage();
  const isInvoice = payable.kind === "INVOICE";
  const { data: invoice } = useQuery({
    queryKey: ["invoice", payable.uuid],
    queryFn: () => getInvoice(payable.uuid),
    enabled: isInvoice,
    staleTime: 0,
    gcTime: 0,
    select: (res) => res.data ?? undefined,
  });
  if (isInvoice) return invoice ? <InvoicePaymentAddModal invoice={invoice} onClose={onClose} onSuccess={onClose} /> : null;
  return (
    <DebtPaymentModal
      icon={Wallet}
      reference={
        <>
          {t.payableOther} · <span className="name-case">{payable.name}</span>
        </>
      }
      owed={payable.outstanding}
      overNote
      choosesAccount
      onPay={(values) => addPayablePayment(payable.uuid, values)}
      onClose={onClose}
      onSuccess={onClose}
    />
  );
}
