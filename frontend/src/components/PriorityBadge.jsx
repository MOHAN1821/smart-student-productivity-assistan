import { PRIORITY_STYLES } from '../utils/constants';

export default function PriorityBadge({ priority }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${PRIORITY_STYLES[priority] || ''}`}>
      {priority}
    </span>
  );
}
