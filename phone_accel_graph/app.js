const statusEl = document.getElementById("status");
const xVal = document.getElementById("xVal");
const yVal = document.getElementById("yVal");
const zVal = document.getElementById("zVal");
const mVal = document.getElementById("mVal");

const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");
const clearBtn = document.getElementById("clearBtn");
const csvBtn = document.getElementById("csvBtn");

const MAX_POINTS = 250;
let running = false;
let startTime = null;
let rows = [];

const chart = new Chart(document.getElementById("accelChart"), {
  type: "line",
  data: {
    labels: [],
    datasets: [
      { label: "X", data: [], borderWidth: 2, pointRadius: 0, tension: 0.15 },
      { label: "Y", data: [], borderWidth: 2, pointRadius: 0, tension: 0.15 },
      { label: "Z", data: [], borderWidth: 2, pointRadius: 0, tension: 0.15 },
      { label: "합성", data: [], borderWidth: 2, pointRadius: 0, tension: 0.15 }
    ]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    interaction: {
      intersect: false,
      mode: "index"
    },
    scales: {
      x: {
        ticks: {
          maxTicksLimit: 8,
          color: "#9ba8bd"
        },
        grid: {
          color: "rgba(255,255,255,0.06)"
        }
      },
      y: {
        ticks: {
          color: "#9ba8bd"
        },
        grid: {
          color: "rgba(255,255,255,0.06)"
        }
      }
    },
    plugins: {
      legend: {
        labels: {
          color: "#dbe7ff"
        }
      }
    }
  }
});

function setStatus(text, mode = "") {
  statusEl.textContent = text;
  statusEl.className = "status";
  if (mode) statusEl.classList.add(mode);
}

function num(v) {
  return Number.isFinite(v) ? v : 0;
}

function pushLimited(arr, value) {
  arr.push(value);
  if (arr.length > MAX_POINTS) arr.shift();
}

function updateChart(t, x, y, z, m) {
  pushLimited(chart.data.labels, `${t.toFixed(2)}s`);
  pushLimited(chart.data.datasets[0].data, x);
  pushLimited(chart.data.datasets[1].data, y);
  pushLimited(chart.data.datasets[2].data, z);
  pushLimited(chart.data.datasets[3].data, m);
  chart.update("none");
}

function onMotion(event) {
  if (!running) return;

  const acc = event.accelerationIncludingGravity || event.acceleration;
  if (!acc) return;

  const now = performance.now();
  if (startTime === null) startTime = now;

  const t = (now - startTime) / 1000;
  const x = num(acc.x);
  const y = num(acc.y);
  const z = num(acc.z);
  const m = Math.sqrt(x * x + y * y + z * z);

  xVal.textContent = x.toFixed(3);
  yVal.textContent = y.toFixed(3);
  zVal.textContent = z.toFixed(3);
  mVal.textContent = m.toFixed(3);

  rows.push({
    time_sec: t.toFixed(4),
    x: x.toFixed(6),
    y: y.toFixed(6),
    z: z.toFixed(6),
    magnitude: m.toFixed(6)
  });

  updateChart(t, x, y, z, m);
}

async function startSensor() {
  if (!("DeviceMotionEvent" in window)) {
    setStatus("가속도계 미지원", "err");
    alert("이 브라우저는 DeviceMotionEvent를 지원하지 않습니다.");
    return;
  }

  try {
    // iPhone/iPad 계열 대응. 갤럭시는 보통 이 과정 없이 바로 동작.
    if (typeof DeviceMotionEvent.requestPermission === "function") {
      const permission = await DeviceMotionEvent.requestPermission();
      if (permission !== "granted") {
        setStatus("권한 거부", "err");
        return;
      }
    }

    running = true;
    startTime = null;
    window.addEventListener("devicemotion", onMotion);
    setStatus("수집 중", "run");
  } catch (err) {
    console.error(err);
    setStatus("실행 실패", "err");
    alert("센서 실행 실패: " + err.message);
  }
}

function stopSensor() {
  running = false;
  window.removeEventListener("devicemotion", onMotion);
  setStatus("정지");
}

function clearData() {
  rows = [];
  startTime = null;

  chart.data.labels = [];
  chart.data.datasets.forEach(ds => ds.data = []);
  chart.update();

  xVal.textContent = "0.000";
  yVal.textContent = "0.000";
  zVal.textContent = "0.000";
  mVal.textContent = "0.000";
}

function downloadCsv() {
  if (rows.length === 0) {
    alert("저장할 데이터가 없습니다.");
    return;
  }

  const header = "time_sec,x,y,z,magnitude\n";
  const body = rows
    .map(r => `${r.time_sec},${r.x},${r.y},${r.z},${r.magnitude}`)
    .join("\n");

  const blob = new Blob([header + body], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  a.href = url;
  a.download = `phone_accel_${stamp}.csv`;
  a.click();

  URL.revokeObjectURL(url);
}

startBtn.addEventListener("click", startSensor);
stopBtn.addEventListener("click", stopSensor);
clearBtn.addEventListener("click", clearData);
csvBtn.addEventListener("click", downloadCsv);
