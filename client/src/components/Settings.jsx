import { useState, useRef } from 'react';
import smallArrow from '../../assets/images/small-arrow.png';

const API = '/api';
const DAY_NAMES = { 0: 'ראשון', 1: 'שני', 2: 'שלישי', 3: 'רביעי', 4: 'חמישי' };
const WORK_DAYS = [0, 1, 2, 3, 4];

const generateUniqueId = () => `member_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

const validateName = (name) => {
  if (!name || !name.trim()) return 'שם הוא שדה חובה';
  if (name.trim().length < 2) return 'השם חייב להיות לפחות 2 תווים';
  return null;
};
const validateEmail = (email) => {
  if (!email || !email.trim()) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'אנא הזן כתובת אימייל תקינה';
  return null;
};
const validatePhone = (phone) => {
  if (!phone || !phone.trim()) return null;
  if (!/^[\d\s\-\+\(\)]+$/.test(phone.trim())) return 'מספר הטלפון חייב להכיל רק ספרות ומקפים';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 9) return 'מספר הטלפון חייב להיות לפחות 9 ספרות';
  if (digits.length > 15) return 'מספר הטלפון חייב להיות עד 15 ספרות';
  return null;
};

export default function Settings({ members, settings, onBack, onMembersChange, onSettingsChange, showToast }) {
  const [tab, setTab] = useState('members');
  const [editingMember, setEditingMember] = useState(null);
  const [isNew, setIsNew] = useState(false);
  const [localSettings, setLocalSettings] = useState(settings || {});
  const [dragOverPriority, setDragOverPriority] = useState(null);
  const [scheduleAddPopup, setScheduleAddPopup] = useState(null); // dayIdx or null
  const dragPriorityItem = useRef(null);
  const fileInputRef = useRef(null);
  const departureTime = localSettings.departureTime || '07:30';
  const [departureHour = '07', departureMinute = '30'] = departureTime.split(':');

  // ── Members Tab ──────────────────────────────────────────
  async function handleSaveMember() {
    const nameError = validateName(editingMember.name);
    if (nameError) { showToast(nameError, 'error'); return; }
    const emailError = validateEmail(editingMember.email);
    if (emailError) { showToast(emailError, 'error'); return; }
    const phoneError = validatePhone(editingMember.phone);
    if (phoneError) { showToast(phoneError, 'error'); return; }

    if (isNew) editingMember.id = generateUniqueId();
    const url = isNew ? `${API}/members` : `${API}/members/${editingMember.id}`;
    const r = await fetch(url, {
      method: isNew ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingMember),
    });
    if (r.ok) {
      showToast(isNew ? 'נוסף בהצלחה' : 'עודכן בהצלחה', 'success');
      setEditingMember(null);
      onMembersChange();
    } else {
      showToast('שגיאה בשמירה', 'error');
    }
  }

  async function handleDeleteMember(id) {
    if (!confirm('למחוק את החבר/ה?')) return;
    await fetch(`${API}/members/${id}`, { method: 'DELETE' });
    showToast('נמחק', 'info');
    setEditingMember(null);
    onMembersChange();
  }

  function handleAvatarUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 1_000_000) { showToast('התמונה גדולה מדי (מקסימום 1MB)', 'error'); return; }
    const reader = new FileReader();
    reader.onload = ev => setEditingMember(prev => ({ ...prev, avatar: ev.target.result }));
    reader.readAsDataURL(file);
  }

  // ── Schedule Tab ─────────────────────────────────────────
  function getPriorityList(dayIdx) {
    return localSettings.daySchedule?.[String(dayIdx)] || [];
  }
  function setPriorityList(dayIdx, list) {
    setLocalSettings(prev => ({
      ...prev,
      daySchedule: { ...prev.daySchedule, [String(dayIdx)]: list },
    }));
  }

  function handlePriorityDragStart(dayIdx, itemIdx) {
    dragPriorityItem.current = { dayIdx, itemIdx };
  }
  function handlePriorityDragOver(e, dayIdx, itemIdx) {
    e.preventDefault();
    setDragOverPriority({ dayIdx, itemIdx });
  }
  function handlePriorityDrop(dayIdx, toIdx) {
    if (!dragPriorityItem.current) return;
    const { dayIdx: fromDay, itemIdx: fromIdx } = dragPriorityItem.current;
    if (fromDay !== dayIdx || fromIdx === toIdx) { setDragOverPriority(null); return; }
    const list = [...getPriorityList(dayIdx)];
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    setPriorityList(dayIdx, list);
    setDragOverPriority(null);
    dragPriorityItem.current = null;
  }
  function handleAddToPriority(dayIdx, memberId) {
    if (!memberId) return;
    const list = getPriorityList(dayIdx);
    if (list.includes(memberId)) { showToast('כבר ברשימה', 'error'); return; }
    setPriorityList(dayIdx, [...list, memberId]);
    setScheduleAddPopup(null);
  }
  function handleRemoveFromPriority(dayIdx, memberId) {
    setPriorityList(dayIdx, getPriorityList(dayIdx).filter(id => id !== memberId));
  }

  async function handleSaveSchedule() {
    try {
      const r = await fetch(`${API}/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(localSettings),
      });
      if (r.ok) { showToast('השיבוץ נשמר', 'success'); onSettingsChange(); }
      else showToast('שגיאה בשמירה', 'error');
    } catch (err) { showToast('שגיאה: ' + err.message, 'error'); }
  }

  // ── General Tab ───────────────────────────────────────────
  async function handleSaveGeneral() {
    try {
      const r = await fetch(`${API}/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(localSettings),
      });
      if (r.ok) { showToast('הגדרות נשמרו', 'success'); onSettingsChange(); }
      else showToast('שגיאה בשמירה', 'error');
    } catch (err) { showToast('שגיאה: ' + err.message, 'error'); }
  }

  async function handleTestEmail() {
    const email = prompt('כתובת מייל לבדיקה:');
    if (!email) return;
    showToast('שולח מייל בדיקה...', 'info');
    const r = await fetch(`${API}/email/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const d = await r.json();
    if (d.success) showToast('מייל בדיקה נשלח!', 'success');
    else showToast('שגיאה: ' + d.error, 'error');
  }

  function handleDepartureTimePartChange(part, value) {
    const hour = part === 'hour' ? value : departureHour;
    const minute = part === 'minute' ? value : departureMinute;
    setLocalSettings(p => ({ ...p, departureTime: `${hour}:${minute}` }));
  }

  // ── Render ────────────────────────────────────────────────
  return (
    <div className="settings-page">

      {/* Tab bar */}
      <div className="settings-tab-bar">
        <div className="settings-tab-container">
          <button className={`settings-tab${tab === 'members' ? ' active' : ''}`} onClick={() => setTab('members')}>נוסעים</button>
          <button className={`settings-tab${tab === 'schedule' ? ' active' : ''}`} onClick={() => setTab('schedule')}>שיבוץ</button>
          <button className={`settings-tab${tab === 'general' ? ' active' : ''}`} onClick={() => setTab('general')}>כללי</button>
        </div>
        <button className="settings-back-btn" onClick={onBack} title="חזור">›</button>
      </div>

      <div className="settings-content">

        {/* ── MEMBERS TAB ── */}
        {tab === 'members' && (
          <div className="members-tab-panel">
            {editingMember ? (
              <div className="member-editor">
                <div className="member-editor-top">
                  {/* Avatar + upload hint on the right */}
                  <div className="member-editor-avatar-wrap">
                    <div
                      className="member-editor-avatar"
                      style={{ background: editingMember.color }}
                      onClick={() => fileInputRef.current?.click()}
                      title="לחץ להעלאת תמונה"
                    >
                      {editingMember.avatar
                        ? <img src={editingMember.avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                        : editingMember.name?.slice(0, 2) || '?'
                      }
                    </div>
                    <div className="avatar-upload-hint">לחץ על הפרופיל להעלאת תמונה</div>
                    <div className="avatar-upload-hint">JPG/PNG – 1MB מקסימום</div>
                    {editingMember.avatar && (
                      <button
                        style={{ fontSize: 11, color: '#e74c3c', background: 'none', border: 'none', cursor: 'pointer', marginTop: 4, fontFamily: 'inherit' }}
                        onClick={() => setEditingMember(p => ({ ...p, avatar: null }))}
                      >
                        הסר תמונה
                      </button>
                    )}
                    <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarUpload} />
                  </div>

                  {/* Save / Cancel on the left */}
                  <div style={{ flex: 1 }}>
                    <div className="member-editor-actions">
                      <button className="btn-save" onClick={handleSaveMember}>שמור</button>
                      <button className="btn-cancel-edit" onClick={() => setEditingMember(null)}>ביטול</button>
                    </div>
                  </div>
                </div>

                {/* Fields */}
                <div className="field-row">
                  <label className="field-label">:שם</label>
                  <input
                    className="field-input"
                    value={editingMember.name}
                    onChange={e => setEditingMember(p => ({ ...p, name: e.target.value }))}
                    placeholder="שם הנוסע/ת"
                  />
                </div>
                <div className="field-row">
                  <label className="field-label">:מייל</label>
                  <input
                    className="field-input"
                    type="email"
                    dir="ltr"
                    value={editingMember.email}
                    onChange={e => setEditingMember(p => ({ ...p, email: e.target.value }))}
                    placeholder="email@example.com"
                  />
                </div>
                <div className="field-row">
                  <label className="field-label">:טלפון</label>
                  <input
                    className="field-input"
                    dir="ltr"
                    value={editingMember.phone}
                    onChange={e => setEditingMember(p => ({ ...p, phone: e.target.value }))}
                    placeholder="05X-XXXXXXX"
                  />
                </div>
                <div className="field-row">
                  <label className="field-label">:צבע פרופיל</label>
                  <input
                    className="field-input"
                    type="color"
                    value={editingMember.color}
                    onChange={e => setEditingMember(p => ({ ...p, color: e.target.value }))}
                  />
                </div>

                {!editingMember.isDriver && !isNew && (
                  <button className="btn-delete-member" onClick={() => handleDeleteMember(editingMember.id)}>
                    מחק נוסע/ת
                  </button>
                )}
              </div>
            ) : (
              <>
                {members.map(member => (
                  <div
                    key={member.id}
                    className="member-list-item"
                    onClick={() => { setEditingMember({ ...member }); setIsNew(false); }}
                  >
                    <span className="member-list-chevron">‹</span>
                    <div className="member-list-info">
                      <div className="member-list-name">
                        {member.name}{member.isDriver ? ' (נהגת)' : ''}
                      </div>
                      <div className="member-list-email">{member.email || 'אין מייל'}</div>
                    </div>
                    <div className="member-list-avatar" style={{ background: member.color }}>
                      {member.avatar
                        ? <img src={member.avatar} alt={member.name} />
                        : member.name?.slice(0, 2)
                      }
                    </div>
                  </div>
                ))}
                <button
                  className="btn-add-member"
                  onClick={() => {
                    setEditingMember({ id: '', name: '', email: '', phone: '', isDriver: false, color: '#6c5ce7', avatar: null });
                    setIsNew(true);
                  }}
                >
                  + הוסף נוסע/ת
                </button>
              </>
            )}
          </div>
        )}

        {/* ── SCHEDULE TAB ── */}
        {tab === 'schedule' && (
          <>
            <div className="schedule-grid-container">
            <div className="schedule-grid">
              {WORK_DAYS.map(dayIdx => {
                const list = getPriorityList(dayIdx);
                const notInList = members.filter(m => !m.isDriver && !list.includes(m.id));
                return (
                  <div key={dayIdx} className="schedule-day-col">
                    <div className="schedule-day-header">{DAY_NAMES[dayIdx]}</div>
                    <div className="schedule-day-items">
                      {list.map((memberId, idx) => {
                        const m = members.find(x => x.id === memberId);
                        const isOver = dragOverPriority?.dayIdx === dayIdx && dragOverPriority?.itemIdx === idx;
                        return (
                          <div
                            key={memberId}
                            className={`schedule-item${isOver ? ' drag-over-priority' : ''}`}
                            draggable
                            onDragStart={() => handlePriorityDragStart(dayIdx, idx)}
                            onDragOver={e => handlePriorityDragOver(e, dayIdx, idx)}
                            onDrop={() => handlePriorityDrop(dayIdx, idx)}
                            onClick={() => handleRemoveFromPriority(dayIdx, memberId)}
                            title="לחץ להסרה"
                          >
                            <span className="schedule-item-num">{idx + 1}.</span>
                            <span className="schedule-item-dot" style={{ background: m?.color || '#888' }} />
                            <span className="schedule-item-name">{m?.name || memberId}</span>
                          </div>
                        );
                      })}
                    </div>
                    {notInList.length > 0 && (
                      <button className="schedule-add-btn" onClick={() => setScheduleAddPopup(dayIdx)}>
                        + הוסף
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            </div>

            <button className="btn-save-schedule" onClick={handleSaveSchedule}>
              שמור שיבוץ נוכחי
            </button>

            {/* Add member popup */}
            {scheduleAddPopup !== null && (
              <div className="schedule-add-popup" onClick={() => setScheduleAddPopup(null)}>
                <div className="schedule-add-popup-inner" onClick={e => e.stopPropagation()}>
                  <div className="schedule-add-popup-title">
                    הוסף ל{DAY_NAMES[scheduleAddPopup]}
                  </div>
                  {members
                    .filter(m => !m.isDriver && !getPriorityList(scheduleAddPopup).includes(m.id))
                    .map(m => (
                      <div key={m.id} className="schedule-popup-item" onClick={() => handleAddToPriority(scheduleAddPopup, m.id)}>
                        <span style={{ fontSize: 14 }}>{m.name}</span>
                        <div style={{
                          width: 28, height: 28, borderRadius: '50%', background: m.color,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 11, fontWeight: 700, color: '#fff', overflow: 'hidden', flexShrink: 0,
                        }}>
                          {m.avatar ? <img src={m.avatar} alt={m.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : m.name?.slice(0, 2)}
                        </div>
                      </div>
                    ))
                  }
                  <button className="schedule-popup-close" onClick={() => setScheduleAddPopup(null)}>סגור</button>
                </div>
              </div>
            )}
          </>
        )}

        {/* ── GENERAL TAB ── */}
        {tab === 'general' && (
          <div className="general-tab-panel">
            <div className="settings-section-title">פרטי נסיעה</div>

            <div className="two-col-row">
              <div>
                <div className="general-field">
                  <label>שעת יציאה:</label>
                </div>
                <div className="general-select-wrap time-select-wrap">
                  <span className="general-select-chevron">
                    <img src={smallArrow} alt="" aria-hidden="true" />
                  </span>
                  <div className="time-select-group" dir="ltr">
                    <select className="time-part-select" value={departureHour} onChange={e => handleDepartureTimePartChange('hour', e.target.value)}>
                      {Array.from({ length: 24 }, (_, h) => {
                        const v = String(h).padStart(2, '0');
                        return <option key={v} value={v}>{v}</option>;
                      })}
                    </select>
                    <span className="time-separator">:</span>
                    <select className="time-part-select" value={departureMinute} onChange={e => handleDepartureTimePartChange('minute', e.target.value)}>
                      {Array.from({ length: 60 }, (_, m) => {
                        const v = String(m).padStart(2, '0');
                        return <option key={v} value={v}>{v}</option>;
                      })}
                    </select>
                  </div>
                </div>
              </div>
              <div>
                <div className="general-field">
                  <label>מושבים בנסיעה:</label>
                </div>
                <div className="general-select-wrap">
                  <span className="general-select-chevron">
                    <img src={smallArrow} alt="" aria-hidden="true" />
                  </span>
                  <select
                    value={localSettings.carSeats || 4}
                    onChange={e => setLocalSettings(p => ({ ...p, carSeats: parseInt(e.target.value) }))}
                  >
                    <option value={2}>2</option>
                    <option value={3}>3</option>
                    <option value={4}>4</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="settings-section-title">הגדרות מייל</div>

            <div className="general-field">
              <label>שעת שליחת מיילים (יום לפני היציאה):</label>
            </div>
            <div className="general-select-wrap">
              <span className="general-select-chevron">
                <img src={smallArrow} alt="" aria-hidden="true" />
              </span>
              <select
                value={localSettings.emailSendHour ?? 20}
                onChange={e => setLocalSettings(p => ({ ...p, emailSendHour: parseInt(e.target.value) }))}
              >
                {[16,17,18,19,20,21,22].map(h => (
                  <option key={h} value={h}>{String(h).padStart(2,'0')}:30</option>
                ))}
              </select>
            </div>

            <div className="general-field" style={{ marginTop: 8 }}>
              <label>כתובת ה URL של האפליקציה (מופיע בלינקים במייל):</label>
            </div>
            <div className="general-select-wrap">
              <input
                value={localSettings.appUrl || 'http://localhost:3001'}
                onChange={e => setLocalSettings(p => ({ ...p, appUrl: e.target.value }))}
                placeholder="http://localhost:3001"
                className="url-select-input"
                dir="ltr"
              />
            </div>

            <button className="btn-save-general" onClick={handleSaveGeneral}>שמור הגדרות</button>
            <button className="btn-test-email" onClick={handleTestEmail}>שלח מייל בדיקה</button>
          </div>
        )}

      </div>
    </div>
  );
}
