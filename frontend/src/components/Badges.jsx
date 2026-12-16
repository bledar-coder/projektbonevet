import { conditionSlug } from '../lib/constants.js';

export function ConditionBadge({ condition }) {
  return (
    <span className={`cond-badge cond-${conditionSlug(condition)}`}>
      {condition}
    </span>
  );
}
