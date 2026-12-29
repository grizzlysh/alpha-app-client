export const NOTIFICATION_TYPES = {
  EXPIRING_BATCHES: "EXPIRING_BATCHES",
  EXPIRED_BATCHES: "EXPIRED_BATCHES",
  LOW_STOCK: "LOW_STOCK",
  OVERDUE_PAYABLES: "OVERDUE_PAYABLES",
  OVERDUE_RECEIVABLES: "OVERDUE_RECEIVABLES",
  OVERDUE_DEBTS: "OVERDUE_DEBTS",
  LICENSE_EXPIRING: "LICENSE_EXPIRING",
  CASH_EXPENSE_DUE: "CASH_EXPENSE_DUE",
  CASH_REVIEW_PENDING: "CASH_REVIEW_PENDING",
} as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[keyof typeof NOTIFICATION_TYPES];

export type NotificationSeverity = "INFO" | "WARNING" | "CRITICAL";

/** Extra figures some notification types carry (days window, money amount, names). */
export interface NotificationData {
  days?: number;
  amount?: number;
  names?: string;
}

export interface AppNotification {
  uuid: string;
  type: NotificationType;
  severity: NotificationSeverity;
  count: number;
  data: NotificationData | null;
  link: string | null;
  createdAt: string;
  updatedAt: string;
  isRead: boolean;
}

export interface NotificationList {
  items: AppNotification[];
  unreadCount: number;
}
