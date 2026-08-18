import { useState, useEffect, useCallback } from 'react';
import CarView from './components/CarView';
import DayNav from './components/DayNav';
import Bench from './components/Bench';
import Settings from './components/Settings';
import settingsIcon from '../assets/images/settings.png';

const API = '/api';

function todayStr() {
  return new Date().toISOString().split('T')[0];
}

function nextWorkday(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  d.setDate(d.getDate() + 1);
  while (d.getDay() === 5 || d.getDay() === 6) d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

function prevWorkday(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  d.setDate(d.getDate() - 1);
  while (d.getDay() === 5 || d.getDay() === 6) d.setDate(d.getDate() - 1);
  return d.toISOString().split('T')[0];
}

export default function App() {
  const [currentDate, setCurrentDate] = useState(todayStr);
  const [ride, setRide] = useState(null);
  const [members, setMembers] = useState([]);
  const [settings, setSettings] = useState(null);
  const [view, setView] = useState('car');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [dragItem, setDragItem] = useState(null);

  const showToast = (msg, type = 'info') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchRide = useCallback(async (date) => {
    setLoading(true);
    try {
      const r = await fetch(`${API}/rides/${date}`);
      setRide(await r.json());
    } catch { showToast('שגיאה בטעינת הנסיעה', 'error'); }
    finally { setLoading(false); }
  }, []);

  const fetchMembers = useCallback(async () => {
    const r = await fetch(`${API}/members`);
    setMembers(await r.json());
  }, []);

  const fetchSettings = useCallback(async () => {
    const r = await fetch(`${API}/settings`);
    setSettings(await r.json());
  }, []);

  useEffect(() => {
    fetchMembers();
    fetchSettings();
  }, []);

  useEffect(() => {
    fetchRide(currentDate);
  }, [currentDate]);

  const getMember = (id) => members.find(m => m.id === id);

  const handleDropOnSeat = async (seatIndex) => {
    if (!dragItem) return;
    const { memberId, source } = dragItem;
    if (source === seatIndex) { setDragItem(null); return; }

    setLoading(true);
    try {
      const r = await fetch(`${API}/rides/${currentDate}/seat/${seatIndex}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberId }),
      });
      setRide(await r.json());
    } catch { showToast('שגיאה בעדכון מושב', 'error'); }
    finally { setLoading(false); setDragItem(null); }
  };

  const handleDropOnBench = async () => {
    if (!dragItem || dragItem.source === 'bench') { setDragItem(null); return; }
    const seatIndex = dragItem.source;
    setLoading(true);
    try {
      const r = await fetch(`${API}/rides/${currentDate}/seat/${seatIndex}`, {
        method: 'DELETE',
      });
      setRide(await r.json());
      showToast('הוסר מהמושב', 'info');
    } catch { showToast('שגיאה', 'error'); }
    finally { setLoading(false); setDragItem(null); }
  };

  const handleToggleDriver = async () => {
    const active = !ride.driverActive;
    try {
      const r = await fetch(`${API}/rides/${currentDate}/driver`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active }),
      });
      setRide(await r.json());
      showToast(active ? 'הנסיעה פעילה' : 'הנסיעה בוטלה', active ? 'success' : 'error');
    } catch { showToast('שגיאה', 'error'); }
  };

  const handleSendEmails = async () => {
    showToast('שולח מיילים...', 'info');
    try {
      const r = await fetch(`${API}/email/send/${currentDate}`, { method: 'POST' });
      const data = await r.json();
      if (data.error) throw new Error(data.error);
      showToast(`נשלחו ${data.sent} מיילים בהצלחה`, 'success');
      fetchRide(currentDate);
    } catch (e) { showToast('שגיאה בשליחת מיילים: ' + e.message, 'error'); }
  };

  const handleResetRide = async () => {
    if (!confirm('לאפס את הנסיעה לפי ברירת המחדל?')) return;
    const r = await fetch(`${API}/rides/${currentDate}/reset`, { method: 'POST' });
    setRide(await r.json());
    showToast('הנסיעה אופסה', 'info');
  };

  const benchMembers = (() => {
    if (!ride) return [];
    const { dayPriority = [], seats = [], statuses = {} } = ride;
    const inSeats = new Set(seats.filter(Boolean));
    return dayPriority
      .filter(id => !inSeats.has(id) && statuses[id] !== 'cancelled')
      .map(getMember)
      .filter(Boolean);
  })();

  const allRideMembers = (() => {
    if (!ride) return [];
    const { dayPriority = [] } = ride;
    return dayPriority.map(getMember).filter(Boolean);
  })();

  const isPast = currentDate < todayStr();
  const isToday = currentDate === todayStr();
  const driver = members.find(m => m.isDriver);

  if (view === 'settings') {
    return (
      <>
        <Settings
          members={members}
          settings={settings}
          onBack={() => { setView('car'); fetchMembers(); fetchSettings(); }}
          onMembersChange={fetchMembers}
          onSettingsChange={fetchSettings}
          showToast={showToast}
        />
        {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
      </>
    );
  }

  const confirmedCount = ride ? Object.values(ride.statuses || {}).filter(s => s === 'confirmed').length : 0;
  const cancelledCount = ride ? Object.values(ride.statuses || {}).filter(s => s === 'cancelled').length : 0;
  const pendingCount   = ride ? Object.values(ride.statuses || {}).filter(s => s === 'pending').length : 0;

  return (
    <div className="app-layout">

      {/* Right sidebar */}
      <div className="app-sidebar">
        {driver && (
          <div
            className="sidebar-driver-avatar"
            style={{ background: driver.color || '#888' }}
            onClick={() => setView('settings')}
            title={driver.name}
          >
            {driver.avatar
              ? <img src={driver.avatar} alt={driver.name} />
              : driver.name?.slice(0, 2) || '?'
            }
          </div>
        )}

        <button className="sidebar-settings-btn" onClick={() => setView('settings')} title="הגדרות">
          <img src={settingsIcon} alt="הגדרות" />
        </button>

        {driver && (
          <div className="sidebar-driver-label">
            נהג/ת: {driver.name}
          </div>
        )}
      </div>

      <div className="app-main">
        <DayNav
          currentDate={currentDate}
          onPrev={() => setCurrentDate(prevWorkday(currentDate))}
          onNext={() => setCurrentDate(nextWorkday(currentDate))}
          onToday={() => setCurrentDate(todayStr())}
          isToday={isToday}
        />

        {ride && (
          <>
            {!ride.driverActive && (
              <div className="no-ride-banner">אין נסיעה היום</div>
            )}

            <CarView
              ride={ride}
              members={members}
              getMember={getMember}
              dragItem={dragItem}
              setDragItem={setDragItem}
              onDropOnSeat={handleDropOnSeat}
              isPast={isPast}
            />

            <div className="bench-section">
              <div className="bench-label">ממתינים לנסיעה</div>
              <Bench
                members={benchMembers}
                allRideMembers={allRideMembers}
                statuses={ride.statuses}
                dragItem={dragItem}
                setDragItem={setDragItem}
                onDropOnBench={handleDropOnBench}
                isPast={isPast}
              />
            </div>

            {!isPast && (
              <div className="action-bar">
                <div className="driver-toggle-row">
                  <button
                    className={`btn-driver-confirm${ride.driverActive ? ' active' : ''}`}
                    onClick={() => !ride.driverActive && handleToggleDriver()}
                  >
                    <span className="driver-toggle-icon">✓</span>
                    אני נוסעת מחר
                  </button>
                  <button
                    className={`btn-driver-cancel${!ride.driverActive ? ' active' : ''}`}
                    onClick={() => ride.driverActive && handleToggleDriver()}
                  >
                    <span className="driver-toggle-icon">✗</span>
                    אני לא נוסעת מחר
                  </button>
                </div>

                <div className="action-row">
                  <button className="btn-email" onClick={handleSendEmails} disabled={!ride.driverActive}>
                    שלח מיילים לאישור
                  </button>
                  <button className="btn-reset" onClick={handleResetRide}>
                    אפס נסיעה
                  </button>
                </div>
              </div>
            )}

            {ride.emailsSent && (
              <div className="email-status-bar">
                מיילים נשלחו: {confirmedCount} אישר - {cancelledCount} ביטל - {pendingCount} ממתינים
              </div>
            )}
          </>
        )}
      </div>

      
      {loading && <div className="loading-overlay"><div className="spinner" /></div>}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}
