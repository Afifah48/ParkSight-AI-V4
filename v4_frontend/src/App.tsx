import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Sidebar from './components/layout/Sidebar';
import Topbar from './components/layout/Topbar';
import GenericScreen from './components/layout/GenericScreen';
import Dashboard from './pages/Dashboard';
import CityRiskMap from './pages/CityRiskMap';
import RiskForecast from './pages/RiskForecast';
import EnforcementAdvisor from './pages/EnforcementAdvisor';
import EmergingHotspots from './pages/EmergingHotspots';
import RepeatOffenders from './pages/RepeatOffenders';
import PatrolPlanner from './pages/PatrolPlanner';
import ResourceOptimizer from './pages/ResourceOptimizer';
import ROISimulator from './pages/ROISimulator';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <div className="flex h-screen w-screen overflow-hidden bg-background">
          <Sidebar />
          <main className="flex-1 ml-[260px] flex flex-col h-full relative z-0">
            <Routes>
              {/* Dashboard has custom padding, so we map it directly with a Topbar inside the element */}
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={
                <div className="flex-1 flex flex-col h-full bg-background overflow-hidden">
                    <Topbar title="Executive Dashboard" />
                    <Dashboard />
                </div>
              } />
              <Route path="/map" element={
                <GenericScreen title="City Parking Intelligence Map">
                  <CityRiskMap />
                </GenericScreen>
              } />
              <Route path="/forecast" element={
                <GenericScreen title="Risk Forecast Engine">
                  <RiskForecast />
                </GenericScreen>
              } />
              <Route path="/advisor" element={
                <GenericScreen title="AI Enforcement Advisor">
                  <EnforcementAdvisor />
                </GenericScreen>
              } />
              <Route path="/hotspots" element={
                <GenericScreen title="Emerging Hotspot Intelligence">
                  <EmergingHotspots />
                </GenericScreen>
              } />
              <Route path="/offenders" element={
                <GenericScreen title="Repeat Offender Intelligence">
                  <RepeatOffenders />
                </GenericScreen>
              } />
              <Route path="/planner" element={
                <GenericScreen title="Patrol Planner">
                  <PatrolPlanner />
                </GenericScreen>
              } />
              <Route path="/optimizer" element={
                <GenericScreen title="Resource Optimizer">
                  <ResourceOptimizer />
                </GenericScreen>
              } />
              <Route path="/simulator" element={
                <GenericScreen title="ROI & Impact Simulator">
                  <ROISimulator />
                </GenericScreen>
              } />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
