import React, { useEffect, useState, useMemo } from 'react';
import { 
  LayoutDashboard, 
  CalendarDays, 
  Activity, 
  CheckCircle2, 
  XCircle, 
  Clock,
  Menu,
  BrainCircuit,
  GitBranch,
  AlertTriangle,
  RefreshCw,
  CalendarCheck,
  UserX
} from 'lucide-react';
import { fetchAppointments, subscribeToAppointments } from './services/supabase';
import { Appointment, ViewState } from './types';
import { StatCard } from './components/StatCard';
import { AppointmentTable } from './components/AppointmentTable';
import { ClusteringView } from './components/ClusteringView';
import { ClassificationView } from './components/ClassificationView';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const COLORS_MAP: Record<string, string> = {
  'Confirmed': '#10B981',   // Green
  'Scheduled': '#3B82F6',   // Blue
  'Rescheduled': '#F59E0B', // Amber/Orange
  'Cancelled': '#EF4444',   // Red
  'No-Show': '#6B7280',     // Gray
  'Other': '#8B5CF6'        // Purple
};

const DEFAULT_COLORS = ['#3B82F6', '#10B981', '#EF4444', '#F59E0B', '#6B7280', '#8B5CF6'];

const App: React.FC = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentView, setCurrentView] = useState<ViewState>(ViewState.DASHBOARD);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    // Initial load
    loadData();

    // Subscribe to real-time changes
    const unsubscribe = subscribeToAppointments(() => {
      loadData();
    });

    // Cleanup subscription on unmount
    return () => {
      unsubscribe();
    };
  }, []);

  const loadData = async () => {
    // Note: We don't set loading to true here on updates to prevent UI flashing during real-time updates
    if (appointments.length === 0) setLoading(true);
    setError(null);
    
    try {
      const apptData = await fetchAppointments();
      setAppointments(apptData);
    } catch (err: any) {
      console.error("Failed to load data", err);
      setError(err.message || 'Failed to connect to the database.');
    } finally {
      setLoading(false);
    }
  };

  // Dynamic Statistics Calculation
  const dashboardData = useMemo(() => {
    const total = appointments.length;
    
    // 1. Status Breakdown
    // Normalize status strings to Title Case for consistency
    const statusCounts: Record<string, number> = {
      'Confirmed': 0,
      'Scheduled': 0,
      'Rescheduled': 0,
      'Cancelled': 0,
      'No-Show': 0,
      'Other': 0
    };

    appointments.forEach(appt => {
      if (!appt.Status) return;
      
      const rawStatus = appt.Status.trim();
      // Simple normalization
      let key = 'Other';
      if (rawStatus.match(/confirm/i)) key = 'Confirmed';
      else if (rawStatus.match(/resched/i)) key = 'Rescheduled';
      else if (rawStatus.match(/no[- ]?show/i)) key = 'No-Show';
      else if (rawStatus.match(/cancel/i)) key = 'Cancelled';
      else if (rawStatus.match(/sched/i)) key = 'Scheduled';
      
      statusCounts[key]++;
    });

    const pieData = Object.keys(statusCounts)
      .filter(key => statusCounts[key] > 0)
      .map(key => ({
        name: key,
        value: statusCounts[key]
      }));

    // 2. Weekly Overview (Day of Week Analysis)
    const dayCounts = [0, 0, 0, 0, 0, 0, 0]; // Sun to Sat
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    
    appointments.forEach(appt => {
      if (appt.Appt_DateTime) {
        const date = new Date(appt.Appt_DateTime);
        if (!isNaN(date.getTime())) {
          dayCounts[date.getDay()]++;
        }
      }
    });

    // Rotate so Monday is first
    const weeklyData = [
      { name: 'Mon', count: dayCounts[1] },
      { name: 'Tue', count: dayCounts[2] },
      { name: 'Wed', count: dayCounts[3] },
      { name: 'Thu', count: dayCounts[4] },
      { name: 'Fri', count: dayCounts[5] },
      { name: 'Sat', count: dayCounts[6] },
      { name: 'Sun', count: dayCounts[0] },
    ];

    return {
      total,
      statusCounts,
      pieData,
      weeklyData
    };
  }, [appointments]);

  const renderContent = () => {
    switch (currentView) {
      case ViewState.CLUSTERING:
        return <ClusteringView appointments={appointments} />;
      case ViewState.CLASSIFICATION:
        return <ClassificationView appointments={appointments} />;
      case ViewState.APPOINTMENTS:
        return (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-gray-800">All Appointments</h3>
              <button 
                onClick={loadData} 
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
              >
                <Clock size={16} />
                Refresh Data
              </button>
            </div>
            <AppointmentTable appointments={appointments} isLoading={loading} />
          </div>
        );
      case ViewState.DASHBOARD:
      default:
        return (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Weekly Chart */}
              <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <h3 className="text-lg font-bold text-gray-800 mb-6">Weekly Overview (Busiest Days)</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dashboardData.weeklyData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#6B7280', fontSize: 12}} dy={10} />
                      <YAxis axisLine={false} tickLine={false} tick={{fill: '#6B7280', fontSize: 12}} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                        cursor={{ fill: '#F3F4F6' }}
                      />
                      <Bar dataKey="count" fill="#3B82F6" radius={[4, 4, 0, 0]} barSize={32} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Status Pie Chart */}
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <h3 className="text-lg font-bold text-gray-800 mb-6">Status Breakdown</h3>
                <div className="h-64 relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={dashboardData.pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {dashboardData.pieData.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={COLORS_MAP[entry.name] || DEFAULT_COLORS[index % DEFAULT_COLORS.length]} 
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="text-center">
                        <span className="block text-2xl font-bold text-gray-800">{dashboardData.total}</span>
                        <span className="text-xs text-gray-500">Total</span>
                      </div>
                  </div>
                </div>
                <div className="flex justify-center gap-3 mt-4 flex-wrap">
                    {dashboardData.pieData.map((entry) => (
                      <div key={entry.name} className="flex items-center gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS_MAP[entry.name] || '#9CA3AF' }}></div>
                        <span className="text-xs text-gray-600">{entry.name} ({entry.value})</span>
                      </div>
                    ))}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-gray-800">Recent Appointments</h3>
                <button 
                  onClick={() => setCurrentView(ViewState.APPOINTMENTS)}
                  className="text-sm font-medium text-blue-600 hover:text-blue-700"
                >
                  View All
                </button>
              </div>
              <AppointmentTable appointments={appointments.slice(0, 5)} isLoading={loading} />
            </div>
          </>
        );
    }
  };

  return (
    // h-[100dvh] for mobile compatibility
    <div className="flex h-[100dvh] bg-gray-50 overflow-hidden">
      
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-30 w-64 bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="flex items-center justify-center h-16 border-b border-gray-100">
          <div className="flex items-center gap-2 text-blue-600">
            <Activity className="h-6 w-6" />
            <span className="text-xl font-bold">Cloud Inc Co</span>
          </div>
        </div>

        <nav className="p-4 space-y-1">
          <button
            onClick={() => { setCurrentView(ViewState.DASHBOARD); setSidebarOpen(false); }}
            className={`flex items-center gap-3 w-full px-4 py-3 text-sm font-medium rounded-lg transition-colors ${currentView === ViewState.DASHBOARD ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50'}`}
          >
            <LayoutDashboard size={20} />
            Dashboard
          </button>
          <button
            onClick={() => { setCurrentView(ViewState.APPOINTMENTS); setSidebarOpen(false); }}
            className={`flex items-center gap-3 w-full px-4 py-3 text-sm font-medium rounded-lg transition-colors ${currentView === ViewState.APPOINTMENTS ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50'}`}
          >
            <CalendarDays size={20} />
            Appointments
          </button>
          
          <div className="pt-4 pb-2">
            <p className="px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Data Mining</p>
          </div>

          <button
            onClick={() => { setCurrentView(ViewState.CLUSTERING); setSidebarOpen(false); }}
            className={`flex items-center gap-3 w-full px-4 py-3 text-sm font-medium rounded-lg transition-colors ${currentView === ViewState.CLUSTERING ? 'bg-purple-50 text-purple-700' : 'text-gray-600 hover:bg-gray-50'}`}
          >
            <BrainCircuit size={20} />
            Clustering
          </button>
          <button
            onClick={() => { setCurrentView(ViewState.CLASSIFICATION); setSidebarOpen(false); }}
            className={`flex items-center gap-3 w-full px-4 py-3 text-sm font-medium rounded-lg transition-colors ${currentView === ViewState.CLASSIFICATION ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50'}`}
          >
            <GitBranch size={20} />
            Classification
          </button>
        </nav>

        <div className="absolute bottom-0 w-full p-4 border-t border-gray-100">
          <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-50">
            <div className="h-10 w-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold">
              DA
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-900">Dr. Arnel</p>
              <p className="text-xs text-gray-500">Urologist</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden">
        
        {/* Header */}
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 lg:px-8 flex-shrink-0">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-gray-500 hover:text-gray-700">
            <Menu size={24} />
          </button>
          
          <div className="flex items-center gap-4 ml-auto">
            <span className="text-sm text-gray-500 hidden sm:inline">{new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
            <span className="text-sm text-gray-500 sm:hidden">{new Date().toLocaleDateString()}</span>
          </div>
        </header>

        {/* View Content */}
        <div className="flex-1 overflow-auto p-4 lg:p-8">
          <div className="max-w-7xl mx-auto space-y-8 pb-8">
            
            {/* Error Banner */}
            {error && (
              <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r shadow-sm flex items-start justify-between animate-pulse">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="text-red-500 flex-shrink-0" size={24} />
                  <div>
                    <h3 className="text-red-800 font-bold">Connection Error</h3>
                    <p className="text-red-700 text-sm mt-1">{error}</p>
                    <p className="text-red-600 text-xs mt-1">Check your internet connection or verify your Supabase settings.</p>
                  </div>
                </div>
                <button 
                  onClick={loadData} 
                  className="p-2 bg-white rounded-full text-red-600 hover:text-red-700 hover:bg-red-50 shadow-sm border border-red-100 transition-colors"
                  title="Retry Connection"
                >
                  <RefreshCw size={20} />
                </button>
              </div>
            )}

            {/* Stats Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard 
                title="Total Appointments" 
                value={dashboardData.total} 
                icon={<CalendarDays className="text-blue-600" size={24} />} 
                color="bg-blue-100 text-blue-600"
                trend="All time records"
              />
              <StatCard 
                title="Confirmed" 
                value={dashboardData.statusCounts['Confirmed']} 
                icon={<CalendarCheck className="text-green-600" size={24} />} 
                color="bg-green-100 text-green-600"
              />
               <StatCard 
                title="No-Show" 
                value={dashboardData.statusCounts['No-Show']} 
                icon={<UserX className="text-gray-600" size={24} />} 
                color="bg-gray-100 text-gray-600"
              />
              <StatCard 
                title="Rescheduled" 
                value={dashboardData.statusCounts['Rescheduled']} 
                icon={<Clock className="text-yellow-600" size={24} />} 
                color="bg-yellow-100 text-yellow-600"
              />
            </div>

            {renderContent()}

          </div>
        </div>
      </main>
    </div>
  );
};

export default App;