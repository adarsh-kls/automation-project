import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import StudentProfileForm from '../../components/forms/StudentProfileForm';
import {
  createStudentProfile,
  getStudentProfile,
} from '../../services/studentService';

function StudentProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadProfile = async () => {
    setLoading(true);
    setApiError('');
    try {
      const data = await getStudentProfile();
      setProfile(data.profile);
      setNotFound(false);
    } catch (err) {
      if (err.response?.status === 404) {
        setNotFound(true);
        setProfile(null);
      } else {
        setApiError(
          err.response?.data?.message || 'Unable to load placement profile.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleCreate = async (payload) => {
    setSubmitting(true);
    setApiError('');
    setSuccessMsg('');
    try {
      const data = await createStudentProfile(payload);
      setProfile(data.profile);
      setNotFound(false);
      setSuccessMsg(data.message);
    } catch (err) {
      setApiError(
        err.response?.data?.message || 'Failed to create placement profile.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-sm text-slate-600">
        Loading placement profile...
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">
          Create Your Placement Profile
        </h1>
        <p className="mt-1 mb-6 text-sm text-slate-600">
          Complete your academic and contact details to become eligible for campus drives.
        </p>
        <StudentProfileForm
          onSubmit={handleCreate}
          submitting={submitting}
          submitLabel="Create Placement Profile"
          apiError={apiError}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {successMsg && (
        <div
          role="status"
          className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800"
        >
          {successMsg}
        </div>
      )}

      {apiError && (
        <div
          role="alert"
          className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
        >
          {apiError}
        </div>
      )}

      <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold text-slate-900">
              {profile?.userId?.name}
            </h1>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                profile?.profileCompleted
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              {profile?.profileCompleted ? 'Profile Complete' : 'Profile Incomplete'}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            USN: <span className="font-semibold text-slate-800">{profile?.usn}</span> &bull;{' '}
            {profile?.userId?.email}
            {profile?.userId?.department ? ` • ${profile.userId.department}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/student/academic-records"
            className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Academic Records
          </Link>
          <Link
            to="/student/profile/edit"
            className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
          >
            Edit Profile
          </Link>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">Personal & Contact</h2>
          <dl className="grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-slate-500">Phone</dt>
            <dd className="font-medium text-slate-900">{profile?.phone}</dd>
            <dt className="text-slate-500">Date of Birth</dt>
            <dd className="font-medium text-slate-900">
              {profile?.dateOfBirth
                ? new Date(profile.dateOfBirth).toLocaleDateString()
                : '—'}
            </dd>
            <dt className="text-slate-500">Address</dt>
            <dd className="font-medium text-slate-900">
              {[
                profile?.address?.street,
                profile?.address?.city,
                profile?.address?.state,
                profile?.address?.postalCode,
              ]
                .filter(Boolean)
                .join(', ')}
            </dd>
          </dl>
        </section>

        <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">Academic Summary</h2>
          <dl className="grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-slate-500">Branch</dt>
            <dd className="font-medium text-slate-900">{profile?.branch}</dd>
            <dt className="text-slate-500">Graduation Year</dt>
            <dd className="font-medium text-slate-900">{profile?.graduationYear}</dd>
            <dt className="text-slate-500">Current CGPA</dt>
            <dd className="font-semibold text-indigo-700">{profile?.currentCGPA}</dd>
            <dt className="text-slate-500">10th / 12th / Diploma</dt>
            <dd className="font-medium text-slate-900">
              {profile?.tenthPercentage}% /{' '}
              {profile?.twelfthPercentage !== null ? `${profile.twelfthPercentage}%` : '—'} /{' '}
              {profile?.diplomaPercentage !== null ? `${profile.diplomaPercentage}%` : '—'}
            </dd>
            <dt className="text-slate-500">Backlogs (Active / History)</dt>
            <dd className="font-medium text-slate-900">
              {profile?.activeBacklogs} / {profile?.historyBacklogs}
            </dd>
          </dl>
        </section>
      </div>
    </div>
  );
}

export default StudentProfile;
