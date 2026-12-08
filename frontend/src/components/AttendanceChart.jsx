import { weekdayName } from '../utils/dates';

/** Seven bars, one per day. Each bar is split into on time, late and half day. */
export default function AttendanceChart({ days }) {
  const max = Math.max(1, ...days.map((day) => day.checkedIn));
  const description = days
    .map((day) => (day.workingDay || day.checkedIn > 0
      ? `${day.date}: ${day.checkedIn} checked in`
      : `${day.date}: not a working day`))
    .join('. ');

  return (
    <div>
      <div className="chart" role="img" aria-label={`Check-ins for the last 7 days. ${description}`}>
        {days.map((day) => {
          const showBar = day.workingDay || day.checkedIn > 0;
          return (
            <div key={day.date} className="chart-col">
              <div className="chart-bar-area">
                {showBar ? (
                  <div
                    className="chart-bar"
                    style={{ height: `${(day.checkedIn / max) * 100}%` }}
                    title={`${day.checkedIn} checked in: ${day.onTime} on time, ${day.late} late, ${day.halfDay} half day`}
                  >
                    <span className="chart-value">{day.checkedIn}</span>
                    {day.halfDay > 0 && <div className="chart-seg seg-half" style={{ flexGrow: day.halfDay }} />}
                    {day.late > 0 && <div className="chart-seg seg-late" style={{ flexGrow: day.late }} />}
                    {day.onTime > 0 && <div className="chart-seg seg-ontime" style={{ flexGrow: day.onTime }} />}
                  </div>
                ) : (
                  <span className="chart-off">Off</span>
                )}
              </div>
              <div className="chart-label">
                {weekdayName(day.date).slice(0, 3)}
                <small>{day.date.slice(8)}</small>
              </div>
            </div>
          );
        })}
      </div>

      <div className="legend" style={{ marginTop: 12 }}>
        <span><span className="legend-dot legend-ontime" />On time</span>
        <span><span className="legend-dot legend-late" />Late</span>
        <span><span className="legend-dot legend-half" />Half day</span>
      </div>
    </div>
  );
}