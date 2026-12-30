import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  getAdminStudentById,
  updateAdminStudentStatus,
} from '../../services/studentService';

function StudentDetails() {
  const { id } = useParams();
  const [student, setStudent] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const loadStudent = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getAdminStudentById(id);
      setStudent(data.student);
      setRecords(data.academicRecords || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load student details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudent();
  }, [id]);

  const handleToggleStatus = async () => {
    if (!student) return;
    setError('');
    setStatusMsg('');
    try {
      const nextActive = !student.userId?.isActive;
      const res = await updateAdminStudentStatus(student._id, nextActive);
      setStatusMsg(res.message);
      await loadStudent();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update account status.');
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-sm text-slate-600">
        Loading student details...
      </div>
    );
  }

  if (error && !student) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 space-y-4">
        <p className="text-sm text-red-700">{error}</p>
        <Link to="/admin/students" className="text-sm font-medium text-indigo-600 hover:underline">
          Back to Students
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link to="/admin/students" className="text-sm font-medium text-indigo-600 hover:underline">
          &larr; Back to Manage Students
        </Link>
      </div>

      {statusMsg && (
        <div role="status" className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
          {statusMsg}
        </div>
      )}
      {error && (
        <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{student?.userId?.name}</h1>
          <p className="mt-1 text-sm text-slate-600">
            USN: <span className="font-mono font-semibold">{student?.usn}</span> &bull;{' '}
            {student?.userId?.email}
            {student?.userId?.department ? ` • ${student.userId.department}` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={handleToggleStatus}
          className={`px-4 py-2 rounded-lg text-sm font-semibold text-white cursor-pointer ${
            student?.userId?.isActive
              ? 'bg-red-600 hover:bg-red-700'
              : 'bg-emerald-600 hover:bg-emerald-700'
          }`}
        >
          {student?.userId?.isActive ? 'Deactivate Account' : 'Activate Account'}
        </button>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">Contact & Address</h2>
          <dl className="grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-slate-500">Phone</dt>
            <dd className="font-medium text-slate-900">{student?.phone}</dd>
            <dt className="text-slate-500">Date of Birth</dt>
            <dd className="font-medium text-slate-900">
              {student?.dateOfBirth ? new Date(student.dateOfBirth).toLocaleDateString() : '—'}
            </dd>
            <dt className="text-slate-500">Address</dt>
            <dd className="font-medium text-slate-900">
              {[
                student?.address?.street,
                student?.address?.city,
                student?.address?.state,
                student?.address?.postalCode,
              ]
                .filter(Boolean)
                .join(', ')}
            </dd>
          </dl>
        </section>

        <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">Academic Profile</h2>
          <dl className="grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-slate-500">Branch</dt>
            <dd className="font-medium text-slate-900">{student?.branch}</dd>
            <dt className="text-slate-500">Graduation Year</dt>
            <dd className="font-medium text-slate-900">{student?.graduationYear}</dd>
            <dt className="text-slate-500">Current CGPA</dt>
            <dd className="font-semibold text-indigo-700">{student?.currentCGPA}</dd>
            <dt className="text-slate-500">10th / 12th / Diploma</dt>
            <dd className="font-medium text-slate-900">
              {student?.tenthPercentage}% /{' '}
              {student?.twelfthPercentage !== null ? `${student.twelfthPercentage}%` : '—'} /{' '}
              {student?.diplomaPercentage !== null ? `${student.diplomaPercentage}%` : '—'}
            </dd>
            <dt className="text-slate-500">Active / History Backlogs</dt>
            <dd className="font-medium text-slate-900">
              {student?.activeBacklogs} / {student?.historyBacklogs}
            </dd>
          </dl>
        </section>
      </div>

      <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">
          Semester Academic Records
        </h2>
        {records.length === 0 ? (
          <p className="text-sm text-slate-500">No semester records recorded.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-4 font-medium">Semester</th>
                  <th className="py-2 pr-4 font-medium">Academic Year</th>
                  <th className="py-2 pr-4 font-medium">SGPA</th>
                  <th className="py-2 pr-4 font-medium">CGPA</th>
                  <th className="py-2 font-medium">Backlogs</th>
                </tr>
              </thead>
              <tbody>
                {records.map((rec) => (
                  <tr key={rec._id} className="border-b border-slate-100">
                    <td className="py-2.5 pr-4 font-medium text-slate-900">Sem {rec.semester}</td>
                    <td className="py-2.5 pr-4 text-slate-600">{rec.academicYear}</td>
                    <td className="py-2.5 pr-4 text-slate-900">{rec.sgpa}</td>
                    <td className="py-2.5 pr-4 font-semibold text-indigo-700">{rec.cgpa}</td>
                    <td className="py-2.5 text-slate-600">{rec.backlogs}</td>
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

export default StudentDetails;
