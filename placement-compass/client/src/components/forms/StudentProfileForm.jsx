import { useState } from 'react';

const formatDateInput = (value) => {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().split('T')[0];
};

function StudentProfileForm({
  initialData = null,
  onSubmit,
  submitting = false,
  submitLabel = 'Save Profile',
  apiError = '',
}) {
  const [form, setForm] = useState({
    usn: initialData?.usn || '',
    phone: initialData?.phone || '',
    dateOfBirth: formatDateInput(initialData?.dateOfBirth),
    street: initialData?.address?.street || '',
    city: initialData?.address?.city || '',
    state: initialData?.address?.state || '',
    postalCode: initialData?.address?.postalCode || '',
    branch: initialData?.branch || '',
    graduationYear: initialData?.graduationYear ?? new Date().getFullYear() + 1,
    tenthPercentage: initialData?.tenthPercentage ?? '',
    twelfthPercentage: initialData?.twelfthPercentage ?? '',
    diplomaPercentage: initialData?.diplomaPercentage ?? '',
    currentCGPA: initialData?.currentCGPA ?? '',
    activeBacklogs: initialData?.activeBacklogs ?? 0,
    historyBacklogs: initialData?.historyBacklogs ?? 0,
  });

  const [validationError, setValidationError] = useState('');

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');

    if (form.usn.trim().length < 5) {
      setValidationError('USN must be at least 5 characters.');
      return;
    }
    if (!/^\d{10}$/.test(form.phone.trim())) {
      setValidationError('Phone number must be exactly 10 digits.');
      return;
    }
    if (!form.dateOfBirth) {
      setValidationError('Date of birth is required.');
      return;
    }
    if (!form.city.trim() || !form.state.trim() || !form.postalCode.trim()) {
      setValidationError('City, state, and postal code are required.');
      return;
    }
    if (!form.branch.trim()) {
      setValidationError('Branch is required.');
      return;
    }

    const cgpa = Number(form.currentCGPA);
    if (Number.isNaN(cgpa) || cgpa < 0 || cgpa > 10) {
      setValidationError('Current CGPA must be between 0 and 10.');
      return;
    }

    const tenth = Number(form.tenthPercentage);
    if (Number.isNaN(tenth) || tenth < 0 || tenth > 100) {
      setValidationError('10th percentage must be between 0 and 100.');
      return;
    }

    const payload = {
      usn: form.usn.trim().toUpperCase(),
      phone: form.phone.trim(),
      dateOfBirth: form.dateOfBirth,
      address: {
        street: form.street.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        postalCode: form.postalCode.trim(),
      },
      branch: form.branch.trim(),
      graduationYear: Number(form.graduationYear),
      tenthPercentage: tenth,
      twelfthPercentage:
        form.twelfthPercentage === '' ? null : Number(form.twelfthPercentage),
      diplomaPercentage:
        form.diplomaPercentage === '' ? null : Number(form.diplomaPercentage),
      currentCGPA: cgpa,
      activeBacklogs: Number(form.activeBacklogs) || 0,
      historyBacklogs: Number(form.historyBacklogs) || 0,
    };

    await onSubmit(payload);
  };

  const displayError = validationError || apiError;

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {displayError && (
        <div
          role="alert"
          className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
        >
          {displayError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="usn" className="block text-sm font-medium text-slate-700">
            USN (University Seat Number) *
          </label>
          <input
            id="usn"
            name="usn"
            type="text"
            required
            value={form.usn}
            onChange={handleChange}
            placeholder="e.g., 1RV22CS001"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        <div>
          <label htmlFor="phone" className="block text-sm font-medium text-slate-700">
            Phone Number (10 digits) *
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            required
            value={form.phone}
            onChange={handleChange}
            placeholder="9876543210"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        <div>
          <label htmlFor="dateOfBirth" className="block text-sm font-medium text-slate-700">
            Date of Birth *
          </label>
          <input
            id="dateOfBirth"
            name="dateOfBirth"
            type="date"
            required
            value={form.dateOfBirth}
            onChange={handleChange}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        <div>
          <label htmlFor="branch" className="block text-sm font-medium text-slate-700">
            Branch *
          </label>
          <input
            id="branch"
            name="branch"
            type="text"
            required
            value={form.branch}
            onChange={handleChange}
            placeholder="e.g., Computer Science & Engineering"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-slate-800 mb-3">Address</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="street" className="block text-sm font-medium text-slate-700">
              Street
            </label>
            <input
              id="street"
              name="street"
              type="text"
              value={form.street}
              onChange={handleChange}
              placeholder="House / Street / Locality"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="city" className="block text-sm font-medium text-slate-700">
              City *
            </label>
            <input
              id="city"
              name="city"
              type="text"
              required
              value={form.city}
              onChange={handleChange}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="state" className="block text-sm font-medium text-slate-700">
              State *
            </label>
            <input
              id="state"
              name="state"
              type="text"
              required
              value={form.state}
              onChange={handleChange}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="postalCode" className="block text-sm font-medium text-slate-700">
              Postal Code *
            </label>
            <input
              id="postalCode"
              name="postalCode"
              type="text"
              required
              value={form.postalCode}
              onChange={handleChange}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-slate-800 mb-3">Academic Summary</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="graduationYear" className="block text-sm font-medium text-slate-700">
              Graduation Year *
            </label>
            <input
              id="graduationYear"
              name="graduationYear"
              type="number"
              required
              value={form.graduationYear}
              onChange={handleChange}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="currentCGPA" className="block text-sm font-medium text-slate-700">
              Current CGPA (0–10) *
            </label>
            <input
              id="currentCGPA"
              name="currentCGPA"
              type="number"
              step="0.01"
              min="0"
              max="10"
              required
              value={form.currentCGPA}
              onChange={handleChange}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="tenthPercentage" className="block text-sm font-medium text-slate-700">
              10th Percentage *
            </label>
            <input
              id="tenthPercentage"
              name="tenthPercentage"
              type="number"
              step="0.01"
              min="0"
              max="100"
              required
              value={form.tenthPercentage}
              onChange={handleChange}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="twelfthPercentage" className="block text-sm font-medium text-slate-700">
              12th Percentage
            </label>
            <input
              id="twelfthPercentage"
              name="twelfthPercentage"
              type="number"
              step="0.01"
              min="0"
              max="100"
              value={form.twelfthPercentage}
              onChange={handleChange}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="diplomaPercentage" className="block text-sm font-medium text-slate-700">
              Diploma Percentage
            </label>
            <input
              id="diplomaPercentage"
              name="diplomaPercentage"
              type="number"
              step="0.01"
              min="0"
              max="100"
              value={form.diplomaPercentage}
              onChange={handleChange}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="activeBacklogs" className="block text-sm font-medium text-slate-700">
              Active Backlogs
            </label>
            <input
              id="activeBacklogs"
              name="activeBacklogs"
              type="number"
              min="0"
              value={form.activeBacklogs}
              onChange={handleChange}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="historyBacklogs" className="block text-sm font-medium text-slate-700">
              History Backlogs
            </label>
            <input
              id="historyBacklogs"
              name="historyBacklogs"
              type="number"
              min="0"
              value={form.historyBacklogs}
              onChange={handleChange}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="px-5 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer"
        >
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}

export default StudentProfileForm;
