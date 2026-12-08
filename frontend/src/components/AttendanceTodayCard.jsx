import { useState } from 'react';
import { LogIn, LogOut } from 'lucide-react';
import { attendanceApi } from '../api/attendanceApi';
import { useToast } from '../context/useToast';
import { formatDate, formatMinutes, formatTime } from '../utils/format';
import Button from './Button';
import StatusBadge from './StatusBadge';

const TITLES = {
  NOT_CHECKED_IN: 'You have not checked in today',
  CHECKED_IN: 'You are checked in',
  CHECKED_OUT: 'You are done for today',
};

/** Today's attendance with the Check in and Check out button. `today` comes from the dashboard. */
export default function AttendanceTodayCard({ today, onChanged }) {
  const toast = useToast();
  const [acting, setActing] = useState(false);

  async function run(action, message) {
    setActing(true);
    try {
      await action();
      toast.success(message);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setActing(false);
      onChanged();
    }
  }

  const { date, timezone, state, record } = today;

  let action;
  if (state === 'NOT_CHECKED_IN') {
    action = (
      <Button icon={LogIn} loading={acting} onClick={() => run(attendanceApi.checkIn, 'You are checked in.')}>
        Check in
      </Button>
    );
  } else if (state === 'CHECKED_IN') {
    action = (
      <Button icon={LogOut} loading={acting} onClick={() => run(attendanceApi.checkOut, 'You are checked out. See you tomorrow!')}>
        Check out
      </Button>
    );
  } else {
    action = <span className="badge badge-success">Attendance complete</span>;
  }

  return (
    <div className="card today-card">
      <div>
        <p className="form-hint">{formatDate(date)} · {timezone}</p>
        <h2 className="today-title">{TITLES[state]}</h2>

        {record && (
          <div className="today-times">
            <div>
              <div className="time-block-label">Checked in</div>
              <div className="time-block-value">{formatTime(record.checkInLocal)}</div>
            </div>
            <div>
              <div className="time-block-label">Checked out</div>
              <div className="time-block-value">{formatTime(record.checkOutLocal)}</div>
            </div>
            {record.workedMinutes !== null && (
              <div>
                <div className="time-block-label">Worked</div>
                <div className="time-block-value">{formatMinutes(record.workedMinutes)}</div>
              </div>
            )}
            <div>
              <div className="time-block-label">Status</div>
              <StatusBadge status={record.status} />
            </div>
          </div>
        )}
      </div>
      <div>{action}</div>
    </div>
  );
}