const planItemIds = (plan) => (plan.outfit || []).map((item) => item.id || item._id || item).filter(Boolean);

const overlapCount = (left, right) => {
  const rightIds = new Set(planItemIds(right));
  return planItemIds(left).reduce((count, id) => count + (rightIds.has(id) ? 1 : 0), 0);
};

const distinctCategoryCount = (plan, itemIndex) => {
  const categories = new Set(
    planItemIds(plan)
      .map((id) => itemIndex.get(id)?.category)
      .filter(Boolean)
  );

  return categories.size;
};

export const selectDiversePlans = (plans, itemIndex, targetCount = 3) => {
  if (plans.length <= targetCount) {
    return plans.slice(0, targetCount);
  }

  const selected = [];
  const remaining = [...plans];

  remaining.sort((left, right) => distinctCategoryCount(right, itemIndex) - distinctCategoryCount(left, itemIndex));
  selected.push(remaining.shift());

  while (selected.length < targetCount && remaining.length > 0) {
    remaining.sort((left, right) => {
      const leftOverlap = selected.reduce((sum, plan) => sum + overlapCount(left, plan), 0);
      const rightOverlap = selected.reduce((sum, plan) => sum + overlapCount(right, plan), 0);

      if (leftOverlap !== rightOverlap) {
        return leftOverlap - rightOverlap;
      }

      return distinctCategoryCount(right, itemIndex) - distinctCategoryCount(left, itemIndex);
    });

    selected.push(remaining.shift());
  }

  return selected;
};
