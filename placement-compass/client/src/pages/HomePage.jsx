import { useEffect, useState } from 'react';
import { getHealthStatus } from '../services/healthService';

const plannedCapabilities = [
  {
    title: 'Student & Resume Profiles',
    description: 'Centralized student records, academic eligibility, and resume parsing.',
  },
  {
    title: 'Companies & Recruitment Drives',
    description: 'Manage visiting companies, job postings, and campus drive workflows.',
  },
  {
    title: 'Scheduling & Analytics',
    description: 'Automated interview scheduling, tracking, and placement insights.',
  },
];

function HomePage() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const checkBackend = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getHealthStatus();
      setHealth(data);
    } catch (err) {
      setHealth(null);
      setError(err.response?.data?.message || err.message || 'Unable to reach backend API');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkBackend();
  }, []);

  return (
    <div className="space-y-8">
      <section className="bg-white rounded-xl border border-slate-200 p-8 shadow-sm">
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 mb-4">
          Phase 1 &bull; Foundation Ready
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
          Welcome to Placement Compass
        </h1>
        <p className="mt-3 text-slate-600 max-w-2xl leading-relaxed">
          A centralized college placement management and automation platform built
          with the MERN stack. This Phase 1 foundation establishes routing,
          reusable layouts, and live API connectivity.
        </p>

        {/* Backend & Database Connection Status Card */}
        <div className="mt-6 p-4 rounded-lg border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              System Connection Status
            </p>
            {loading ? (
              <p className="text-sm font-medium text-slate-600">
                Checking backend API...
              </p>
            ) : error ? (
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
                <p className="text-sm font-medium text-red-700">
                  Backend Disconnected ({error})
                </p>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <span className="inline-flex items-center gap-2 font-medium text-emerald-700">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  Backend: Connected ({health?.service})
                </span>
                <span className="text-slate-400">|</span>
                <span
                  className={`font-medium ${
                    health?.database === 'connected'
                      ? 'text-emerald-700'
                      : 'text-amber-700'
                  }`}
                >
                  MongoDB: {health?.database}
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={checkBackend}
            disabled={loading}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {loading ? 'Checking...' : 'Refresh Status'}
          </button>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-800 mb-4">
          Platform Pillars
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {plannedCapabilities.map((item) => (
            <div
              key={item.title}
              className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm"
            >
              <h3 className="font-semibold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{item.description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default HomePage;
