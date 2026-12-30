import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import StudentProfileForm from '../../components/forms/StudentProfileForm';
import {
  getStudentProfile,
  updateStudentProfile,
} from '../../services/studentService';

function EditStudentProfile() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const data = await getStudentProfile();
        setProfile(data.profile);
      } catch (err) {
        setApiError(
          err.response?.data?.message || 'Unable to load placement profile.'
        );
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  const handleUpdate = async (payload) => {
    setSubmitting(true);
    setApiError('');
    setSuccessMsg('');
    try {
      const data = await updateStudentProfile(payload);
      setSuccessMsg(data.message);
      setTimeout(() => navigate('/student/profile'), 800);
    } catch (err) {
      setApiError(
        err.response?.data?.message || 'Failed to update placement profile.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-sm text-slate-600">
        Loading profile editor...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 space-y-4">
        <p className="text-sm text-red-700">{apiError || 'Profile not found.'}</p>
        <Link
          to="/student/profile"
          className="inline-block px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold"
        >
          Go to Profile Setup
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Edit Placement Profile
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Keep your USN, contact info, and academic scores up to date.
          </p>
        </div>
        <Link
          to="/student/profile"
          className="text-sm font-medium text-indigo-600 hover:underline"
        >
          Back to Profile
        </Link>
      </div>

      {successMsg && (
        <div
          role="status"
          className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800"
        >
          {successMsg}
        </div>
      )}

      <StudentProfileForm
        initialData={profile}
        onSubmit={handleUpdate}
        submitting={submitting}
        submitLabel="Update Placement Profile"
        apiError={apiError}
      />
    </div>
  );
}

export default EditStudentProfile;
