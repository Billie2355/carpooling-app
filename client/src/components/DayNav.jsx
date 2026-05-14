const HEB_DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
const HEB_MONTHS = ['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'];

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  const day = HEB_DAYS[d.getDay()];
  return {
    line1: `יום ${day}`,
    line2: `${d.getDate()} ${HEB_MONTHS[d.getMonth()]} ${d.getFullYear()}`,
  };
}

export default function DayNav({ currentDate, onPrev, onNext, onToday, isToday }) {
  const { line1, line2 } = formatDate(currentDate);

  return (
    <div className="day-nav">
      <button className="day-nav-arrow" onClick={onNext} title="יום הבא">›</button>

      <div className="day-nav-center">
        <div className="day-nav-date">{line1}</div>
        <div className="day-nav-sub">{line2}</div>
        {!isToday && (
          <button className="day-nav-today-btn" onClick={onToday}>חזור להיום</button>
        )}
      </div>

      <button className="day-nav-arrow" onClick={onPrev} title="יום קודם">‹</button>
    </div>
  );
}
