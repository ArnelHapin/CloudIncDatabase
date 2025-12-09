import React, { useMemo } from 'react';
import { Appointment } from '../types';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { BrainCircuit } from 'lucide-react';

interface ClusteringViewProps {
  appointments: Appointment[];
}

// Simple K-Means implementation
const kMeans = (data: any[], k: number, maxIterations: number = 10) => {
  if (data.length === 0) return [];
  if (data.length <= k) return data.map((d, i) => ({ ...d, cluster: i }));

  // Initialize centroids randomly
  let centroids = data.slice(0, k).map(d => ({ x: d.x, y: d.y }));
  
  let assignedData = [...data];

  for (let iter = 0; iter < maxIterations; iter++) {
    // Assign points to nearest centroid
    assignedData = assignedData.map(point => {
      let minDist = Infinity;
      let clusterIndex = 0;
      centroids.forEach((centroid, idx) => {
        const dist = Math.sqrt(Math.pow(point.x - centroid.x, 2) + Math.pow(point.y - centroid.y, 2));
        if (dist < minDist) {
          minDist = dist;
          clusterIndex = idx;
        }
      });
      return { ...point, cluster: clusterIndex };
    });

    // Update centroids
    const newCentroids = Array(k).fill(0).map(() => ({ x: 0, y: 0, count: 0 }));
    assignedData.forEach(point => {
      newCentroids[point.cluster].x += point.x;
      newCentroids[point.cluster].y += point.y;
      newCentroids[point.cluster].count++;
    });

    centroids = newCentroids.map(c => 
      c.count > 0 ? { x: c.x / c.count, y: c.y / c.count } : { x: 0, y: 0 }
    );
  }

  return assignedData;
};

