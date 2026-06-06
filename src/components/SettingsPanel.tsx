import React, { useState, useEffect } from 'react';
import { MapPin, Sliders, Navigation, Check, AlertCircle, Loader, Compass } from 'lucide-react';
import { db } from '../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { AttendanceSettings } from '../types';

interface SettingsPanelProps {
  adminId: string;
  showNotification: (message: string, type: 'success' | 'error') => void;
}

export default function SettingsPanel({ adminId, showNotification }: SettingsPanelProps) {
  const [settings, setSettings] = useState<AttendanceSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fetchingGeo, setFetchingGeo] = useState(false);
  const [radius, setRadius] = useState<number>(100);

  useEffect(() => {
    async function loadSettings() {
      try {
        setLoading(true);
        const docRef = doc(db, 'settings', adminId);
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          const data = snap.data() as AttendanceSettings;
          setSettings(data);
          setRadius(data.radius || 100);
        } else {
          setSettings(null);
        }
      } catch (err) {
        console.error("Error loading settings:", err);
        showNotification("Failed to load settings from cloud.", "error");
      } finally {
        setLoading(false);
      }
    }
    if (adminId) {
      loadSettings();
    }
  }, [adminId, showNotification]);

  const handleSetCurrentLocation = () => {
    if (!navigator.geolocation) {
      showNotification("Geolocation is not supported by your browser.", "error");
      return;
    }

    setFetchingGeo(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          setSaving(true);
          const updated: AttendanceSettings = {
            latitude,
            longitude,
            radius,
            updatedAt: new Date().toISOString()
          };
          await setDoc(doc(db, 'settings', adminId), updated);
          setSettings(updated);
          showNotification("Attendance location registered successfully!", "success");
        } catch (err) {
          console.error("Error saving location settings:", err);
          showNotification("Could not save location to Firestore.", "error");
        } finally {
          setSaving(false);
          setFetchingGeo(false);
        }
      },
      (error) => {
        console.error("Geolocation error:", error);
        setFetchingGeo(false);
        let msg = "Could not retrieve your location.";
        if (error.code === error.PERMISSION_DENIED) {
          msg = "Please enable location permission in your browser/iframe.";
        }
        showNotification(msg, "error");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleUpdateRadius = async (newRadius: number) => {
    setRadius(newRadius);
    if (!settings) {
      // Create template settings
      try {
        setSaving(true);
        const updated: AttendanceSettings = {
          latitude: 0.0,
          longitude: 0.0,
          radius: newRadius,
          updatedAt: new Date().toISOString()
        };
        await setDoc(doc(db, 'settings', adminId), updated);
        setSettings(updated);
        showNotification(`Attendance radius configured to ${newRadius}m. Please record center coordinates!`, "success");
      } catch (err) {
        console.error("Error saving radius settings:", err);
        showNotification("Could not save radius to Firestore.", "error");
      } finally {
        setSaving(false);
      }
      return;
    }

    try {
      setSaving(true);
      const updated: AttendanceSettings = {
        ...settings,
        radius: newRadius,
        updatedAt: new Date().toISOString()
      };
      await setDoc(doc(db, 'settings', adminId), updated);
      setSettings(updated);
      showNotification(`Attendance radius updated to ${newRadius} meters!`, "success");
    } catch (err) {
      console.error("Error saving radius settings:", err);
      showNotification("Could not save radius to Firestore.", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-3xl p-12 border border-slate-100 flex flex-col items-center justify-center space-y-4">
        <Loader className="w-4 h-4 text-blue-600 animate-spin" />
        <p className="text-sm font-medium text-slate-500">Retrieving attendance geo-configuration...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-black text-slate-900 tracking-tight">Workspace Settings</h2>
        <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-0.5">Control Attendance Parameters</p>
      </div>

      <div className="bg-white rounded-[38px] border border-slate-100 p-8 shadow-xl space-y-8">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl shrink-0">
            <Compass className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-900 tracking-tight">Settings → Attendance Location</h3>
            <p className="text-sm text-slate-500">Configure geographical boundaries. Employees will only be allowed to punch in or out when they are located inside the circle defined here.</p>
          </div>
        </div>

        {/* Current Coordinates Audit */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Target Coordinates</span>
            {settings && (settings.latitude !== 0 || settings.longitude !== 0) ? (
              <div className="space-y-1">
                <p className="text-lg font-black text-slate-800 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-emerald-500" />
                  Registered
                </p>
                <div className="font-mono text-xs text-slate-500 space-y-0.5">
                  <p>Lat: {settings.latitude.toFixed(6)}</p>
                  <p>Lon: {settings.longitude.toFixed(6)}</p>
                </div>
              </div>
            ) : (
              <div className="space-y-1">
                <p className="text-lg font-black text-slate-800 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-amber-500" />
                  Not Configured
                </p>
                <p className="text-xs text-slate-400">Please stand at your workstation and save your current location below.</p>
              </div>
            )}
          </div>

          <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Boundary Radius</span>
            <p className="text-lg font-black text-slate-800 flex items-center gap-2">
              <Sliders className="w-5 h-5 text-indigo-500" />
              {radius} Meters
            </p>
            <p className="text-xs text-slate-400">Allowed variance around registered center point.</p>
          </div>
        </div>

        {/* Actions Segment */}
        <div className="pt-6 border-t border-slate-100 space-y-6 animate-in fade-in">
          <div className="space-y-4">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider">Step 1: Set Center Coordinate</h4>
            <button
              onClick={handleSetCurrentLocation}
              disabled={fetchingGeo || saving}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-black px-6 py-3.5 rounded-2xl flex items-center gap-2.5 transition-all shadow-lg shadow-blue-100 active:scale-95 cursor-pointer"
            >
              {fetchingGeo ? (
                <Loader className="w-4 h-4 animate-spin" />
              ) : (
                <Navigation className="w-4 h-4" />
              )}
              <span>{settings && (settings.latitude !== 0 || settings.longitude !== 0) ? 'Set New Current Location' : 'Set Current Location'}</span>
            </button>
            <p className="text-xs text-slate-400 font-medium">This captures your device's exact GPS coordinates and stores them as the authorized center location for your workspace.</p>
          </div>

          <div className="space-y-4 pt-4">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider">Step 2: Allowed Radius Boundary</h4>
            <div className="grid grid-cols-4 gap-2 md:max-w-md">
              {[50, 100, 200, 500].map((r) => {
                const isSelected = radius === r;
                return (
                  <button
                    key={r}
                    onClick={() => handleUpdateRadius(r)}
                    className={`py-3 px-1.5 rounded-xl border text-xs font-bold transition-all text-center cursor-pointer ${
                      isSelected 
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-100' 
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {r}m
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-400 font-medium">Select the geo-fence boundary. For example, 100m will block check-ins if the employee is further than 100 meters away from the target coordinates.</p>
          </div>
        </div>

        {settings && (settings.latitude !== 0 || settings.longitude !== 0) && (
          <div className="bg-emerald-50 text-emerald-800 border border-emerald-100 p-4 rounded-2xl flex items-center gap-3.5 text-xs font-bold">
            <Check className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <p>Geofence Active</p>
              <p className="text-[10px] font-medium opacity-85 mt-0.5">Last updated: {new Date(settings.updatedAt).toLocaleString()}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
