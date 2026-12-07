import type { JSX } from "react";
import { useMemo } from "react";

import { Combobox } from "@/components/ui/combobox";
import { useLanguage } from "@/hooks/useLanguage";
import type { InventoryCabinetNode } from "@/types/inventory";
import type { BinPick } from "@/components/inventory/inventoryUtils";

interface Props {
  cabinets: InventoryCabinetNode[];
  value: BinPick;
  onChange: (value: BinPick) => void;
  /** Hidden from the list, e.g. the bin the batch is already in. */
  excludeBinUuid?: string | null;
  disabled?: boolean;
}

/** Cabinet → shelf → bin, each choice narrowing the next. Inactive places are left out. */
export function InventoryBinPicker({ cabinets, value, onChange, excludeBinUuid, disabled }: Props): JSX.Element {
  const { t } = useLanguage();

  const active = useMemo(
    () => cabinets.filter((c) => c.status === "ACTIVE"),
    [cabinets]
  );
  const cabinet = active.find((c) => c.uuid === value.cabinetUuid);
  const shelves = (cabinet?.shelves ?? []).filter((s) => s.status === "ACTIVE");
  const shelf = shelves.find((s) => s.uuid === value.shelfUuid);
  const bins = (shelf?.bins ?? []).filter((b) => b.status === "ACTIVE" && b.uuid !== excludeBinUuid);

  return (
    <div className="grid gap-2 sm:grid-cols-3">
      <Combobox
        value={value.cabinetUuid}
        onValueChange={(cabinetUuid) => onChange({ cabinetUuid, shelfUuid: "", binUuid: "" })}
        options={active.map((c) => ({ value: c.uuid, label: `${c.name} (${c.code})` }))}
        placeholder={t.inventoryChooseCabinet}
        searchPlaceholder={t.inventoryChooseCabinet}
        disabled={disabled}
      />
      <Combobox
        value={value.shelfUuid}
        onValueChange={(shelfUuid) => onChange({ ...value, shelfUuid, binUuid: "" })}
        options={shelves.map((s) => ({ value: s.uuid, label: `${s.name} (${s.code})` }))}
        placeholder={t.inventoryChooseShelf}
        searchPlaceholder={t.inventoryChooseShelf}
        disabled={disabled || !cabinet}
      />
      <Combobox
        value={value.binUuid}
        onValueChange={(binUuid) => onChange({ ...value, binUuid })}
        options={bins.map((b) => ({ value: b.uuid, label: `${b.name} (${b.code})` }))}
        placeholder={t.inventoryChooseBin}
        searchPlaceholder={t.inventoryChooseBin}
        disabled={disabled || !shelf}
      />
    </div>
  );
}
