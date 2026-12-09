import React, { useState } from 'react';
// Router imports removed; navigation handled via state
import { Navbar, type ActiveTab } from './components/Navbar';
import TPV from './components/TPV';
import Inventory from './components/Inventory';
import Catalog from './components/Catalog';
import SalesHistory from './components/SalesHistory';
import Movements from './components/Movements';
import SettingsPage from './components/SettingsPage';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('tpv');

  return (
<>
    <div className="flex flex-col min-h-screen bg-[#080c1a] text-slate-100 font-sans">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />
      <main className="flex-1 overflow-auto p-4">
        {/* Simple client‑side routing based on activeTab */}
        {activeTab === 'tpv' && <TPV />}
        {activeTab === 'inventory' && <Inventory />}
        {activeTab === 'catalog' && <Catalog />}
        {activeTab === 'sales' && <SalesHistory />}
        {activeTab === 'movements' && <Movements />}
        {activeTab === 'settings' && <SettingsPage />}
      </main>
    </div>
  </>
  );
};

export default App;
