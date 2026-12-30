import { useEffect, useState } from 'react';

function AcademicRecordForm({
  initialData = null,
  onSubmit,
  onCancel,
  submitting = false,
  apiError = '',
}) {
  const [form, setForm] = useState({
    semester: initialData?.semester ?? 1,
    academicYear: initialData?.academicYear || '2025-26',
    sgpa: initialData?.sgpa ?? '',
    cgpa: initialData?.cgpa ?? '',
    backlogs: initialData?.backlogs ?? 0,
  });
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    setForm({
      semester: initialData?.semester ?? 1,
      academicYear: initialData?.academicYear || '2025-26',
      sgpa: initialData?.sgpa ?? '',
      cgpa: initialData?.cgpa ?? '',
      backlogs: initialData?.backlogs ?? 0,
    });
    setValidationError('');
  }, [initialData]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');

    const semester = Number(form.semester);
    const sgpa = Number(form.sgpa);
    const cgpa = Number(form.cgpa);
    const backlogs = Number(form.backlogs) || 0;

    if (!Number.isInteger(semester) || semester < 1 || semester > 12) {
      setValidationError('Semester must be a whole number between 1 and 12.');
      return;
    }
    if (!/^\d{4}-\d{2,4}$/.test(form.academicYear.trim())) {
      setValidationError('Academic year must be in YYYY-YY or YYYY-YYYY format (e.g., 2025-26).');
      return;
    }
    if (Number.isNaN(sgpa) || sgpa < 0 || sgpa > 10) {
      setValidationError('SGPA must be between 0 and 10.');
      return;
    }
    if (Number.isNaN(cgpa) || cgpa < 0 || cgpa > 10) {
      setValidationError('CGPA must be between 0 and 10.');
      return;
    }

    await onSubmit({
      semester,
      academicYear: form.academicYear.trim(),
      sgpa,
      cgpa,
      backlogs,
    });
  };

  const displayError = validationError || apiError;

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {displayError && (
        <div
          role="alert"
          className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
        >
          {displayError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
        <div>
          <label htmlFor="semester" className="block text-sm font-medium text-slate-700">
            Semester *
          </label>
          <input
            id="semester"
            name="semester"
            type="number"
            min="1"
            max="12"
            required
            value={form.semester}
            onChange={handleChange}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="academicYear" className="block text-sm font-medium text-slate-700">
            Academic Year *
          </label>
          <input
            id="academicYear"
            name="academicYear"
            type="text"
            required
            value={form.academicYear}
            onChange={handleChange}
            placeholder="2025-26"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="sgpa" className="block text-sm font-medium text-slate-700">
            SGPA (0–10) *
          </label>
          <input
            id="sgpa"
            name="sgpa"
            type="number"
            step="0.01"
            min="0"
            max="10"
            required
            value={form.sgpa}
            onChange={handleChange}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="cgpa" className="block text-sm font-medium text-slate-700">
            CGPA (0–10) *
          </label>
          <input
            id="cgpa"
            name="cgpa"
            type="number"
            step="0.01"
            min="0"
            max="10"
            required
            value={form.cgpa}
            onChange={handleChange}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="backlogs" className="block text-sm font-medium text-slate-700">
            Backlogs
          </label>
          <input
            id="backlogs"
            name="backlogs"
            type="number"
            min="0"
            value={form.backlogs}
            onChange={handleChange}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-3">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="px-5 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
        >
          {submitting
            ? 'Saving...'
            : initialData
            ? 'Update Record'
            : 'Add Semester Record'}
        </button>
      </div>
    </form>
  );
}

export default AcademicRecordForm;
