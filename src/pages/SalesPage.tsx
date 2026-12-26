import type { JSX } from "react";
import { useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Combobox } from "@/components/ui/combobox";
import type { RootState } from "@/store";
import { useLanguage } from "@/hooks/useLanguage";
import { useCan } from "@/hooks/usePermission";
import { useScrollAwareTitle } from "@/hooks/useScrollAwareTitle";
import { useTablePageState } from "@/hooks/useTablePageState";
import { useTableSorting } from "@/hooks/useTableSorting";
import { SearchInput } from "@/components/shared/SearchInput";
import type { Sale, SaleStatus, SaleType, PaymentStatus } from "@/types/sale";
import { getSales } from "@/service/saleService";
import { getCustomersDropdown } from "@/service/customerService";
import { SaleTable } from "@/components/sales/SaleTable";
import { SaleDetailPanel } from "@/components/sales/SaleDetailPanel";
import { SaleCancelModal } from "@/components/sales/SaleCancelModal";
import { SaleRefundModal } from "@/components/sales/SaleRefundModal";
import { SalePaymentAddModal } from "@/components/sales/SalePaymentAddModal";
import { SaleCompleteModal } from "@/components/sales/SaleCompleteModal";
import { useNameFormat } from "@/hooks/useNameFormat";

// ── Modal state ───────────────────────────────────────────────────────────────

type ModalState =
  | { mode: "detail"; sale: Sale }
  | { mode: "cancel"; sale: Sale }
  | { mode: "refund"; sale: Sale }
  | { mode: "payment"; sale: Sale }
  | { mode: "complete"; sale: Sale }
  | null;

// ── Page ──────────────────────────────────────────────────────────────────────

