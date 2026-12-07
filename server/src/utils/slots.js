const SLOT_LABELS = {
  MORNING: 'Morning (fasting)',
  AFTER_BREAKFAST: 'After breakfast',
  AFTER_LUNCH: 'After lunch',
  AFTER_DINNER: 'After dinner',
};

const SLOT_ORDER = [
  'MORNING',
  'AFTER_BREAKFAST',
  'AFTER_LUNCH',
  'AFTER_DINNER',
];

function isValidSlot(slot) {
  return SLOT_ORDER.includes(slot);
}

module.exports = { isValidSlot, SLOT_LABELS, SLOT_ORDER };
