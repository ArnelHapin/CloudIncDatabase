import React, { useState, useEffect } from 'react';
import { Appointment } from '../types';
import { Calendar, Clock, MapPin, Activity, ChevronLeft, ChevronRight } from 'lucide-react';

interface AppointmentTableProps {
  appointments: Appointment[];
  isLoading: boolean;
}

const ITEMS_PER_PAGE = 20;

const StatusBadge: React.FC<{ status: string | null }> = ({ status }) => {
  if (!status) return <span className="px-2 py-1 text-xs text-gray-500 bg-gray-100 rounded-full">Unknown</span>;
  
  const normalized = status.toLowerCase();
  let colorClass = "bg-gray-100 text-gray-800";

  // Match colors to the dashboard
  if (normalized.includes('confirm')) colorClass = "bg-green-100 text-green-800"; // Confirmed
  else if (normalized.includes('sched')) colorClass = "bg-blue-100 text-blue-800"; // Scheduled
  else if (normalized.includes('resched')) colorClass = "bg-yellow-100 text-yellow-800"; // Rescheduled
  else if (normalized.includes('canc')) colorClass = "bg-red-100 text-red-800"; // Cancelled
  else if (normalized.includes('no-show') || normalized.includes('no show')) colorClass = "bg-gray-200 text-gray-700"; // No-Show
  else if (normalized.includes('comp')) colorClass = "bg-green-100 text-green-800"; // Completed (legacy support)

  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${colorClass}`}>
      {status}
    </span>
  );
};

export const AppointmentTable: React.FC<AppointmentTableProps> = ({ appointments, isLoading }) => {
  const [currentPage, setCurrentPage] = useState(1);

  // Reset to page 1 if data changes significantly or filter changes (if we add filters later)
  useEffect(() => {
    setCurrentPage(1);
  }, [appointments.length]);

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (appointments.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 flex flex-col items-center justify-center text-gray-500">
        <Calendar className="w-12 h-12 mb-4 text-gray-300" />
        <p>No appointments found.</p>
      </div>
    );
  }

  const totalPages = Math.ceil(appointments.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const currentData = appointments.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
      <div className="overflow-x-auto flex-1">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Date & Time
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Patient ID
              </th>
               <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Type
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Room
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Chief Complaint
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {currentData.map((appt) => (
              <tr key={appt.Appt_ID} className="hover:bg-gray-50 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex flex-col">
                    <span className="text-sm font-medium text-gray-900 flex items-center gap-2">
                       <Calendar size={14} className="text-gray-400" />
                       {appt.Appt_DateTime ? appt.Appt_DateTime.split('T')[0] : 'N/A'}
                    </span>
                    <span className="text-sm text-gray-500 flex items-center gap-2 mt-1">
                      <Clock size={14} className="text-gray-400" />
                      {appt.Appt_DateTime && appt.Appt_DateTime.includes('T') ? appt.Appt_DateTime.split('T')[1].substring(0,5) : (appt.Appt_DateTime || '--:--')}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-xs">
                      {appt.Patient_ID % 100}
                    </div>
                    <div className="ml-4">
                      <div className="text-sm font-medium text-gray-900">ID: {appt.Patient_ID}</div>
                      <div className="text-xs text-gray-500">Prov: {appt.Provider_ID || 'Unassigned'}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="text-sm text-gray-700">{appt.Appt_type || 'General'}</span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                   <div className="flex items-center text-sm text-gray-500 gap-1">
                      <MapPin size={14} />
                      {appt.Room || 'N/A'}
                   </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-start gap-2 max-w-xs">
                    <Activity size={16} className="text-gray-400 mt-0.5 flex-shrink-0" />
                    <span className="text-sm text-gray-600 truncate" title={appt.Chief_complaint || ''}>
                      {appt.Chief_complaint || 'No complaint recorded'}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <StatusBadge status={appt.Status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex items-center justify-between">
          <div className="text-sm text-gray-500 hidden sm:block">
            Showing <span className="font-medium">{startIndex + 1}</span> to <span className="font-medium">{Math.min(startIndex + ITEMS_PER_PAGE, appointments.length)}</span> of <span className="font-medium">{appointments.length}</span> results
          </div>
          
          <div className="flex items-center gap-2 w-full sm:w-auto justify-center sm:justify-end">
             <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="p-2 rounded-lg border border-gray-300 bg-white text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
             >
               <ChevronLeft size={16} />
             </button>
             
             <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">Page</span>
                <input 
                  type="number" 
                  min={1} 
                  max={totalPages}
                  value={currentPage}
                  onChange={(e) => {
                    const val = parseInt(e.target.value);
                    if (!isNaN(val)) handlePageChange(val);
                  }}
                  className="w-12 p-1 text-center text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
                <span className="text-sm text-gray-600">of {totalPages}</span>
             </div>

             <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="p-2 rounded-lg border border-gray-300 bg-white text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
             >
               <ChevronRight size={16} />
             </button>
          </div>
        </div>
      )}
    </div>
  );
};