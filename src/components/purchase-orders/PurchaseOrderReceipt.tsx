import type { JSX } from "react";

import type { PurchaseOrder, PurchaseOrderPrintData } from "@/types/purchaseOrder";
import { translations } from "@/configs/i18n";
import { BiLabel, sl } from "@/utils/bilingualDoc";
import { formatName } from "@/utils/nameFormat";
import { currentNameCase } from "@/hooks/useNameFormat";
import { ORDER_LETTER_TITLE } from "@/utils/orderLetter";
import { SpecialOrderLetter } from "./SpecialOrderLetter";

/** Names follow the pharmacy's display setting; read at render (this may print outside the app tree). */
const nm = (name: string): string => formatName(name, currentNameCase());

const EN = translations.en;
const ID = translations.id;

export interface PurchaseOrderReceiptProps {
  order: PurchaseOrder;
  printData: PurchaseOrderPrintData | null;
  /** Which copy this sheet is, e.g. "Lembar 1 · Asli untuk PBF". */
  copyLabel?: string;
}

function fmtDate(value: string | Date): string {
  return new Date(value).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function PurchaseOrderReceipt({
  order,
  printData,
  copyLabel,
}: PurchaseOrderReceiptProps): JSX.Element {
  // Narcotics, psychotropics, precursors and obat-obat tertentu have their own letter.
  if (order.kind !== "REGULAR") return <SpecialOrderLetter kind={order.kind} order={order} printData={printData} copyLabel={copyLabel} />;

  const headPharmacist = printData?.headPharmacist ?? null;
  const pharmacy = printData?.pharmacy ?? null;

  const sysdate = fmtDate(new Date());
  const orderDate = fmtDate(order.orderedAt);

  return (
    <div
      style={{
        fontFamily: "'Courier New', Courier, monospace",
        width: "210mm",
        minHeight: "148mm",
        padding: "12mm 14mm",
        backgroundColor: "#ffffff",
        color: "#000000",
        fontSize: "11px",
        lineHeight: "1.6",
      }}
    >
      {copyLabel && (
        <div style={{ textAlign: "right", marginBottom: "4px" }}>
          <span style={{ border: "1px solid #000", padding: "1px 6px", fontSize: "10px", fontWeight: "bold" }}>{copyLabel}</span>
        </div>
      )}
      {/* Header row: pharmacist info (left) + order reference (right) */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: "8px",
        }}
      >
        {/* Pharmacist block */}
        <div style={{ lineHeight: "1.5" }}>
          <div
            style={{
              fontSize: "12px",
              fontWeight: "bold",
              textTransform: "uppercase",
              letterSpacing: "0.5px",
              color: "#222",
            }}
          >
            <BiLabel id={ID.poReceiptPraktikApoteker} en={EN.poReceiptPraktikApoteker} />
          </div>
          {headPharmacist && (
            <>
              <div style={{ fontSize: "18px", fontWeight: "bold", lineHeight: "1.3" }}>
                {nm(headPharmacist.name)}
              </div>
              <div style={{ fontSize: "10px", color: "#444", marginTop: "1px" }}>
                SIP: {headPharmacist.practiceLicenseNumber}
              </div>
            </>
          )}
        </div>

        {/* Order reference */}
        <div style={{ textAlign: "right", fontSize: "10px", color: "#444", lineHeight: "1.6" }}>
          <div style={{ fontWeight: "bold" }}>No. {order.orderNumber}</div>
          <div>{orderDate}</div>
        </div>
      </div>

      {/* Pharmacy block */}
      <div
        style={{
          borderTop: "1px solid #000",
          borderBottom: "2px solid #000",
          paddingTop: "7px",
          paddingBottom: "8px",
          marginBottom: "12px",
        }}
      >
        <div
          style={{
            fontSize: "20px",
            fontWeight: "bold",
            letterSpacing: "1px",
            textTransform: "uppercase",
            marginBottom: "2px",
          }}
        >
          {pharmacy?.name ?? ""}
        </div>
        {pharmacy?.businessLicenseNumber && (
          <div style={{ fontSize: "10px", color: "#333" }}>
            SIA: {pharmacy.businessLicenseNumber}
          </div>
        )}
        {pharmacy?.address && (
          <div style={{ fontSize: "10px", color: "#555", marginTop: "1px" }}>
            {pharmacy.address}
          </div>
        )}
      </div>

      {/* Title */}
      <div style={{ textAlign: "center", fontSize: "14px", fontWeight: "bold", letterSpacing: "1px", marginBottom: "10px" }}>
        {ORDER_LETTER_TITLE.REGULAR}
      </div>

      {/* Recipient */}
      <div style={{ marginBottom: "10px", fontSize: "11px" }}>
        <span>{sl(ID.poReceiptKepada, EN.poReceiptKepada)} </span>
        <span style={{ fontWeight: "bold" }}>{nm(order.distributor.name)}</span>
      </div>

      {/* Items table */}
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: "11px",
          marginBottom: "8px",
        }}
      >
        <thead>
          <tr
            style={{
              borderBottom: "1px solid #000",
              borderTop: "1px solid #000",
            }}
          >
            <th style={{ textAlign: "left", padding: "4px 2px", width: "20px", verticalAlign: "top" }}>
              #
            </th>
            <th style={{ textAlign: "left", padding: "4px 6px", verticalAlign: "top" }}>
              <BiLabel id={ID.poItemMedicine} en={EN.poItemMedicine} />
            </th>
            <th style={{ textAlign: "right", padding: "4px 6px", width: "50px", verticalAlign: "top" }}>
              {ID.poItemQuantity}
            </th>
            <th style={{ textAlign: "left", padding: "4px 6px", width: "60px", verticalAlign: "top" }}>
              <BiLabel id={ID.poItemUnit} en={EN.poItemUnit} />
            </th>
            <th style={{ textAlign: "left", padding: "4px 6px", verticalAlign: "top" }}>
              <BiLabel id={ID.poItemDescription} en={EN.poItemDescription} />
            </th>
          </tr>
        </thead>
        <tbody>
          {order.details.map((item, i) => (
            <tr key={item.uuid} style={{ borderBottom: "1px dotted #ccc" }}>
              <td style={{ padding: "4px 2px", verticalAlign: "top", color: "#555" }}>
                {i + 1}
              </td>
              <td style={{ padding: "4px 6px", verticalAlign: "top", fontWeight: "bold" }}>
                <span>{nm(item.medicine.name)}</span>
              </td>
              <td style={{ padding: "4px 6px", textAlign: "right", verticalAlign: "top" }}>
                {item.quantity}
              </td>
              <td style={{ padding: "4px 6px", verticalAlign: "top", color: "#555" }}>
                {item.unit}
              </td>
              <td style={{ padding: "4px 6px", verticalAlign: "top", color: "#555", fontSize: "10px" }}>
                {item.description ?? ""}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Total items */}
      <div
        style={{
          borderTop: "1px dashed #000",
          paddingTop: "6px",
          marginBottom: "24px",
          fontSize: "11px",
        }}
      >
        <span style={{ fontWeight: "bold" }}>
          {sl(ID.poReceiptTotalItems, EN.poReceiptTotalItems)}: {order.details.length}
        </span>
      </div>

      {/* Signature — right-aligned */}
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <div style={{ textAlign: "center", fontSize: "11px", minWidth: "180px" }}>
          <div style={{ marginBottom: "2px" }}>
            {pharmacy?.location ?? ".................."}, {sysdate}
          </div>
          <div style={{ marginBottom: "48px" }}>
            <BiLabel id={ID.poReceiptPenanggungJawab} en={EN.poReceiptPenanggungJawab} />
          </div>
          {headPharmacist && (
            <>
              <div style={{ fontWeight: "bold" }}>{nm(headPharmacist.name)}</div>
              <div style={{ fontSize: "10px", color: "#444" }}>SIP: {headPharmacist.practiceLicenseNumber}</div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
