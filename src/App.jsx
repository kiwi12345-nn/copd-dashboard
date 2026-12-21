import { useEffect, useState } from "react";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
const DEFAULT_PATIENT_ID = "P001";

function formatTime(value) {
  if (!value) return "---";

  const d = new Date(value);

  return d.toLocaleString("vi-VN", {
    hour12: false,
  });
}

function getAlertText(level) {
  const n = Number(level || 0);

  if (n === 0) return "BÌNH THƯỜNG / CHƯA CẢNH BÁO";
  if (n === 1) return "CẢNH BÁO NHẸ";
  if (n === 2) return "NGUY CƠ CAO";
  if (n === 3) return "KHẨN CẤP / SOS";

  return "KHÔNG XÁC ĐỊNH";
}

function getReadyText(ready) {
  return ready ? "ĐÃ ĐẶT TAY MAX30102" : "CHỜ ĐẶT TAY MAX30102";
}

function showValue(value) {
  if (value === null || value === undefined || value === "") return "---";
  return value;
}

function Card({ title, value, unit, note }) {
  return (
    <div className="card">
      <div className="card-title">{title}</div>

      <div className="card-value">
        {showValue(value)} <span>{unit}</span>
      </div>

      <div className="card-note">{note}</div>
    </div>
  );
}

function SimpleChart({ title, data, field, unit }) {
  const values = data
    .map((item) => Number(item[field] || 0))
    .filter((v) => Number.isFinite(v));

  if (values.length < 2) {
    return (
      <div className="chart-box">
        <h3>{title}</h3>
        <p>Chưa đủ dữ liệu để vẽ biểu đồ</p>
      </div>
    );
  }

  const width = 600;
  const height = 180;
  const padding = 25;

  const reversedValues = values.slice().reverse();

  const min = Math.min(...reversedValues);
  const max = Math.max(...reversedValues);
  const range = max - min || 1;

  const points = reversedValues
    .map((v, i) => {
      const x =
        padding +
        (i * (width - padding * 2)) / Math.max(reversedValues.length - 1, 1);

      const y =
        height - padding - ((v - min) * (height - padding * 2)) / range;

      return `${x},${y}`;
    })
    .join(" ");

  return (
    <div className="chart-box">
      <div className="chart-header">
        <h3>{title}</h3>
        <span>
          Min: {min} {unit} | Max: {max} {unit}
        </span>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="chart">
        <line
          x1={padding}
          y1={height - padding}
          x2={width - padding}
          y2={height - padding}
        />

        <line
          x1={padding}
          y1={padding}
          x2={padding}
          y2={height - padding}
        />

        <polyline points={points} />
      </svg>
    </div>
  );
}

