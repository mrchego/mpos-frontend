export const NOTIFICATIONS_QUERY = `query Notifications($limit: Int, $offset: Int!) {
  notifications(limit: $limit, offset: $offset) {
    totalCount unreadCount
    items { id title body href isRead createdAt }
  }
}`;

export const MARK_READ = `mutation MarkNotificationsRead($input: MarkReadInput!) {
  markNotificationsRead(input: $input) { success errors { message } }
}`;
