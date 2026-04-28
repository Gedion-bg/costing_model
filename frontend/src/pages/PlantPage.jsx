import MachineMinutesEntry from '../components/Plant/MachineMinutesEntry';
import BottomDock from '../components/Mobile/BottomDock';

export default function PlantPage() {
  return (
    <div className="min-h-screen bg-navy p-4 pb-20 md:pb-6">
      <header className="mb-6">
        <h1 className="text-2xl font-light text-white">Plant Operations</h1>
        <p className="text-white/50 text-sm">Enter machine minutes and production data</p>
      </header>
      <MachineMinutesEntry />
      <BottomDock />
    </div>
  );
}