import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

function StudentDashboard() {
  const { user, refreshUser } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [name, setName] = useState(user?.name || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const { data } = await api.get('/student/dashboard');
        setDashboard(data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load student dashboard.');
      }
    };
    loadDashboard();
  }, []);

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setStatusMsg('');
    setError('');
    setSaving(true);
    try {
      await api.patch('/student/profile', { name, department });
      await refreshUser();
      setStatusMsg('Profile updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">
          Welcome, {user?.name}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Role: <span className="font-semibold capitalize">{user?.role}</span> &bull; Email: {user?.email}
        </p>

        {dashboard && (
          <div className="mt-5 p-4 rounded-lg border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-800">
                Placement Profile:{' '}
                <span
                  className={
                    dashboard.profileCompleted
                      ? 'text-emerald-700 font-semibold'
                      : 'text-amber-700 font-semibold'
                  }
                >
                  {!dashboard.hasProfile
                    ? 'Not Created'
                    : dashboard.profileCompleted
                    ? 'Complete'
                    : 'Incomplete'}
                </span>
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Semester records saved: {dashboard.academicRecordCount ?? 0}
              </p>
            </div>
            <div className="flex gap-2">
              <Link
                to="/student/profile"
                className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
              >
                {dashboard.hasProfile ? 'View Profile' : 'Create Profile'}
              </Link>
              <Link
                to="/student/academic-records"
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-white"
              >
                Academic Records
              </Link>
            </div>
          </div>
        )}

        {dashboard?.summary && (
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-xs font-medium text-slate-500 uppercase">Eligible Drives</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {dashboard.summary.eligibleDrives}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-xs font-medium text-slate-500 uppercase">Applications</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {dashboard.summary.applicationsSubmitted}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-xs font-medium text-slate-500 uppercase">Interviews</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {dashboard.summary.upcomingInterviews}
              </p>
            </div>
          </div>
        )}
      </section>

      <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm max-w-xl">
        <h2 className="text-lg font-semibold text-slate-900">My Profile</h2>

        {error && (
          <div role="alert" className="mt-3 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}
        {statusMsg && (
          <div role="status" className="mt-3 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
            {statusMsg}
          </div>
        )}

        <form onSubmit={handleProfileUpdate} className="mt-4 space-y-4">
          <div>
            <label htmlFor="profile-name" className="block text-sm font-medium text-slate-700">
              Full Name
            </label>
            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="profile-dept" className="block text-sm font-medium text-slate-700">
              Department
            </label>
            <input
              id="profile-dept"
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      </section>
    </div>
  );
}

export default StudentDashboard;
