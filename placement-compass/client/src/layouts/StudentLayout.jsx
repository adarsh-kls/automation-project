import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';

function StudentLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />
      <div className="bg-indigo-600 text-white text-xs font-medium py-1.5 px-4 text-center">
        Student Portal &mdash; Placement Compass
      </div>
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}

export default StudentLayout;
