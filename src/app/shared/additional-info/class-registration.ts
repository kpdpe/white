export function classFieldName(field: any): string {
  return (field.label || '').replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_]/g, '').toLowerCase();
}

export function isClassTransportationToggle(field: any): boolean {
  return ['requires_transportation_assistance', 'requires_transportation_services', 'requires_transportation_service']
    .includes(classFieldName(field));
}

export function classRegistrationFieldVisible(field: any, fields: any[], valueFor: (field: any) => any): boolean {
  const toggle = fields.find(isClassTransportationToggle);
  if (!toggle) return true;
  const name = classFieldName(field);
  if (name === 'pickup_time') return false;
  if (name === 'pickup_location' || name === 'pickup_address') {
    const value = valueFor(toggle);
    return value === true || value === 'true' || value === 'Yes';
  }
  return true;
}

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
  const answerFor = (field: any) => answers.find(item => field.datafield_id
    ? item.datafield_id === field.datafield_id
    : !!field.private_id && item.private_id === field.private_id);
  return fields.every(field => {
    if (!classRegistrationFieldVisible(field, fields, item => answerFor(item)?.item_data)) return true;
    const answer = answerFor(field);
    // Require a matching record even for optional questions so stale/absent forms are caught.
    if (!answer) return false;
    if (!field.required) return true;
    const value = answer.item_data;
    return value !== null && value !== undefined &&
      (typeof value !== 'string' || value.trim().length > 0) &&
      (!Array.isArray(value) || value.length > 0);
  });
}
