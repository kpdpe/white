export function classNeedsRegistrationInfo(classInfo: any): boolean {
  return classInfo?.require_additional_info === true || classInfo?.require_transportation_service === true;
}

export function classFieldsReady(classInfo: any, fields: any): boolean {
  return Array.isArray(fields) && fields.length > 0 &&
    (!classInfo?.require_transportation_service || fields.some(field => !!field.private_id?.trim()));
}

export function classAnswersComplete(classInfo: any, fields: any[], answers: any): boolean {
  if (!classNeedsRegistrationInfo(classInfo)) return true;
  if (!classFieldsReady(classInfo, fields) || !Array.isArray(answers)) return false;
  return fields.every(field => {
    const answer = answers.find(item => field.datafield_id
      ? item.datafield_id === field.datafield_id
      : !!field.private_id && item.private_id === field.private_id);
    // Require a matching record even for optional questions so stale/absent forms are caught.
    if (!answer) return false;
    if (!field.required) return true;
    const value = answer.item_data;
    return value !== null && value !== undefined &&
      (typeof value !== 'string' || value.trim().length > 0) &&
      (!Array.isArray(value) || value.length > 0);
  });
}
