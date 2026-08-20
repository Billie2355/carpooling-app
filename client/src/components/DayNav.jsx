import arrowImg from '../../assets/images/arrow.png';

const HEB_DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
const HEB_MONTHS = ['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'];

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  const day = HEB_DAYS[d.getDay()];
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `תכנון לקראת יום ${day} ${dd}.${mm}`;
}

export default function DayNav({ currentDate, onPrev, onNext, onToday, isToday }) {
  const label = formatDate(currentDate);

  return (
    <div className="day-nav">
      
      {/* Prev day arrow – rotated left (-90°) */}
      <button className="day-nav-arrow arrow-prev" onClick={onPrev} title="יום קודם">
        <img src={arrowImg} alt="קודם" />
      </button>

      <div className="day-nav-center">
        <div className="day-nav-date">{label}</div>
        {/* {!isToday && (
          <button className="day-nav-today-btn" onClick={onToday}>חזור להיום</button>
        )} */}
      </div>

      {/* Next day arrow – rotated right (90°) */}
      <button className="day-nav-arrow arrow-next" onClick={onNext} title="יום הבא">
        <img src={arrowImg} alt="הבא" />
      </button>
    </div>
  );
}