export const ClusteringView: React.FC<ClusteringViewProps> = ({ appointments }) => {
  const processedData = useMemo(() => {
    // 1. Preprocess data: Map "Appt_type" to a numeric index
    // 2. Map Time to Hour of Day (Priority: Check_in_Time > Appt_DateTime)
    
    const types = Array.from(new Set(appointments.map(a => a.Appt_type || 'Unknown')));
    
    let points = appointments.map(a => {
      const typeIndex = types.indexOf(a.Appt_type || 'Unknown');
      
      let timeValue: number | null = null;
      let timeSource = 'Scheduled';
      let rawTimeDisplay = '';

      // Try to parse Check_in_Time first
      // Handles formats: "08:50:00" (HH:MM:SS) or "09:55" (HH:MM)
      if (a.Check_in_Time) {
         const parts = a.Check_in_Time.split(':');
         if (parts.length >= 2) {
            const h = parseInt(parts[0], 10);
            const m = parseInt(parts[1], 10);
            if (!isNaN(h) && !isNaN(m)) {
                timeValue = h + (m / 60);
                timeSource = 'Check-in';
                // Format for display
                rawTimeDisplay = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
            }
         }
      }

      // Fallback to Appt_DateTime if check-in is invalid or missing
      if (timeValue === null && a.Appt_DateTime) {
          const date = new Date(a.Appt_DateTime);
          if (!isNaN(date.getTime())) {
              timeValue = date.getHours() + (date.getMinutes() / 60);
              timeSource = 'Scheduled';
              rawTimeDisplay = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
          }
      }

      // If we still have no time (e.g. cancelled with no data), skip this point
      if (timeValue === null) return null;

      return {
        id: a.Appt_ID,
        x: timeValue, // Time of day (float)
        y: typeIndex, // Categorical index
        typeName: a.Appt_type || 'Unknown',
        status: a.Status,
        rawTime: rawTimeDisplay,
        timeSource: timeSource
      };
    }).filter(Boolean) as any[]; // Remove nulls

    const totalAvailablePoints = points.length;

    // PERFORMANCE OPTIMIZATION: 
    // If we have > 2000 points, rendering SVG dots becomes extremely slow.
    // We sample the data for visualization purposes.
    const VISUALIZATION_LIMIT = 2000;
    const isSampled = points.length > VISUALIZATION_LIMIT;
    
    if (isSampled) {
      // Shuffle and slice to get a random sample
      points = points
        .map(value => ({ value, sort: Math.random() }))
        .sort((a, b) => a.sort - b.sort)
        .map(({ value }) => value)
        .slice(0, VISUALIZATION_LIMIT);
    }

    // 2. Perform K-Means Clustering (k=3) on the (possibly sampled) points
    const k = Math.min(3, points.length); 
    const clustered = kMeans(points, k);

    // Group by cluster for display
    const clusters = [0, 1, 2].map(i => clustered.filter((p: any) => p.cluster === i));
    
    return { clusters, types, totalPoints: totalAvailablePoints, isSampled, sampleSize: points.length };
  }, [appointments]);

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B'];

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <div className="flex items-start justify-between mb-4">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <BrainCircuit className="text-purple-600" />
                Patient Arrival Clustering
              </h2>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                </span>
                Live Analysis ({processedData.totalPoints} records)
              </span>
            </div>
            <p className="text-sm text-gray-500 mt-1">
              Groups appointments based on <strong>Actual Check-in Time</strong> and <strong>Appointment Type</strong>.
              <br/>
              {processedData.isSampled && (
                <span className="text-xs text-orange-600 font-medium">
                  Note: Visualizing a random sample of {processedData.sampleSize} points for optimal performance.
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="h-96 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                type="number" 
                dataKey="x" 
                name="Hour of Day" 
                unit="h" 
                domain={[6, 20]} 
                tickCount={15}
                label={{ value: 'Time (Check-in / Scheduled)', position: 'insideBottom', offset: -10 }} 
              />
              <YAxis 
                type="number" 
                dataKey="y" 
                name="Type" 
                tickFormatter={(value) => processedData.types[value] || ''}
                domain={[0, processedData.types.length - 1]}
                interval={0}
                width={100}
              />
              <Tooltip 
                cursor={{ strokeDasharray: '3 3' }}
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-white p-3 border border-gray-200 shadow-lg rounded-lg text-sm">
                        <p className="font-bold text-gray-800">{data.typeName}</p>
                        <div className="my-1 border-t border-gray-100 pt-1">
                          <p className="flex justify-between gap-4">
                            <span className="text-gray-500">Time:</span>
                            <span className="font-medium">{data.rawTime}</span>
                          </p>
                          <p className="flex justify-between gap-4">
                            <span className="text-gray-500">Source:</span>
                            <span className={`font-medium ${data.timeSource === 'Check-in' ? 'text-green-600' : 'text-blue-600'}`}>
                              {data.timeSource}
                            </span>
                          </p>
                          <p className="flex justify-between gap-4">
                            <span className="text-gray-500">Status:</span>
                            <span>{data.status}</span>
                          </p>
                        </div>
                        <p className="text-xs text-gray-400 mt-1">Cluster {data.cluster + 1}</p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Legend verticalAlign="top" height={36}/>
              {processedData.clusters.map((clusterData, index) => (
                <Scatter 
                  key={index} 
                  name={`Cluster ${index + 1}`} 
                  data={clusterData} 
                  fill={COLORS[index % COLORS.length]} 
                />
              ))}
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {processedData.clusters.map((cluster, index) => (
          <div key={index} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 relative overflow-hidden transition hover:shadow-md">
            <div className={`absolute top-0 left-0 w-1 h-full`} style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
            <h3 className="font-bold text-gray-800 mb-2">Cluster {index + 1} Analysis</h3>
            <div className="space-y-2 text-sm text-gray-600">
              <p className="flex justify-between">
                <span>Visual Sample:</span>
                <span className="font-medium">{cluster.length} pts</span>
              </p>
              <p className="flex justify-between">
                <span>Avg Time:</span>
                <span className="font-medium">
                  {cluster.length > 0 
                    ? `${Math.floor(cluster.reduce((acc: number, curr: any) => acc + curr.x, 0) / cluster.length)}:${Math.floor(((cluster.reduce((acc: number, curr: any) => acc + curr.x, 0) / cluster.length) % 1) * 60).toString().padStart(2, '0')}`
                    : 'N/A'}
                </span>
              </p>
              <div className="mt-3 pt-3 border-t border-gray-100">
                <p className="text-xs text-gray-500 italic">
                  Common Types: {Array.from(new Set(cluster.map((c: any) => c.typeName))).slice(0, 2).join(', ')}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};