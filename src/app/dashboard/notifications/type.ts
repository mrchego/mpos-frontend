export type Notification = {
  id: string;
  title: string;
  body: string;
  href: string;
  isRead: boolean;
  createdAt: string;
};

export type NotificationsData = {
  notifications: { totalCount: number; unreadCount: number; items: Notification[] };
};
