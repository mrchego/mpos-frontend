export const MESSAGES_QUERY = `query Messages($offset: Int!) {
  messages(limit: 20, offset: $offset) {
    totalCount items { id phone recipient body status error createdAt } } }`;

export const TEMPLATES_QUERY = `query MessageTemplates { messageTemplates { id name body } }`;

export const SEND_SMS = `mutation SendSms($input: SendSmsInput!) {
  sendSms(input: $input) { success recipients errors { message field } } }`;

export const SAVE_TEMPLATE = `mutation SaveMessageTemplate($input: TemplateInput!) {
  saveMessageTemplate(input: $input) { success errors { message field } } }`;
