import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { RouteStats } from '../utils/gpx';
import { Activity, ArrowUp, ArrowDown, Mountain } from 'lucide-react';

interface StatsProps {
  stats: RouteStats;
}

export const Stats: React.FC<StatsProps> = ({ stats }) => {
  const data = stats.points.map((p, index) => ({
    index,
    dist: p.distanceFromStart / 1000,
    ele: Math.round(p.ele),
    grad: p.gradient, // keep numeric for color mapping
  }));

  const totalDistanceKm = (stats.totalDistance || 0) / 1000;

  // Round chart axes to "nice" whole-number maxima
  const maxDistKm = data.length ? Math.max(...data.map((d) => d.dist)) : 0;
  const maxElevM = data.length ? Math.max(...data.map((d) => d.ele)) : 0;

  // Next whole number for distance and elevation
  const distAxisMax = Math.ceil(maxDistKm);
  const elevAxisMax = Math.ceil(maxElevM);

  // Map gradient (slope %) to a color similar to the map styling
  const gradientToColor = (g: number): string => {
    if (g <= -10) return "#0000ff"; // strong downhill
    if (g < -2) return "#00bfff";  // mild downhill
    if (g < 2) return "#00ff00";   // flat
    if (g < 6) return "#ffff00";   // moderate up
    if (g < 10) return "#ff7f00";  // steep
    return "#ff0000";             // very steep
  };

  // Avoid rendering the chart when there is no data, which can cause
  // ResponsiveContainer to measure a zero/negative size and emit warnings.
  const hasChartData = data.length > 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 text-gray-500 mb-1">
            <Activity size={16} />
            <span className="text-sm">Distance</span>
          </div>
          <div className="text-2xl font-bold">{(stats.totalDistance / 1000).toFixed(2)} km</div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 text-gray-500 mb-1">
            <ArrowUp size={16} />
            <span className="text-sm">Gain</span>
          </div>
          <div className="text-2xl font-bold text-green-600">+{Math.round(stats.elevationGain)} m</div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 text-gray-500 mb-1">
            <ArrowDown size={16} />
            <span className="text-sm">Loss</span>
          </div>
          <div className="text-2xl font-bold text-red-600">-{Math.round(stats.elevationLoss)} m</div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 text-gray-500 mb-1">
            <Mountain size={16} />
            <span className="text-sm">Max Elev</span>
          </div>
          <div className="text-2xl font-bold">{Math.round(stats.maxElevation)} m</div>
        </div>
      </div>

      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100 h-[300px] min-h-[200px]">
        <h3 className="text-lg font-semibold mb-4">Elevation Profile</h3>
        {hasChartData ? (
          <ResponsiveContainer width="100%" height="100%" minHeight={200}>
            <AreaChart
              data={data}
              margin={{ top: 10, right: 20, bottom: 0, left: 0 }}
              // No cross-component sync here anymore; keep chart standalone
            >
              <defs>
                <linearGradient id="elevGradient" x1="0" y1="0" x2="1" y2="0">
                  {data.map((d) => {
                    const offset =
                      totalDistanceKm > 0
                        ? (d.dist / totalDistanceKm) * 100
                        : 0;
                    return (
                      <stop
                        key={d.index}
                        offset={`${offset}%`}
                        stopColor={gradientToColor(d.grad)}
                      />
                    );
                  })}
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="dist"
                unit="km"
                domain={[0, distAxisMax]}
                minTickGap={50}
                tick={{ fontSize: 12 }}
              />
              <YAxis
                unit="m"
                domain={[0, elevAxisMax]}
                tick={{ fontSize: 12 }}
              />
              <Tooltip
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                cursor={{ stroke: '#94a3b8', strokeWidth: 1 }}
                formatter={(value: any, name: string) => {
                  if (name === 'ele') return [`${value} m`, 'Elevation'];
                  if (name === 'grad') return [`${value}%`, 'Gradient'];
                  return [value, name];
                }}
                labelFormatter={(label) => `${(Number(label) || 0).toFixed(2)} km`}
                // Sync hover with map by notifying parent about active point index
                wrapperStyle={{ outline: 'none' }}
              />
              <Area
                type="monotone"
                dataKey="ele"
                stroke="url(#elevGradient)"
                fill="url(#elevGradient)"
                fillOpacity={0.25}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center text-gray-400 text-sm">
            No elevation data available
          </div>
        )}
      </div>
    </div>
  );
};
