import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

function RecruiterDashboard() {
  const { user, refreshUser } = useAuth();
  const [companyName, setCompanyName] = useState(user?.companyName || '');
  const [contactName, setContactName] = useState(user?.name || '');
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadRecruiterDashboard = async () => {
      try {
        await api.get('/recruiter/dashboard');
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load recruiter dashboard.');
      }
    };
    loadRecruiterDashboard();
  }, []);

  const handleUpdateCompany = async (e) => {
    e.preventDefault();
    setStatusMsg('');
    setError('');
    setSaving(true);
    try {
      await api.patch(`/recruiter/company/${user.id}`, {
        companyName,
        name: contactName,
      });
      await refreshUser();
      setStatusMsg('Company profile updated.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update company profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">
          {user?.companyName || 'Company'} Recruiter Portal
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Recruiter: <span className="font-semibold">{user?.name}</span> &bull; {user?.email}
        </p>
      </section>

      <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm max-w-xl">
        <h2 className="text-lg font-semibold text-slate-900">Company Profile</h2>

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

        <form onSubmit={handleUpdateCompany} className="mt-4 space-y-4">
          <div>
            <label htmlFor="recruiter-company-name" className="block text-sm font-medium text-slate-700">
              Company Name
            </label>
            <input
              id="recruiter-company-name"
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="recruiter-contact-name" className="block text-sm font-medium text-slate-700">
              Recruiter Name
            </label>
            <input
              id="recruiter-contact-name"
              type="text"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Update Company Profile'}
          </button>
        </form>
      </section>
    </div>
  );
}

export default RecruiterDashboard;
