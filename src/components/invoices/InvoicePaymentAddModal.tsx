import type { JSX } from "react";
import { CreditCard } from "lucide-react";

import { DebtPaymentModal } from "@/components/shared/DebtPaymentModal";
import { addInvoicePayment } from "@/service/invoicePaymentService";
import type { Invoice } from "@/types/invoice";
import { invoiceOutstanding } from "./invoiceUtils";

export interface InvoicePaymentAddModalProps {
  invoice: Invoice;
  onClose: () => void;
  onSuccess: () => void;
}

/** A payment to the distributor. */
export function InvoicePaymentAddModal({ invoice, onClose, onSuccess }: InvoicePaymentAddModalProps): JSX.Element {
  return (
    <DebtPaymentModal
      icon={CreditCard}
      reference={
        <>
          <span className="uppercase">{invoice.invoiceNumber}</span> · <span className="name-case">{invoice.distributor.name}</span>
        </>
      }
      owed={invoiceOutstanding(invoice)}
      choosesAccount
      refresh={["invoices", "invoice", "invoice-payment"]}
      onPay={(values) => addInvoicePayment(invoice.uuid, values)}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}