export default function App() {
  const [latest, setLatest] = useState(null);
  const [history, setHistory] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [backendStatus, setBackendStatus] = useState(null);

  const [patientInput, setPatientInput] = useState(DEFAULT_PATIENT_ID);
  const [selectedPatientId, setSelectedPatientId] = useState(DEFAULT_PATIENT_ID);

  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(null);
  const [error, setError] = useState("");

  async function loadData() {
    try {
      setError("");

      const healthUrl = `${API_URL}/health`;
      const latestUrl = `${API_URL}/api/latest?patient_id=${selectedPatientId}`;
      const historyUrl = `${API_URL}/api/history?patient_id=${selectedPatientId}&limit=30`;
      const alertsUrl = `${API_URL}/api/alerts?patient_id=${selectedPatientId}&limit=20`;

      const [healthRes, latestRes, historyRes, alertsRes] = await Promise.all([
        fetch(healthUrl),
        fetch(latestUrl),
        fetch(historyUrl),
        fetch(alertsUrl),
      ]);

      const healthJson = await healthRes.json();

      let latestJson = null;
      let historyJson = [];
      let alertsJson = [];

      if (latestRes.ok) {
        latestJson = await latestRes.json();
      }

      if (historyRes.ok) {
        const data = await historyRes.json();
        historyJson = Array.isArray(data) ? data : [];
      }

      if (alertsRes.ok) {
        const data = await alertsRes.json();
        alertsJson = Array.isArray(data) ? data : [];
      }

      setBackendStatus(healthJson);
      setLatest(latestJson);
      setHistory(historyJson);
      setAlerts(alertsJson);
      setLastRefresh(new Date());
      setLoading(false);
    } catch (err) {
      console.error(err);
      setError("Không kết nối được Backend API");
      setLoading(false);
    }
  }

  useEffect(() => {
    // First load runs in a timeout so state is not set synchronously inside the effect.
    const first = setTimeout(loadData, 0);
    const timer = setInterval(loadData, 2000);

    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
    // loadData is recreated on every render; it only depends on selectedPatientId.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPatientId]);

  function handleChangePatient(e) {
    e.preventDefault();

    const id = patientInput.trim().toUpperCase();

    if (!id) return;

    setLatest(null);
    setHistory([]);
    setAlerts([]);
    setSelectedPatientId(id);
    setLoading(true);
  }

  const alertLevel = Number(latest?.alert_level || 0);

  return (
    <div className="page">
      <header className="header">
        <div>
          <h1>HỆ THỐNG GIÁM SÁT COPD</h1>
          <p>ESP32-S3 + MQTT + Backend + Supabase + Web Dashboard</p>
        </div>

        <div className="status-box">
          <div>
            Backend:{" "}
            <b>{backendStatus?.status === "OK" ? "ONLINE" : "OFFLINE"}</b>
          </div>

          <div>
            MQTT:{" "}
            <b>
              {backendStatus?.mqtt_connected ? "CONNECTED" : "DISCONNECTED"}
            </b>
          </div>

          <div>
            Cập nhật: {lastRefresh ? formatTime(lastRefresh) : "---"}
          </div>
        </div>
      </header>

      <section className="patient-switcher">
        <form onSubmit={handleChangePatient}>
          <div>
            <label>Mã bệnh nhân cần quan sát</label>
            <p>Nhập patient_id, ví dụ: P001, P002, P003</p>
          </div>

          <div className="patient-input-group">
            <input
              value={patientInput}
              onChange={(e) => setPatientInput(e.target.value)}
              placeholder="Nhập mã bệnh nhân..."
            />

            <button type="submit">Mở hệ thống</button>
          </div>
        </form>

        <div className="patient-current">
          Đang xem bệnh nhân: <b>{selectedPatientId}</b>
        </div>
      </section>

      {loading && <div className="notice">Đang tải dữ liệu...</div>}

      {error && <div className="error">{error}</div>}

      {!loading && !latest && !error && (
        <div className="notice">
          Chưa có dữ liệu cho bệnh nhân <b>{selectedPatientId}</b>
        </div>
      )}

      <section className={`alert-banner alert-${alertLevel}`}>
        <h2>{getAlertText(alertLevel)}</h2>
        <p>{latest?.alert_message || "Chưa có nội dung cảnh báo"}</p>
      </section>

      <section className="info-grid">
        <Card
          title="Nhịp thở RR"
          value={latest?.rr}
          unit="bpm"
          note="Đo từ Flex Sensor"
        />

        <Card
          title="SpO2"
          value={latest?.spo2}
          unit="%"
          note="Đo từ MAX30102"
        />

        <Card
          title="Nhịp tim HR"
          value={latest?.hr}
          unit="bpm"
          note="Đo từ MAX30102"
        />

        <Card
          title="Nhiệt độ"
          value={latest?.temperature}
          unit="°C"
          note="Đo từ NTC10K"
        />
      </section>

      <section className="device-section">
        <h2>Trạng thái thiết bị</h2>

        <div className="device-grid">
          <div>
            <b>Patient ID:</b> {selectedPatientId}
          </div>

          <div>
            <b>Device ID:</b> {latest?.device_id || "---"}
          </div>

          <div>
            <b>MAX30102:</b> {getReadyText(latest?.ready)}
          </div>

          <div>
            <b>Thời gian dữ liệu mới nhất:</b> {formatTime(latest?.timestamp)}
          </div>

          <div>
            <b>Flex Raw:</b> {showValue(latest?.flex_raw)}
          </div>

          <div>
            <b>Flex Filtered:</b> {showValue(latest?.flex_filtered)}
          </div>

          <div>
            <b>Flex Baseline:</b> {showValue(latest?.flex_baseline)}
          </div>

          <div>
            <b>Flex Delta:</b> {showValue(latest?.flex_delta)}
          </div>

          <div>
            <b>Alert Level:</b> {showValue(latest?.alert_level)}
          </div>

          <div>
            <b>Backend API:</b> {API_URL}
          </div>
        </div>
      </section>

      <section className="charts">
        <SimpleChart title="Biểu đồ RR" data={history} field="rr" unit="bpm" />

        <SimpleChart title="Biểu đồ HR" data={history} field="hr" unit="bpm" />

        <SimpleChart
          title="Biểu đồ SpO2"
          data={history}
          field="spo2"
          unit="%"
        />

        <SimpleChart
          title="Biểu đồ nhiệt độ"
          data={history}
          field="temperature"
          unit="°C"
        />
      </section>

      <section className="table-section">
        <h2>Dữ liệu gần nhất của bệnh nhân {selectedPatientId}</h2>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Patient</th>
                <th>RR</th>
                <th>HR</th>
                <th>SpO2</th>
                <th>Temp</th>
                <th>Ready</th>
                <th>Alert</th>
                <th>Message</th>
              </tr>
            </thead>

            <tbody>
              {history.length === 0 && (
                <tr>
                  <td colSpan="9">Chưa có dữ liệu</td>
                </tr>
              )}

              {history.map((row) => (
                <tr key={row.id}>
                  <td>{formatTime(row.timestamp)}</td>
                  <td>{row.patient_id || selectedPatientId}</td>
                  <td>{row.rr}</td>
                  <td>{row.hr}</td>
                  <td>{row.spo2}</td>
                  <td>{row.temperature}</td>
                  <td>{row.ready ? "TRUE" : "FALSE"}</td>
                  <td>{row.alert_level}</td>
                  <td>{row.alert_message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="table-section">
        <h2>Lịch sử cảnh báo của bệnh nhân {selectedPatientId}</h2>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Patient</th>
                <th>Mức</th>
                <th>Loại</th>
                <th>Nội dung</th>
              </tr>
            </thead>

            <tbody>
              {alerts.length === 0 && (
                <tr>
                  <td colSpan="5">Chưa có cảnh báo được lưu</td>
                </tr>
              )}

              {alerts.map((row) => (
                <tr key={row.alert_id}>
                  <td>{formatTime(row.timestamp)}</td>
                  <td>{row.patient_id || selectedPatientId}</td>
                  <td>{row.alert_level}</td>
                  <td>{row.alert_type}</td>
                  <td>{row.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