export default function SalesPage(): JSX.Element {
  const fmt = useNameFormat();
  const { t } = useLanguage();
  const can = useCan();
  const pharmacyUuid = useSelector((state: RootState) => state.auth.currentPharmacy?.uuid);
  const navigate = useNavigate();
  const pageTitleRef = useScrollAwareTitle();

  const { searchInput, debouncedSearch, page, setPage, limit, handleLimitChange, handleSearchChange } =
    useTablePageState();
  const tableSort = useTableSorting(["saleNumber", "totalAmount", "soldAt"] as const, () => setPage(1));
  const [modal, setModal] = useState<ModalState>(null);

  const [filterStatus, setFilterStatus] = useState<SaleStatus | "all">("all");
  const [filterSaleType, setFilterSaleType] = useState<SaleType | "all">("all");
  const [filterPaymentStatus, setFilterPaymentStatus] = useState<PaymentStatus | "all">("all");
  const [filterPatient, setFilterPatient] = useState("all");

  const { data: customersData } = useQuery({
    queryKey: ["customers-dropdown"],
    queryFn: () => getCustomersDropdown(),
    staleTime: 5 * 60 * 1000,
  });

  const patientFilterOptions = [
    { value: "all", label: `${t.saleFilterPatient}: ${t.filterAll}` },
    ...(customersData?.data ?? []).map((c) => ({ value: c.uuid, label: fmt(c.name) })),
  ];

  const { data, isLoading, isFetching } = useQuery({
    queryKey: [
      "sales", tableSort.sortParams,
      pharmacyUuid,
      page,
      limit,
      debouncedSearch,
      filterStatus,
      filterSaleType,
      filterPaymentStatus,
      filterPatient,
    ],
    queryFn: () =>
      getSales({
        ...tableSort.sortParams,
        page,
        limit,
        search: debouncedSearch || undefined,
        status: filterStatus !== "all" ? filterStatus : undefined,
        saleType: filterSaleType !== "all" ? filterSaleType : undefined,
        paymentStatus: filterPaymentStatus !== "all" ? filterPaymentStatus : undefined,
        customerUuid: filterPatient !== "all" ? filterPatient : undefined,
      }),
    placeholderData: keepPreviousData,
  });

  const sales = data?.data ?? [];
  const total = data?.meta?.total ?? 0;
  const totalPages = data?.meta?.totalPages ?? 1;

  function handleFilterStatus(value: string): void {
    setFilterStatus(value as SaleStatus | "all");
    setPage(1);
  }

  function handleFilterSaleType(value: string): void {
    setFilterSaleType(value as SaleType | "all");
    setPage(1);
  }

  function handleFilterPaymentStatus(value: string): void {
    setFilterPaymentStatus(value as PaymentStatus | "all");
    setPage(1);
  }

  function handleFilterPatient(value: string): void {
    setFilterPatient(value);
    setPage(1);
  }

  function closeModal(): void {
    setModal(null);
  }

  function handleCancelSuccess(sale: Sale): void {
    setModal({ mode: "detail", sale });
  }

  function handleRefundSuccess(sale: Sale): void {
    setModal({ mode: "detail", sale });
  }

  function handlePaymentSuccess(): void {
    if (modal?.mode === "payment") setModal({ mode: "detail", sale: modal.sale });
  }

  function handleCompleteSuccess(sale: Sale): void {
    setModal({ mode: "detail", sale });
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h2
          ref={pageTitleRef}
          className="text-2xl font-bold tracking-tight text-foreground"
        >
          {t.navSales}
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">{t.salesSubtitle}</p>
      </div>

      {/* Main card */}
      <Card className="overflow-hidden">
        {/* Toolbar */}
        <div className="border-b border-border md:overflow-x-auto">
          <div className="table-toolbar">
            {/* Status filter */}
            <Combobox
              value={filterStatus}
              onValueChange={handleFilterStatus}
              options={[
                { value: "all", label: `${t.saleFilterStatus}: ${t.filterAll}` },
                { value: "PENDING", label: t.saleStatusPending },
                { value: "COMPLETED", label: t.saleStatusCompleted },
                { value: "CANCELLED", label: t.saleStatusCancelled },
                { value: "REFUNDED", label: t.saleStatusRefunded },
              ]}
              placeholder={t.saleFilterStatus}
              className="h-10 w-[11rem] shrink-0 rounded-xl text-sm"
            />

            {/* Sale type filter */}
            <Combobox
              value={filterSaleType}
              onValueChange={handleFilterSaleType}
              options={[
                { value: "all", label: `${t.saleFilterType}: ${t.filterAll}` },
                { value: "CASH", label: t.saleTypeCash },
                { value: "CREDIT", label: t.saleTypeCredit },
              ]}
              placeholder={t.saleFilterType}
              className="h-10 w-[10rem] shrink-0 rounded-xl text-sm"
            />

            {/* Payment status filter */}
            <Combobox
              value={filterPaymentStatus}
              onValueChange={handleFilterPaymentStatus}
              options={[
                { value: "all", label: `${t.saleFilterPaymentStatus}: ${t.filterAll}` },
                { value: "UNPAID", label: t.salePaymentStatusUnpaid },
                { value: "PARTIAL", label: t.salePaymentStatusPartial },
                { value: "PAID", label: t.salePaymentStatusPaid },
              ]}
              placeholder={t.saleFilterPaymentStatus}
              className="h-10 w-[12rem] shrink-0 rounded-xl text-sm"
            />

            {/* Patient filter */}
            <Combobox
              value={filterPatient}
              onValueChange={handleFilterPatient}
              options={patientFilterOptions}
              placeholder={t.saleFilterPatient}
              className="h-10 w-[12rem] shrink-0 rounded-xl text-sm"
            />

            {/* Search */}
            <SearchInput
              value={searchInput}
              onChange={handleSearchChange}
              placeholder={t.saleSearchPlaceholder}
              isFetching={isFetching && !isLoading}
            />

            {/* New sale button */}
            {can("sales.create") && (
            <Button
              onClick={() => navigate("/pos")}
              variant="success"
              className="shrink-0 gap-2 rounded-xl"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline-block sm:w-20 sm:text-center">
                {t.saleNewSale}
              </span>
            </Button>
            )}
          </div>
        </div>

        {/* Table */}
        <SaleTable
          sorting={tableSort.sorting}
          onSortingChange={tableSort.onSortingChange}
          sales={sales}
          isLoading={isLoading}
          search={debouncedSearch}
          t={t}
          page={page}
          limit={limit}
          total={total}
          totalPages={totalPages}
          onPageChange={setPage}
          onLimitChange={handleLimitChange}
          onDetails={(s) => setModal({ mode: "detail", sale: s })}
          onCancel={can("sales.update") ? (s) => setModal({ mode: "cancel", sale: s }) : undefined}
          onRefund={can("sales.update") ? (s) => setModal({ mode: "refund", sale: s }) : undefined}
          onAddPayment={can("sales.update") ? (s) => setModal({ mode: "payment", sale: s }) : undefined}
          onComplete={can("sales.update") ? (s) => setModal({ mode: "complete", sale: s }) : undefined}
        />
      </Card>

      {/* Detail panel */}
      {modal?.mode === "detail" && (
        <SaleDetailPanel
          sale={modal.sale}
          t={t}
          onClose={closeModal}
          onCancel={can("sales.update") ? () => setModal({ mode: "cancel", sale: modal.sale }) : undefined}
          onRefund={can("sales.update") ? () => setModal({ mode: "refund", sale: modal.sale }) : undefined}
          onAddPayment={can("sales.update") ? () => setModal({ mode: "payment", sale: modal.sale }) : undefined}
          onComplete={can("sales.update") ? () => setModal({ mode: "complete", sale: modal.sale }) : undefined}
        />
      )}

      {/* Cancel modal */}
      {modal?.mode === "cancel" && (
        <SaleCancelModal
          sale={modal.sale}
          onClose={closeModal}
          onSuccess={handleCancelSuccess}
        />
      )}

      {/* Refund modal */}
      {modal?.mode === "refund" && (
        <SaleRefundModal
          sale={modal.sale}
          onClose={closeModal}
          onSuccess={handleRefundSuccess}
        />
      )}

      {/* Add payment modal */}
      {modal?.mode === "payment" && (
        <SalePaymentAddModal
          sale={modal.sale}
          onClose={closeModal}
          onSuccess={handlePaymentSuccess}
        />
      )}

      {/* Complete modal */}
      {modal?.mode === "complete" && (
        <SaleCompleteModal
          sale={modal.sale}
          onClose={closeModal}
          onSuccess={handleCompleteSuccess}
        />
      )}
    </div>
  );
}
