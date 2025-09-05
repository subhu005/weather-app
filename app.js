// Your OpenWeatherMap API key (front-end use exposes keys; for production, proxy it server-side)
const API_KEY = "0094b8c1bbfe338403aaba4194b5f780";

const el = (id) => document.getElementById(id);
const cityInput = el("cityInput");
const searchForm = el("searchForm");
const sticker = el("sticker");
const cityName = el("cityName");
const temperature = el("temperature");
const description = el("description");
const feelsLike = el("feelsLike");
const humidity = el("humidity");
const wind = el("wind");
const clouds = el("clouds");
const statusArea = el("statusArea");
const spinner = el("spinner");
const geoBtn = el("geoBtn");
const fxRain = el("fx-rain");
const fxSnow = el("fx-snow");

// Map weather -> emoji sticker + theme + effects
function pickThemeAndEmoji(data){
  const id = data.weather?.[0]?.id ?? 800;
  const main = data.weather?.[0]?.main ?? "Clear";
  const desc = (data.weather?.[0]?.description ?? "clear sky").toLowerCase();
  const cloudPct = data.clouds?.all ?? 0;

  /** Weather condition groups:
   * 2xx Thunderstorm, 3xx Drizzle, 5xx Rain, 6xx Snow, 7xx Atmosphere (mist, smoke, etc.), 800 Clear, 80x Clouds
   */
  let emoji = "🌤️";
  let theme = "theme-clear";
  let rain = false, snow = false;

  if(id >= 200 && id < 300){ emoji = "⛈️"; theme = "theme-thunder"; }
  else if(id >= 300 && id < 400){ emoji = "🌦️"; theme = "theme-rain"; rain = true; }
  else if(id >= 500 && id < 600){ emoji = (id >= 500 && id < 505) ? "🌧️" : "🌧️"; theme = "theme-rain"; rain = true; }
  else if(id >= 600 && id < 700){ emoji = "❄️"; theme = "theme-snow"; snow = true; }
  else if(id >= 700 && id < 800){ emoji = "🌫️"; theme = "theme-mist"; }
  else if(id === 800){ emoji = "☀️"; theme = "theme-clear"; }
  else if(id > 800){
    if(cloudPct < 40) { emoji = "🌤️"; theme = "theme-clouds"; }
    else if(cloudPct < 75) { emoji = "⛅"; theme = "theme-clouds"; }
    else { emoji = "☁️"; theme = "theme-clouds"; }
  }

  // small easter vibes for hot/cold
  const tempC = Math.round(data.main?.temp ?? 0);
  if(tempC >= 38) emoji = "🥵";
  if(tempC <= 4) emoji = "🥶";

  return { emoji, theme, rain, snow, main, desc };
}

function setLoading(on){
  spinner.hidden = !on;
}

function setEffects({rain, snow}){
  fxRain.hidden = !rain;
  fxSnow.hidden = !snow;
}

function setTheme(theme){
  const body = document.body;
  body.classList.remove("theme-default","theme-clear","theme-clouds","theme-rain","theme-snow","theme-thunder","theme-mist");
  body.classList.add(theme);
}

function updateUI(data){
  const { emoji, theme, rain, snow } = pickThemeAndEmoji(data);
  sticker.textContent = emoji;
  setTheme(theme);
  setEffects({rain, snow});

  const name = `${data.name || "—"}${data.sys?.country ? ", " + data.sys.country : ""}`;
  cityName.textContent = name;

  const tempC = Math.round(data.main?.temp ?? 0);
  temperature.textContent = `${tempC}°C`;

  const feels = Math.round(data.main?.feels_like ?? tempC);
  feelsLike.textContent = `${feels}°C`;

  humidity.textContent = `${data.main?.humidity ?? 0}%`;
  wind.textContent = `${data.wind?.speed ?? 0} m/s`;
  clouds.textContent = `${data.clouds?.all ?? 0}%`;

  description.textContent = data.weather?.[0]?.description ?? "—";
  statusArea.textContent = "";
}

function showError(msg){
  statusArea.textContent = msg;
  statusArea.style.color = "var(--bad)";
}

async function fetchByCity(city){
  if(!city) return;
  setLoading(true);
  try{
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;
    const res = await fetch(url);
    if(!res.ok){
      if(res.status === 401){
        showError("API key error (401). Please verify your key.");
      }else if(res.status === 404){
        showError("City not found (404). Try another name.");
      }else{
        showError(`Error ${res.status}. Please try again.`);
      }
      return;
    }
    const data = await res.json();
    updateUI(data);
  }catch(err){
    showError("Network error. Check your internet connection.");
  }finally{
    setLoading(false);
  }
}

async function fetchByCoords(lat, lon){
  setLoading(true);
  try{
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;
    const res = await fetch(url);
    if(!res.ok){
      if(res.status === 401){
        showError("API key error (401). Please verify your key.");
      }else{
        showError(`Error ${res.status}. Please try again.`);
      }
      return;
    }
    const data = await res.json();
    updateUI(data);
  }catch{
    showError("Unable to fetch your location weather.");
  }finally{
    setLoading(false);
  }
}

// Events
searchForm.addEventListener("submit", (e)=>{
  e.preventDefault();
  fetchByCity(cityInput.value.trim());
});

geoBtn.addEventListener("click", ()=>{
  if(!("geolocation" in navigator)){
    showError("Geolocation not supported in your browser.");
    return;
  }
  statusArea.textContent = "Getting your location…";
  navigator.geolocation.getCurrentPosition(
    (pos)=>{
      const { latitude, longitude } = pos.coords;
      fetchByCoords(latitude, longitude);
    },
    (err)=>{
      showError("Location permission denied or unavailable.");
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
});

// Optional: try a default city on first load to show the UI
window.addEventListener("DOMContentLoaded", ()=>{
  statusArea.textContent = "Tip: try 'Bhubaneswar', 'Delhi', or tap 📍";
  // fetchByCity("Bhubaneswar");
});
