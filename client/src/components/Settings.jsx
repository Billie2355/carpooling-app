import { useState, useRef } from 'react';

const API = '/api';
const DAY_NAMES = { 0: 'ראשון', 1: 'שני', 2: 'שלישי', 3: 'רביעי', 4: 'חמישי' };
const WORK_DAYS = [0, 1, 2, 3, 4];

// Generate unique ID for new members
const generateUniqueId = () => `member_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

// Validation helpers
const validateName = (name) => {
  if (!name || !name.trim()) return 'שם הוא שדה חובה';
  if (name.trim().length < 2) return 'השם חייב להיות לפחות 2 תווים';
  return null;
};

const validateEmail = (email) => {
  if (!email || !email.trim()) return null; // Email is optional
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim())) return 'אנא הזן כתובת אימייל תקינה';
  return null;
};

const validatePhone = (phone) => {
  if (!phone || !phone.trim()) return null; // Phone is optional
  const phoneRegex = /^[\d\s\-\+\(\)]+$/;
  if (!phoneRegex.test(phone.trim())) return 'מספר הטלפון חייב להכיל רק ספרות ומקפים';
  const digitsOnly = phone.replace(/\D/g, '');
  if (digitsOnly.length < 9) return 'מספר הטלפון חייב להיות לפחות 9 ספרות';
  if (digitsOnly.length > 15) return 'מספר הטלפון חייב להיות עד 15 ספרות';
  return null;
};

export default function Settings({ members, settings, onBack, onMembersChange, onSettingsChange, showToast }) {
  const [tab, setTab] = useState('members'); // 'members' | 'schedule' | 'general'
  const [editingMember, setEditingMember] = useState(null); // null | member object
  const [isNew, setIsNew] = useState(false);
  const [localSettings, setLocalSettings] = useState(settings || {});
  const [dragOverPriority, setDragOverPriority] = useState(null);
  const dragPriorityItem = useRef(null);
  const fileInputRef = useRef(null);

  // ── Members Tab ──────────────────────────────────────────
  async function handleSaveMember() {
    // Validate name
    const nameError = validateName(editingMember.name);
    if (nameError) { showToast(nameError, 'error'); return; }
    
    // Validate email
    const emailError = validateEmail(editingMember.email);
    if (emailError) { showToast(emailError, 'error'); return; }
    
    // Validate phone
    const phoneError = validatePhone(editingMember.phone);
    if (phoneError) { showToast(phoneError, 'error'); return; }
    
    if (isNew) {editingMember.id = generateUniqueId();}
    const url = isNew ? `${API}/members` : `${API}/members/${editingMember.id}`;
    const method = isNew ? 'POST' : 'PUT';
    const r = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingMember),
    });
    if (r.ok) {
      showToast(isNew ? '✅ נוסף בהצלחה' : '✅ עודכן בהצלחה', 'success');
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
    return (localSettings.daySchedule?.[String(dayIdx)] || []);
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
      if (r.ok) {
        console.log('Schedule saved:', localSettings);
        showToast('✅ לוח הזמנים נשמר', 'success');
        onSettingsChange();
      } else {
        console.error('Save failed, status:', r.status);
        showToast('שגיאה בשמירה', 'error');
      }
    } catch (err) {
      console.error('Error saving schedule:', err);
      showToast('שגיאה בשמירה: ' + err.message, 'error');
    }
  }

  // ── General Tab ───────────────────────────────────────────
  async function handleSaveGeneral() {
    try {
      const r = await fetch(`${API}/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(localSettings),
      });
      if (r.ok) {
        showToast('✅ הגדרות נשמרו', 'success');
        onSettingsChange();
      } else {
        console.error('Save failed, status:', r.status);
        showToast('שגיאה בשמירה', 'error');
      }
    } catch (err) {
      console.error('Error saving general settings:', err);
      showToast('שגיאה בשמירה: ' + err.message, 'error');
    }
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
    if (d.success) showToast('✅ מייל בדיקה נשלח!', 'success');
    else showToast('שגיאה: ' + d.error, 'error');
  }

  // ── Render ────────────────────────────────────────────────
  return (
    <div className="settings-page">
      <div className="settings-header">
        <button className="btn-back" onClick={onBack}>←</button>
        <h2>⚙️ הגדרות</h2>
      </div>

      <div className="settings-tabs">
        <button className={`settings-tab${tab === 'members' ? ' active' : ''}`} onClick={() => setTab('members')}>👥 נוסעים</button>
        <button className={`settings-tab${tab === 'schedule' ? ' active' : ''}`} onClick={() => setTab('schedule')}>📅 עדיפויות</button>
        <button className={`settings-tab${tab === 'general' ? ' active' : ''}`} onClick={() => setTab('general')}>🔧 כללי</button>
      </div>

      <div className="settings-content">

        {/* ── MEMBERS TAB ── */}
        {tab === 'members' && (
          <>
            {editingMember ? (
              <div className="member-editor">
                <div className="member-editor-header">
                  <h3>{isNew ? 'הוספת נוסע/ת' : 'עריכת נוסע/ת'}</h3>
                  <div className="editor-actions">
                    <button className="btn-primary" onClick={handleSaveMember}>שמור</button>
                    <button className="btn-danger" onClick={() => setEditingMember(null)}>ביטול</button>
                  </div>
                </div>

                {/* Avatar upload */}
                <div className="avatar-upload-area">
                  <div
                    className="avatar-preview"
                    style={{ background: editingMember.color }}
                    onClick={() => fileInputRef.current?.click()}
                    title="לחץ להעלאת תמונה"
                  >
                    {editingMember.avatar
                      ? <img src={editingMember.avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                      : (editingMember.name?.slice(0, 2) || '?')}
                  </div>
                  <div>
                    <div className="avatar-upload-hint">לחץ על האווטאר להעלאת תמונה</div>
                    <div className="avatar-upload-hint" style={{ marginTop: 4 }}>מקסימום 1MB · JPG / PNG</div>
                    {editingMember.avatar && (
                      <button className="btn-small-remove" style={{ marginTop: 6 }} onClick={() => setEditingMember(p => ({ ...p, avatar: null }))}>
                        הסר תמונה
                      </button>
                    )}
                  </div>
                  <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarUpload} />
                </div>

                <div className="field-group">
                  <div className="field-row">
                    <label>שם</label>
                    <input value={editingMember.name} onChange={e => setEditingMember(p => ({ ...p, name: e.target.value }))} placeholder="שם הנוסע/ת" />
                  </div>
                  <div className="field-row">
                    <label>מייל</label>
                    <input type="email" value={editingMember.email} onChange={e => setEditingMember(p => ({ ...p, email: e.target.value }))} placeholder="email@example.com" dir="ltr" />
                  </div>
                  <div className="field-row">
                    <label>טלפון</label>
                    <input value={editingMember.phone} onChange={e => setEditingMember(p => ({ ...p, phone: e.target.value }))} placeholder="05X-XXXXXXX" dir="ltr" />
                  </div>
                  <div className="field-row">
                    <label>צבע אווטאר</label>
                    <input type="color" value={editingMember.color} onChange={e => setEditingMember(p => ({ ...p, color: e.target.value }))} />
                  </div>
                </div>

                {!editingMember.isDriver && !isNew && (
                  <button className="btn-danger" onClick={() => handleDeleteMember(editingMember.id)}>
                    🗑️ מחק נוסע/ת
                  </button>
                )}
              </div>
            ) : (
              <>
                {members.map(member => (
                  <div key={member.id} className="member-card" onClick={() => { setEditingMember({ ...member }); setIsNew(false); }}>
                    <div className="avatar-preview" style={{ background: member.color, width: 42, height: 42, fontSize: 14, flexShrink: 0, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, overflow: 'hidden' }}>
                      {member.avatar ? <img src={member.avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : member.name?.slice(0, 2)}
                    </div>
                    <div className="member-card-info">
                      <div className="member-card-name">{member.name}</div>
                      <div className="member-card-email">{member.email || 'אין מייל'}</div>
                    </div>
                    {member.isDriver && <span className="driver-badge">נהגת</span>}
                    <span style={{ color: '#636e72' }}>›</span>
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
          </>
        )}

        {/* ── SCHEDULE TAB ── */}
        {tab === 'schedule' && (
          <>
            <p style={{ fontSize: 13, color: '#636e72', marginBottom: 16 }}>
              גרור לשינוי סדר עדיפויות. הנוסעים הראשונים ישובצו אוטומטית לפי מספר המושבים.
            </p>
            {WORK_DAYS.map(dayIdx => {
              const list = getPriorityList(dayIdx);
              const notInList = members.filter(m => !m.isDriver && !list.includes(m.id));
              return (
                <div key={dayIdx} className="priority-day">
                  <div className="priority-day-title">
                    <span style={{ fontSize: 18 }}>{'📅'}</span>
                    יום {DAY_NAMES[dayIdx]}
                  </div>
                  <ul className="priority-list">
                    {list.map((memberId, idx) => {
                      const m = members.find(x => x.id === memberId);
                      const isOver = dragOverPriority?.dayIdx === dayIdx && dragOverPriority?.itemIdx === idx;
                      return (
                        <li
                          key={memberId}
                          className={`priority-item${isOver ? ' drag-over-priority' : ''}`}
                          draggable
                          onDragStart={() => handlePriorityDragStart(dayIdx, idx)}
                          onDragOver={e => handlePriorityDragOver(e, dayIdx, idx)}
                          onDrop={() => handlePriorityDrop(dayIdx, idx)}
                        >
                          <div className="priority-num">{idx + 1}</div>
                          <div className="priority-color-dot" style={{ background: m?.color || '#888' }} />
                          <span className="priority-member-name">{m?.name || memberId}</span>
                          <button className="btn-small-remove" onClick={() => handleRemoveFromPriority(dayIdx, memberId)}>✕</button>
                        </li>
                      );
                    })}
                  </ul>
                  {notInList.length > 0 && (
                    <div className="priority-add-row">
                      <select
                        defaultValue=""
                        onChange={e => { handleAddToPriority(dayIdx, e.target.value); e.target.value = ''; }}
                      >
                        <option value="" >+ הוסף נוסע/ת ליום זה</option>
                        {notInList.map(m => (
                          <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              );
            })}
            <button className="btn-primary" onClick={handleSaveSchedule} style={{ width: '100%', marginTop: 8 }}>
              💾 שמור לוח עדיפויות
            </button>
          </>
        )}

        {/* ── GENERAL TAB ── */}
        {tab === 'general' && (
          <>
            <div className="settings-section-title">פרטי נסיעה</div>
            <div className="field-group">
              <div className="general-row">
                <div className="field-row">
                  <label>שעת יציאה</label>
                  <input
                    type="time"
                    value={localSettings.departureTime || '07:30'}
                    onChange={e => setLocalSettings(p => ({ ...p, departureTime: e.target.value }))}
                    dir="ltr"
                  />
                </div>
                <div className="field-row">
                  <label>מושבים בנסיעה</label>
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
            <div className="field-group">
              <div className="field-row">
                <label>שעת שליחת מיילים (ערב לפני הנסיעה)</label>
                <select
                  value={localSettings.emailSendHour ?? 20}
                  onChange={e => setLocalSettings(p => ({ ...p, emailSendHour: parseInt(e.target.value) }))}
                >
                  {[16,17,18,19,20,21,22].map(h => (
                    <option key={h} value={h}>{h}:00</option>
                  ))}
                </select>
              </div>
              <div className="field-row">
                <label>כתובת URL של האפליקציה (מופיעה בלינקים במייל)</label>
                <input
                  value={localSettings.appUrl || 'http://localhost:3001'}
                  onChange={e => setLocalSettings(p => ({ ...p, appUrl: e.target.value }))}
                  placeholder="http://localhost:3001"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="field-group">
              <button className="btn-primary" onClick={handleSaveGeneral}>💾 שמור הגדרות</button>
              <button
                className="btn-reset"
                style={{ background: 'rgba(116,185,255,0.1)', color: '#74b9ff', border: '1.5px solid rgba(116,185,255,0.3)', borderRadius: 10, padding: '11px', fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}
                onClick={handleTestEmail}
              >
                📧 שלח מייל בדיקה
              </button>
            </div>

            <div className="settings-section-title" style={{ marginTop: 24 }}>מידע</div>
            <div style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 10, padding: 14, fontSize: 13, color: '#636e72', lineHeight: 1.7 }}>
              <p>🚗 <strong>ניהול נסיעות</strong></p>
              <p>מיילי אישור נשלחים אוטומטית בשעה שהגדרת, ערב לפני כל יום עבודה.</p>
              <p>כשנוסע/ת מבטל/ת — המערכת מוצאת את הבא/ה בתור ושולחת לו/ה מייל הזמנה.</p>
            </div>
          </>
        )}

      </div>
    </div>
  );
}
