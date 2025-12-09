import React, { useMemo } from 'react';
import { Appointment } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Cell } from 'recharts';
import { GitBranch, AlertTriangle, CheckCircle2 } from 'lucide-react';

interface ClassificationViewProps {
  appointments: Appointment[];
}

export const ClassificationView: React.FC<ClassificationViewProps> = ({ appointments }) => {
  const analysis = useMemo(() => {
    // Target Variable: Status = "Cancelled"
    
    // 1. Analyze by Appointment Type
    const typeStats: Record<string, { total: number, cancelled: number }> = {};
    
    appointments.forEach(appt => {
      const type = appt.Appt_type || 'Unknown';
      if (!typeStats[type]) typeStats[type] = { total: 0, cancelled: 0 };
      
      typeStats[type].total++;
      if (appt.Status === 'Cancelled') {
        typeStats[type].cancelled++;
      }
    });

    const riskByType = Object.keys(typeStats).map(type => ({
      name: type,
      risk: (typeStats[type].cancelled / typeStats[type].total) * 100,
      total: typeStats[type].total,
      cancelled: typeStats[type].cancelled
    })).sort((a, b) => b.risk - a.risk);

    // 2. Analyze by Day of Week
    const dayStats: Record<string, { total: number, cancelled: number }> = {};
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    
    appointments.forEach(appt => {
      if (!appt.Appt_DateTime) return;
      const dayIndex = new Date(appt.Appt_DateTime).getDay();
      const dayName = days[dayIndex];
      
      if (!dayStats[dayName]) dayStats[dayName] = { total: 0, cancelled: 0 };
      
      dayStats[dayName].total++;
      if (appt.Status === 'Cancelled') {
        dayStats[dayName].cancelled++;
      }
    });

    const riskByDay = Object.keys(dayStats).map(day => ({
      name: day,
      risk: (dayStats[day].cancelled / dayStats[day].total) * 100,
      total: dayStats[day].total
    })).sort((a, b) => days.indexOf(a.name) - days.indexOf(b.name));

    return { riskByType, riskByDay };
  }, [appointments]);

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <div className="flex items-start justify-between mb-6">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <GitBranch className="text-blue-600" />
                Cancellation Classifier Analysis
              </h2>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                </span>
                Live Model
              </span>
            </div>
            <p className="text-sm text-gray-500 mt-1">
              Analyzing historical data to classify which appointments are at high risk of cancellation.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Chart 1: Risk by Type */}
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
              <AlertTriangle size={16} className="text-orange-500" />
              Risk by Appointment Type
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analysis.riskByType} layout="vertical" margin={{ left: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                  <XAxis type="number" unit="%" domain={[0, 100]} />
                  <YAxis dataKey="name" type="category" width={100} tick={{fontSize: 12}} />
                  <Tooltip 
                    formatter={(value: number) => [`${value.toFixed(1)}%`, 'Cancellation Risk']}
                    contentStyle={{ borderRadius: '8px' }}
                  />
                  <Bar dataKey="risk" name="Cancellation Risk" radius={[0, 4, 4, 0]}>
                    {analysis.riskByType.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.risk > 50 ? '#EF4444' : entry.risk > 20 ? '#F59E0B' : '#10B981'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Risk by Day */}
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
               <CheckCircle2 size={16} className="text-blue-500" />
               Risk by Day of Week
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analysis.riskByDay}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{fontSize: 12}} tickFormatter={(val) => val.substring(0, 3)} />
                  <YAxis unit="%" />
                  <Tooltip formatter={(value: number) => [`${value.toFixed(1)}%`, 'Risk']} />
                  <Bar dataKey="risk" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Prediction Cards */}
      <div className="bg-blue-50 border border-blue-100 rounded-xl p-6">
        <h3 className="font-bold text-blue-900 mb-4">Top Predictors for Cancellation</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {analysis.riskByType.slice(0, 2).map((item, idx) => (
            <div key={idx} className="bg-white p-4 rounded-lg shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-bold text-gray-500 uppercase">High Risk Type</p>
                  <p className="font-medium text-gray-900 mt-1">{item.name}</p>
                </div>
                <span className={`text-lg font-bold ${item.risk > 50 ? 'text-red-600' : 'text-orange-500'}`}>
                  {item.risk.toFixed(0)}%
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                {item.cancelled} cancellations out of {item.total} total
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};