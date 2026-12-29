import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';

function RecruiterLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />
      <div className="bg-emerald-700 text-white text-xs font-medium py-1.5 px-4 text-center">
        Company Recruiter Portal &mdash; Placement Compass
      </div>
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}

export default RecruiterLayout;
