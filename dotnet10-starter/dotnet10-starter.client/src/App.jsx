import { useCallback, useEffect, useState } from 'react'
import AccountForm from './AccountForm'
import { postAccountAction } from './accountApi'

function WeatherMark() {
    return (
        <svg aria-hidden="true" viewBox="0 0 40 40" fill="none" className="h-10 w-10">
            <rect width="40" height="40" rx="14" fill="#eaf2ff" />
            <path d="M11.5 24.5a5 5 0 0 1 5-5h.3a7 7 0 0 1 13.5 2.2 4.2 4.2 0 0 1-.5 8.4H16a4.5 4.5 0 0 1-4.5-5.6Z" fill="#fff" stroke="#4f83e3" strokeWidth="1.8" />
            <path d="M20 10.5v2m-6.7.8 1.4 1.4m11.9 0 1.4-1.4" stroke="#f4b942" strokeWidth="2" strokeLinecap="round" />
        </svg>
    );
}

function ForecastIcon({ summary }) {
    const condition = summary.toLowerCase();
    const isWarm = ['warm', 'balmy', 'hot', 'scorching'].some((word) => condition.includes(word));
    const isCold = ['freezing', 'bracing', 'chilly'].some((word) => condition.includes(word));
    const color = isWarm ? 'bg-amber-100 text-amber-600' : isCold ? 'bg-sky-100 text-sky-600' : 'bg-indigo-100 text-indigo-600';
    const icon = isWarm ? '☀' : isCold ? '❄' : '☁';

    return (
        <span aria-hidden="true" className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl ${color}`}>
            {icon}
        </span>
    );
}

function formatDay(date) {
    return new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(new Date(`${date}T12:00:00`));
}

function App() {
  const [account, setAccount] = useState()
  const [sessionError, setSessionError] = useState('')
  const [notice, setNotice] = useState('')
  const [signingOut, setSigningOut] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    async function restoreSession() {
      try {
        const response = await fetch('/api/auth/me', { signal: controller.signal })
        if (response.status === 401) {
          setAccount(null)
          return
        }
        if (!response.ok) {
          throw new Error('Session check failed.')
        }
        setAccount(await response.json())
      } catch {
        if (!controller.signal.aborted) {
          setSessionError('We couldn’t check your session. Refresh the page to try again.')
        }
      }
    }

    restoreSession()
    return () => controller.abort()
  }, [])

  const expireSession = useCallback(() => {
    setAccount(null)
    setSessionError('')
    setNotice('Your session ended. Sign in again to view the forecast.')
  }, [])

  async function signOut() {
    setSigningOut(true)
    setSessionError('')
    try {
      const response = await postAccountAction('sign-out')
      if (response.status === 401) {
        expireSession()
      } else if (response.ok) {
        setAccount(null)
        setNotice('You’re signed out.')
      } else {
        throw new Error('Sign-out failed.')
      }
    } catch {
      setSessionError('We couldn’t sign you out. Please try again.')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#f5f7fb] px-4 py-6 text-slate-900 sm:px-8 sm:py-10">
      <div className="mx-auto max-w-5xl">
        <header className="mb-12 flex flex-wrap items-center gap-3">
          <WeatherMark />
          <div>
            <p className="text-sm font-bold tracking-[0.16em] text-slate-800">DAYLIGHT</p>
            <p className="text-xs font-medium text-slate-500">A little forecast, a lot of clarity</p>
          </div>
          {account && (
            <div className="flex min-w-0 flex-wrap items-center gap-3 sm:ml-auto">
              <p className="break-all text-sm text-slate-700">{account.email}</p>
              <button type="button" onClick={signOut} disabled={signingOut}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60">
                {signingOut ? 'Signing out…' : 'Sign out'}
              </button>
            </div>
          )}
        </header>

        {sessionError && <p role="alert" className="mb-6 max-w-md rounded-xl bg-rose-50 p-4 text-sm text-rose-800">{sessionError}</p>}
        {account === undefined && !sessionError && <p role="status" className="text-sm text-slate-600">Checking your session…</p>}
        {account === null && <AccountForm onSignIn={setAccount} notice={notice} />}
        {account && <Forecast onSessionExpired={expireSession} />}
      </div>
    </main>
  )
}

function Forecast({ onSessionExpired }) {
    const [forecasts, setForecasts] = useState();
    const [error, setError] = useState('');

    useEffect(() => {
        const controller = new AbortController()

        async function loadForecast() {
            try {
                const response = await fetch('/weatherforecast', { signal: controller.signal });
                if (response.status === 401) {
                    onSessionExpired()
                    return
                }
                if (!response.ok) {
                    throw new Error('The forecast service is unavailable. Please try again shortly.');
                }
                setForecasts(await response.json());
            } catch {
                if (!controller.signal.aborted) {
                    setError('We couldn’t load the forecast. Refresh the page to try again.');
                }
            }
        }

        loadForecast();
        return () => controller.abort()
    }, [onSessionExpired]);

    const temperatures = forecasts?.map((forecast) => forecast.temperatureC) ?? [];
    const average = temperatures.length
        ? Math.round(temperatures.reduce((total, temperature) => total + temperature, 0) / temperatures.length)
        : null;

    return (
        <>
                <section className="mb-8 grid gap-8 md:grid-cols-[1fr_auto] md:items-end">
                    <div>
                        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-blue-600">Your local outlook</p>
                        <h1 className="max-w-2xl text-4xl font-semibold leading-tight tracking-tight text-slate-950 sm:text-5xl">
                            Make room for the weather.
                        </h1>
                        <p className="mt-4 max-w-xl text-base leading-7 text-slate-600">
                            A simple look at what the next few days have in store. Plan the week, one forecast at a time.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-sm">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{forecasts ? `${forecasts.length}-day outlook` : 'Forecast'}</p>
                        <p className="mt-1 text-lg font-semibold text-slate-900">{average === null ? (error ? 'Unavailable' : 'Loading…') : `${average}°C average`}</p>
                    </div>
                </section>

                <section aria-labelledby="forecast-heading" className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_18px_55px_-35px_rgba(15,23,42,0.3)]">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-8">
                        <div>
                            <h2 id="forecast-heading" className="text-lg font-semibold text-slate-900">Five day forecast</h2>
                            <p className="mt-1 text-sm text-slate-500">Temperature and conditions at a glance</p>
                        </div>
                        {forecasts && <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">Updated just now</span>}
                    </div>

                    {forecasts === undefined && !error && (
                        <div role="status" className="flex items-center gap-3 px-5 py-12 text-sm text-slate-600 sm:px-8">
                            <span className="h-5 w-5 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
                            Loading the latest forecast…
                        </div>
                    )}

                    {error && (
                        <div role="alert" className="m-5 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm leading-6 text-rose-800 sm:m-8">
                            {error}
                        </div>
                    )}

                    {forecasts && forecasts.length > 0 && (
                        <div className="divide-y divide-slate-100 px-5 sm:px-8">
                            {forecasts.map((forecast) => (
                                <article key={forecast.date} className="grid grid-cols-[auto_1fr_auto] items-center gap-4 py-5 sm:grid-cols-[1fr_1.4fr_1fr] sm:gap-6">
                                    <div className="flex items-center gap-3">
                                        <ForecastIcon summary={forecast.summary} />
                                        <div>
                                            <p className="font-semibold text-slate-900">{formatDay(forecast.date)}</p>
                                            <p className="text-xs text-slate-500">{new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(`${forecast.date}T12:00:00`))}</p>
                                        </div>
                                    </div>
                                    <p className="hidden text-sm font-medium text-slate-600 sm:block">{forecast.summary}</p>
                                    <div className="text-right">
                                        <p className="text-lg font-semibold text-slate-900">{forecast.temperatureC}°</p>
                                        <p className="text-xs text-slate-500">{forecast.temperatureF}°F</p>
                                    </div>
                                    <p className="col-span-3 -mt-2 pl-[60px] text-sm font-medium text-slate-600 sm:hidden">{forecast.summary}</p>
                                </article>
                            ))}
                        </div>
                    )}

                    {forecasts?.length === 0 && (
                        <p className="px-5 py-12 text-center text-sm text-slate-500 sm:px-8">No forecast data is available right now.</p>
                    )}
                </section>

                <footer className="py-7 text-center text-xs text-slate-400">Forecast data provided by your local Daylight demo service.</footer>
        </>
    );
}

export default App;
