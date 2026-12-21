# COPD Dashboard

[![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)](https://vite.dev)

> 🇻🇳 **Tóm tắt:** Giao diện web theo dõi bệnh nhân COPD theo thời gian thực, viết bằng
> React + Vite. Trang đọc dữ liệu từ backend (nhịp thở, nhịp tim, SpO₂, nhiệt độ),
> vẽ biểu đồ và hiển thị mức cảnh báo 0–3. Đây là một phần của đồ án tốt nghiệp
> "Hệ thống cảnh báo sớm suy hô hấp cho bệnh nhân COPD".

A small web dashboard for my graduation project, a COPD patient monitoring
prototype. An ESP32-S3 device sends vital signs over MQTT to a Node.js backend;
this page reads them back through the backend's REST API and shows them live.

**Live demo:** https://copd-dashboard.vercel.app

> The backend runs on Render's free plan, which goes to sleep when nobody uses it.
> If the page shows `OFFLINE`, wait about a minute and it will switch to `ONLINE`
> by itself. The page shows no readings unless a device is sending data.

<!-- Add a screenshot: save it as docs/dashboard.png, then remove this line's comment marks.
![Dashboard screenshot](docs/dashboard.png)
-->

```mermaid
flowchart LR
    A[ESP32-S3 / simulator] -->|MQTT| B[Mosquitto]
    B --> C[Node.js backend]
    C --> D[(Supabase)]
    C -->|REST API| E[This dashboard]
```

The backend, Docker setup and CI live in
[copd-devops](https://github.com/kiwi12345-nn/copd-devops).

## Features

- Latest reading of **respiration rate (RR)**, **heart rate (HR)**, **SpO₂** and
  **temperature**, refreshed every 2 seconds.
- Four line charts of the last 30 readings. The charts are drawn with plain SVG,
  without a chart library.
- Alert level shown as text: 0 normal, 1 mild, 2 high risk, 3 emergency (SOS).
- Sensor status (finger placed on the MAX30102 or not) and backend health.
- Table of the latest readings and the latest alerts.
- Patient selector: type a patient ID to switch patient.

## Tech stack

React 19, Vite 8, plain CSS, ESLint. It uses the browser `fetch` API and has no
other runtime dependency.

## Run it locally

You need Node.js 20.19 or newer (or 22.12+) and a running backend (see
[copd-devops](https://github.com/kiwi12345-nn/copd-devops); its simulator can
generate test data).

```bash
git clone https://github.com/kiwi12345-nn/copd-dashboard.git
cd copd-dashboard
npm install
echo "VITE_API_URL=http://localhost:3000" > .env.local
npm run dev
```

Open the address that Vite prints (usually http://localhost:5173) and enter the
ID of a patient that exists in the database.

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Build to `dist/` |
| `npm run preview` | Serve the build |
| `npm run lint` | Run ESLint |

## API used

| Endpoint | Use |
|---|---|
| `GET /health` | Backend and MQTT status |
| `GET /api/latest?patient_id=` | Latest reading |
| `GET /api/history?patient_id=&limit=30` | Data for the charts and table |
| `GET /api/alerts?patient_id=&limit=20` | Recent alerts |

The API address comes from `VITE_API_URL` and falls back to `http://localhost:3000`.

## Known limitations

- It polls every 2 seconds instead of using WebSockets.
- There is no login screen. The read endpoints above have no authentication in
  the current backend, so use this dashboard only with demo or simulated data,
  never with real patient data.
- There are no automated tests yet.
- The interface text is in Vietnamese.
- `npm run lint` currently reports one error and one warning from the React Hooks
  rules in `src/App.jsx`. The build is not affected.
- The data is from a prototype and simulator, not clinical data. This project is
  not a medical device.

---
Ngo Thi Bich Ngoc | [GitHub](https://github.com/kiwi12345-nn) | ngtbng12@gmail.com
