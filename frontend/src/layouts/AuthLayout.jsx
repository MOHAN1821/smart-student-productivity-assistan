import { Outlet } from 'react-router-dom';
import { BarChart3, CalendarDays, CheckSquare, GraduationCap } from 'lucide-react';

const features = [
  { icon: CheckSquare, text: 'Track assignments, exams and projects in one place' },
  { icon: CalendarDays, text: 'Plan your week with a simple study planner' },
  { icon: BarChart3, text: 'See your productivity at a glance' },
];

export default function AuthLayout() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-gradient-to-br from-brand-600 to-indigo-900 p-12 text-white lg:flex">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-white/15 p-2"><GraduationCap size={24} /></div>
          <span className="text-lg font-semibold">Smart Student Productivity Assistant</span>
        </div>
        <div>
          <h1 className="text-4xl font-bold leading-tight">Stay on top of every deadline.</h1>
          <ul className="mt-8 space-y-4">
            {features.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-indigo-100">
                <Icon size={20} /> {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-indigo-200">Built with the MERN stack.</p>
      </div>

      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <div className="rounded-lg bg-brand-600 p-2 text-white"><GraduationCap size={22} /></div>
            <span className="font-semibold">Smart Student Productivity Assistant</span>
          </div>
          <Outlet />
        </div>
      </div>
    </div>
  );
}
