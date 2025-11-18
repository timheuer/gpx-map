import { useState } from 'react';
import { FileUpload } from './components/FileUpload';
import { Map } from './components/Map';
import { Stats } from './components/Stats';
import { parseGPX, RouteStats } from './utils/gpx';
import { Map as MapIcon } from 'lucide-react';

function App() {
  const [stats, setStats] = useState<RouteStats | null>(null);

  const handleUpload = (content: string) => {
    try {
      const parsedStats = parseGPX(content);
      setStats(parsedStats);
    } catch (error) {
      console.error("Error parsing GPX:", error);
      alert("Failed to parse GPX file.");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="flex items-center gap-3 mb-8">
          <div className="bg-blue-600 p-3 rounded-lg text-white">
            <MapIcon size={32} />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">GPX Visualizer</h1>
            <p className="text-gray-500">Analyze and visualize your routes in 3D</p>
          </div>
        </header>

        {!stats ? (
          <div className="max-w-xl mx-auto mt-20">
            <FileUpload onUpload={handleUpload} />
          </div>
        ) : (
          <div className="space-y-8 animate-in fade-in duration-500">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-xl font-semibold text-gray-800">
                  {stats?.name || 'Route Analysis'}
                </h2>
              </div>
              <button 
                onClick={() => setStats(null)}
                className="text-sm text-blue-600 hover:text-blue-800 font-medium"
              >
                Upload New File
              </button>
            </div>
            
            <Stats stats={stats} />
            <Map stats={stats} />
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
