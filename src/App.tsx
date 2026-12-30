import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BottomNav } from './components/BottomNav';
import { HomeTab } from './components/HomeTab';
import { MapTab } from './components/MapTab';
import { MaskTab } from './components/MaskTab';
import { MyTab } from './components/MyTab';
import { ParticleBackground } from './components/ParticleBackground';
import { PurchaseModal } from './components/PurchaseModal';
import {
  AIR_LEVEL_CONFIG,
  DEFAULT_LOCATIONS,
  DEFAULT_REGIONS,
  PREVIEW_VALUES,
  createHourlyForecast,
  fetchAirQuality,
  getAirLevel,
  getRecommendation,
  type AirLevel,
  type HomeLocation,
  type Product,
  type RegionAirQuality,
  type UserType,
} from './data/airQuality';
import { usePersistentState } from './hooks/usePersistentState';
import type { NotificationSettings, TabId } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [regions, setRegions] = useState<RegionAirQuality[]>(DEFAULT_REGIONS);
  const [locations, setLocations] = usePersistentState<HomeLocation[]>('dust-locations', DEFAULT_LOCATIONS);
  const [selectedLocationId, setSelectedLocationId] = usePersistentState('dust-location', 'samseong');
  const [inventory, setInventory] = usePersistentState('dust-inventory', 3);
  const [userType, setUserType] = usePersistentState<UserType>('dust-user-type', 'sensitive');
  const [notifications, setNotifications] = usePersistentState<NotificationSettings>('dust-notifications', { commute: true, leave: true, stock: true });
  const [previewLevel, setPreviewLevel] = useState<AirLevel | null>(null);
  const [purchaseProduct, setPurchaseProduct] = useState<Product | null>(null);

  useEffect(() => {
    let mounted = true;
    fetchAirQuality().then((data) => {
      if (mounted) setRegions(data);
    });
    return () => { mounted = false; };
  }, []);

  const location = locations.find((item) => item.id === selectedLocationId) ?? locations[0] ?? DEFAULT_LOCATIONS[0];
  const value = previewLevel ? PREVIEW_VALUES[previewLevel] : location.value;
  const level = getAirLevel(value);
  const recommendation = getRecommendation(value, userType);
  const forecast = useMemo(() => createHourlyForecast(value), [value]);
  const safeInventory = Math.min(10, Math.max(0, inventory));

  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', AIR_LEVEL_CONFIG[level].background);
  }, [level]);

  const selectLocation = useCallback((id: string) => {
    setSelectedLocationId(id);
    setPreviewLevel(null);
    setActiveTab('home');
  }, [setSelectedLocationId]);

  const addLocation = (name: string) => {
    const existing = locations.find((item) => item.name === name);
    if (existing) {
      selectLocation(existing.id);
      return;
    }
    const created = { id: `custom-${Date.now()}`, name, value: 35 + (name.length * 7) % 45 };
    setLocations((current) => [...current, created]);
    selectLocation(created.id);
  };

  const closePurchase = useCallback(() => setPurchaseProduct(null), []);
  const openNotifications = () => setActiveTab('my');

  return (
    <div className="app-shell" data-air={level}>
      <div className="ambient-orb" aria-hidden="true" />
      <ParticleBackground level={level} />
      <div className="noise" aria-hidden="true" />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div className="tab-frame" key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
          {activeTab === 'home' && (
            <HomeTab
              location={location}
              locations={locations}
              value={value}
              level={level}
              recommendation={recommendation}
              inventory={safeInventory}
              forecast={forecast}
              onPreviewChange={setPreviewLevel}
              onAuto={() => setPreviewLevel(null)}
              onLocationChange={selectLocation}
              onBuy={setPurchaseProduct}
              onNotifications={openNotifications}
            />
          )}
          {activeTab === 'map' && <MapTab regions={regions} userType={userType} />}
          {activeTab === 'mask' && (
            <MaskTab
              inventory={safeInventory}
              onInventoryChange={setInventory}
              recommendation={recommendation}
              onBuy={setPurchaseProduct}
              onNotifications={openNotifications}
            />
          )}
          {activeTab === 'my' && (
            <MyTab
              userType={userType}
              onUserTypeChange={setUserType}
              notifications={notifications}
              onNotificationChange={(key) => setNotifications((current) => ({ ...current, [key]: !current[key] }))}
              locations={locations}
              onSelectLocation={selectLocation}
              onAddLocation={addLocation}
            />
          )}
        </motion.div>
      </AnimatePresence>
      <BottomNav active={activeTab} onChange={setActiveTab} />
      <AnimatePresence>{purchaseProduct && <PurchaseModal product={purchaseProduct} onClose={closePurchase} />}</AnimatePresence>
    </div>
  );
}
