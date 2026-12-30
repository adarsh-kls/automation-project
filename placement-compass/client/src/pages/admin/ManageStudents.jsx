import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  getAdminStudents,
  getAdminStudentStats,
  updateAdminStudentStatus,
} from '../../services/studentService';

function ManageStudents() {
  const [students, setStudents] = useState([]);
  const [stats, setStats] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const [filters, setFilters] = useState({
    search: '',
    department: '',
    branch: '',
    graduationYear: '',
    minCgpa: '',
    maxCgpa: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
    page: 1,
    limit: 10,
  });

  const loadData = useCallback(async (activeFilters) => {
    setLoading(true);
    setError('');
    try {
      const [listRes, statsRes] = await Promise.all([
        getAdminStudents(activeFilters),
        getAdminStudentStats(),
      ]);
      setStudents(listRes.students || []);
      setPagination(listRes.pagination || { page: 1, totalPages: 1, total: 0 });
      setStats(statsRes.stats || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load student records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(filters);
  }, [filters, loadData]);

  const handleFilterChange = (e) => {
    setFilters((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
      page: 1,
    }));
  };

  const handleResetFilters = () => {
    setFilters({
      search: '',
      department: '',
      branch: '',
      graduationYear: '',
      minCgpa: '',
      maxCgpa: '',
      sortBy: 'createdAt',
      sortOrder: 'desc',
      page: 1,
      limit: 10,
    });
  };

  const handleToggleStatus = async (student) => {
    setError('');
    setStatusMsg('');
    const nextActive = !student.userId?.isActive;
    try {
      const res = await updateAdminStudentStatus(student._id, nextActive);
      setStatusMsg(res.message);
      await loadData(filters);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update student status.');
    }
  };

  return (
    <div className="space-y-6">
      <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">Manage Students</h1>
        <p className="mt-1 text-sm text-slate-600">
          Search, filter, inspect placement profiles, and activate or deactivate student accounts.
        </p>

        {stats && (
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-xs font-medium text-slate-500 uppercase">Total Accounts</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{stats.totalStudentUsers}</p>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-xs font-medium text-slate-500 uppercase">Completed Profiles</p>
              <p className="mt-1 text-2xl font-bold text-emerald-700">{stats.completedProfiles}</p>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-xs font-medium text-slate-500 uppercase">Average CGPA</p>
              <p className="mt-1 text-2xl font-bold text-indigo-700">{stats.averageCGPA}</p>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-xs font-medium text-slate-500 uppercase">Active Backlogs</p>
              <p className="mt-1 text-2xl font-bold text-amber-700">
                {stats.studentsWithActiveBacklogs}
              </p>
            </div>
          </div>
        )}
      </section>

      <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <input
            type="text"
            name="search"
            value={filters.search}
            onChange={handleFilterChange}
            placeholder="Search name or USN..."
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
          />
          <input
            type="text"
            name="department"
            value={filters.department}
            onChange={handleFilterChange}
            placeholder="Department"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="text"
            name="branch"
            value={filters.branch}
            onChange={handleFilterChange}
            placeholder="Branch"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="number"
            name="graduationYear"
            value={filters.graduationYear}
            onChange={handleFilterChange}
            placeholder="Grad Year"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <input
              type="number"
              step="0.1"
              min="0"
              max="10"
              name="minCgpa"
              value={filters.minCgpa}
              onChange={handleFilterChange}
              placeholder="Min CGPA"
              className="w-1/2 rounded-lg border border-slate-300 px-2 py-2 text-sm"
            />
            <input
              type="number"
              step="0.1"
              min="0"
              max="10"
              name="maxCgpa"
              value={filters.maxCgpa}
              onChange={handleFilterChange}
              placeholder="Max CGPA"
              className="w-1/2 rounded-lg border border-slate-300 px-2 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm">
            <label htmlFor="sortBy" className="text-slate-600">Sort by:</label>
            <select
              id="sortBy"
              name="sortBy"
              value={filters.sortBy}
              onChange={handleFilterChange}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
            >
              <option value="createdAt">Newest</option>
              <option value="currentCGPA">CGPA</option>
              <option value="graduationYear">Graduation Year</option>
              <option value="usn">USN</option>
            </select>
            <select
              name="sortOrder"
              value={filters.sortOrder}
              onChange={handleFilterChange}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
            >
              <option value="desc">Desc</option>
              <option value="asc">Asc</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleResetFilters}
            className="text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>

        {error && (
          <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}
        {statusMsg && (
          <div role="status" className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
            {statusMsg}
          </div>
        )}

        {loading ? (
          <p className="text-sm text-slate-500 py-4">Loading students...</p>
        ) : students.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">No student profiles match your criteria.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-4 font-medium">Name</th>
                  <th className="py-2 pr-4 font-medium">USN</th>
                  <th className="py-2 pr-4 font-medium">Branch</th>
                  <th className="py-2 pr-4 font-medium">Grad Year</th>
                  <th className="py-2 pr-4 font-medium">CGPA</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s._id} className="border-b border-slate-100">
                    <td className="py-2.5 pr-4 font-medium text-slate-900">
                      {s.userId?.name || '—'}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-slate-700">{s.usn}</td>
                    <td className="py-2.5 pr-4 text-slate-600">{s.branch}</td>
                    <td className="py-2.5 pr-4 text-slate-600">{s.graduationYear}</td>
                    <td className="py-2.5 pr-4 font-semibold text-indigo-700">{s.currentCGPA}</td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          s.userId?.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {s.userId?.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-2.5 text-right space-x-3">
                      <Link
                        to={`/admin/students/${s._id}`}
                        className="text-indigo-600 hover:underline font-medium"
                      >
                        Details
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(s)}
                        className={`font-medium hover:underline cursor-pointer ${
                          s.userId?.isActive ? 'text-red-600' : 'text-emerald-700'
                        }`}
                      >
                        {s.userId?.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between pt-2 text-sm text-slate-600">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setFilters((prev) => ({ ...prev, page: prev.page - 1 }))}
              className="px-3 py-1 rounded border border-slate-300 disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
              className="px-3 py-1 rounded border border-slate-300 disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

export default ManageStudents;
