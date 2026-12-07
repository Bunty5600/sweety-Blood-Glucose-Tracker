const { SLOT_LABELS } = require('./slots');

function serializeReading(reading) {
  return {
    id: reading.id,
    date: reading.readingDate.toISOString().slice(0, 10),
    slot: reading.slot,
    slotLabel: SLOT_LABELS[reading.slot],
    value: reading.value,
    createdAt: reading.createdAt,
    updatedAt: reading.updatedAt,
  };
}

module.exports = { serializeReading };
