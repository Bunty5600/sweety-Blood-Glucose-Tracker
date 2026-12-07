const { serializeReading } = require('../src/utils/serializers');

describe('serializeReading', () => {
  test('formats the reading date and excludes userId', () => {
    const reading = {
      id: 'reading-id',
      userId: 'user-id',
      readingDate: new Date('2026-10-15T00:00:00.000Z'),
      slot: 'MORNING',
      value: 110,
      createdAt: new Date('2026-10-15T08:00:00.000Z'),
      updatedAt: new Date('2026-10-15T08:00:00.000Z'),
    };

    expect(serializeReading(reading)).toEqual({
      id: 'reading-id',
      date: '2026-10-15',
      slot: 'MORNING',
      slotLabel: 'Morning (fasting)',
      value: 110,
      createdAt: reading.createdAt,
      updatedAt: reading.updatedAt,
    });
    expect(serializeReading(reading)).not.toHaveProperty('userId');
  });
});
