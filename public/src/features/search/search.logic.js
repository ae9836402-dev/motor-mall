// قواعد البحث
export function matches(part, { modelId, year, categoryId, conditionId, text }) {
  const q = (text ?? '').trim().toLowerCase();
  return (!modelId || part.modelIds?.includes(modelId))
    && (!year || (part.yearFrom <= year && year <= part.yearTo))
    && (!categoryId || part.categoryId === categoryId)
    && (!conditionId || part.conditionId === conditionId)
    && (!q || `${part.name} ${part.partNumber ?? ''}`.toLowerCase().includes(q));
}
