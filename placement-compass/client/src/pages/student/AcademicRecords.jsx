import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AcademicRecordForm from '../../components/forms/AcademicRecordForm';
import {
  createAcademicRecord,
  deleteAcademicRecord,
  getAcademicRecords,
  updateAcademicRecord,
} from '../../services/studentService';

function AcademicRecords() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [profileMissing, setProfileMissing] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadRecords = async () => {
    setLoading(true);
    setApiError('');
    try {
      const data = await getAcademicRecords();
      setRecords(data.records || []);
      setProfileMissing(false);
    } catch (err) {
      if (err.response?.status === 404) {
        setProfileMissing(true);
      } else {
        setApiError(
          err.response?.data?.message || 'Unable to load academic records.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecords();
  }, []);

  const handleSave = async (payload) => {
    setSubmitting(true);
    setApiError('');
    setSuccessMsg('');
    try {
      if (editingRecord) {
        const data = await updateAcademicRecord(editingRecord._id, payload);
        setSuccessMsg(data.message);
        setEditingRecord(null);
      } else {
        const data = await createAcademicRecord(payload);
        setSuccessMsg(data.message);
      }
      await loadRecords();
    } catch (err) {
      setApiError(
        err.response?.data?.message || 'Failed to save academic record.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    setApiError('');
    setSuccessMsg('');
    try {
      const data = await deleteAcademicRecord(id);
      setSuccessMsg(data.message);
      if (editingRecord?._id === id) {
        setEditingRecord(null);
      }
      await loadRecords();
    } catch (err) {
      setApiError(
        err.response?.data?.message || 'Failed to delete academic record.'
      );
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-sm text-slate-600">
        Loading academic records...
      </div>
    );
  }

  if (profileMissing) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 shadow-sm space-y-4">
        <h1 className="text-xl font-bold text-slate-900">
          Placement Profile Required
        </h1>
        <p className="text-sm text-slate-600">
          Please create your student placement profile before adding semester-wise academic records.
        </p>
        <Link
          to="/student/profile"
          className="inline-block px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
        >
          Create Placement Profile
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">
          Semester Academic Records
        </h1>
        <p className="mt-1 mb-5 text-sm text-slate-600">
          Add, update, or remove your semester SGPA, CGPA, and backlog history.
        </p>

        {successMsg && (
          <div
            role="status"
            className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800"
          >
            {successMsg}
          </div>
        )}

        <AcademicRecordForm
          initialData={editingRecord}
          onSubmit={handleSave}
          onCancel={editingRecord ? () => setEditingRecord(null) : null}
          submitting={submitting}
          apiError={apiError}
        />
      </section>

      <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">
          Recorded Semesters
        </h2>

        {records.length === 0 ? (
          <p className="text-sm text-slate-500">No semester records added yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-4 font-medium">Semester</th>
                  <th className="py-2 pr-4 font-medium">Academic Year</th>
                  <th className="py-2 pr-4 font-medium">SGPA</th>
                  <th className="py-2 pr-4 font-medium">CGPA</th>
                  <th className="py-2 pr-4 font-medium">Backlogs</th>
                  <th className="py-2 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.map((rec) => (
                  <tr key={rec._id} className="border-b border-slate-100">
                    <td className="py-2.5 pr-4 font-semibold text-slate-900">
                      Sem {rec.semester}
                    </td>
                    <td className="py-2.5 pr-4 text-slate-600">{rec.academicYear}</td>
                    <td className="py-2.5 pr-4 text-slate-900">{rec.sgpa}</td>
                    <td className="py-2.5 pr-4 text-indigo-700 font-medium">{rec.cgpa}</td>
                    <td className="py-2.5 pr-4 text-slate-600">{rec.backlogs}</td>
                    <td className="py-2.5 text-right space-x-3">
                      <button
                        type="button"
                        onClick={() => setEditingRecord(rec)}
                        className="text-indigo-600 hover:underline font-medium cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(rec._id)}
                        className="text-red-600 hover:underline font-medium cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default AcademicRecords;
