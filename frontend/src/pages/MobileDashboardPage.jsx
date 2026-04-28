import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import skusApi from '../api/skus';
import SkuCard from '../components/Mobile/SkuCard';
import BottomDock from '../components/Mobile/BottomDock';

export default function MobileDashboardPage() {
  const { token } = useAuth();
  const [skus, setSkus] = useState([]);
  const [costs, setCosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [skusData, costsData] = await Promise.all([
          skusApi.getAll(),
          skusApi.simulateShock(0),
        ]);
        setSkus(skusData);
        setCosts(Array.isArray(costsData) ? costsData : [costsData]);
      } catch (err) {
        console.error('Failed to fetch mobile dashboard:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-navy flex items-center justify-center">
        <div className="text-white/70">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-navy p-4 pb-20">
      <header className="mb-4">
        <h1 className="text-2xl font-light text-white">South Spring</h1>
        <p className="text-white/50 text-sm">Factory Floor View</p>
      </header>
      <div className="space-y-2">
        {skus.map((sku) => {
          const cost = costs.find((c) => c.sku_id === sku.id) || {};
          return <SkuCard key={sku.id} sku={sku} cost={cost} />;
        })}
      </div>
      <BottomDock />
    </div>
  );
}