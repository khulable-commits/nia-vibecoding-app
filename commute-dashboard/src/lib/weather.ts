export type WeatherInfo = { city: string; temp: number; apparent: number; rain: number; wind: number; pm10: number; sample: boolean }

const coords = { '서울': { latitude: 37.5665, longitude: 126.978 }, '판교': { latitude: 37.3947, longitude: 127.1112 } }
const fallback = (city: string): WeatherInfo => ({ city, temp: city === '서울' ? 8 : 7, apparent: 5, rain: 30, wind: 2.6, pm10: 42, sample: true })

export async function getWeather(city: '서울' | '판교'): Promise<WeatherInfo> {
  const point = coords[city]
  try {
    const [weatherRes, airRes] = await Promise.all([
      fetch(`https://api.open-meteo.com/v1/forecast?latitude=${point.latitude}&longitude=${point.longitude}&current=temperature_2m,apparent_temperature,wind_speed_10m&hourly=precipitation_probability&timezone=Asia%2FSeoul&forecast_days=1`),
      fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${point.latitude}&longitude=${point.longitude}&current=pm10&timezone=Asia%2FSeoul`),
    ])
    if (!weatherRes.ok || !airRes.ok) throw new Error('날씨 정보를 불러오지 못했습니다.')
    const weather = await weatherRes.json(); const air = await airRes.json()
    const hour = new Date().getHours()
    return { city, temp: Math.round(weather.current.temperature_2m), apparent: Math.round(weather.current.apparent_temperature), rain: weather.hourly.precipitation_probability?.[hour] ?? 0, wind: weather.current.wind_speed_10m, pm10: Math.round(air.current.pm10 ?? 0), sample: false }
  } catch { return fallback(city) }
}

export const dustLabel = (pm10: number) => pm10 > 80 ? '나쁨' : pm10 > 30 ? '보통' : '좋음'
