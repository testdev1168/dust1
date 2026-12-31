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
  withLiveValues,
  type AirLevel,
  type HomeLocation,
  type Product,
  type RegionAirQuality,
  type UserType,
} from './data/airQuality';
import { usePersistentState } from './hooks/usePersistentState';
import { checkAndNotify, getNotificationPermission, requestNotificationPermission, type NotificationPermissionState } from './lib/notifications';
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
  const [permission, setPermission] = useState<NotificationPermissionState>(getNotificationPermission);

  useEffect(() => {
    let mounted = true;
    fetchAirQuality().then((result) => {
      if (mounted) setRegions(result.regions);
    }).catch(() => undefined);
    return () => { mounted = false; };
  }, []);

  const liveLocations = useMemo(() => withLiveValues(locations, regions), [locations, regions]);
  const location = liveLocations.find((item) => item.id === selectedLocationId) ?? liveLocations[0] ?? DEFAULT_LOCATIONS[0];
  const value = previewLevel ? PREVIEW_VALUES[previewLevel] : location.value;
  const level = getAirLevel(value);
  const recommendation = getRecommendation(value, userType);
  const forecast = useMemo(() => createHourlyForecast(value), [value]);
  const safeInventory = Math.min(10, Math.max(0, inventory));

  useEffect(() => {
    const themeColor = activeTab === 'map' ? '#111315' : AIR_LEVEL_CONFIG[level].background;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColor);
  }, [activeTab, level]);

  const liveLevel = getAirLevel(location.value);
  const liveRecommendation = getRecommendation(location.value, userType);

  useEffect(() => {
    const run = () => {
      void checkAndNotify({
        settings: notifications,
        inventory: safeInventory,
        air: {
          locationName: location.name,
          value: location.value,
          levelLabel: AIR_LEVEL_CONFIG[liveLevel].label,
          mask: liveRecommendation.mask,
        },
      });
    };
    run();
    const timer = window.setInterval(run, 60000);
    const onVisible = () => { if (document.visibilityState === 'visible') run(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [notifications, safeInventory, location.name, location.value, liveLevel, liveRecommendation.mask]);

  const requestPermission = useCallback(() => {
    void requestNotificationPermission().then(setPermission);
  }, []);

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
    <div className="app-shell" data-air={level} data-tab={activeTab}>
      <div className="ambient-orb" aria-hidden="true" />
      <ParticleBackground level={level} />
      <div className="noise" aria-hidden="true" />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div className="tab-frame" key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
          {activeTab === 'home' && (
            <HomeTab
              location={location}
              locations={liveLocations}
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
              locations={liveLocations}
              onSelectLocation={selectLocation}
              onAddLocation={addLocation}
              permission={permission}
              onRequestPermission={requestPermission}
            />
          )}
        </motion.div>
      </AnimatePresence>
      <BottomNav active={activeTab} onChange={setActiveTab} />
      <AnimatePresence>{purchaseProduct && <PurchaseModal product={purchaseProduct} onClose={closePurchase} />}</AnimatePresence>
    </div>
  );
}
