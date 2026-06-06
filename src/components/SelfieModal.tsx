import React, { useRef, useState, useEffect } from 'react';
import { Camera, X, Check, RotateCcw, AlertCircle, Loader } from 'lucide-react';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';
import { storage } from '../lib/firebase';

interface SelfieModalProps {
  employeeId: string;
  adminId: string;
  actionType: 'check-in' | 'check-out';
  onConfirm: (photoUrl: string) => void;
  onCancel: () => void;
  showNotification: (message: string, type: 'success' | 'error') => void;
}

export default function SelfieModal({
  employeeId,
  adminId,
  actionType,
  onConfirm,
  onCancel,
  showNotification
}: SelfieModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [permissionState, setPermissionState] = useState<'prompt' | 'granted' | 'denied' | 'error'>('prompt');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [uploading, setUploading] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(true);

  // Start back/front camera when modal opens
  useEffect(() => {
    let activeStream: MediaStream | null = null;
    
    async function startCamera() {
      setCameraLoading(true);
      setPermissionState('prompt');
      setErrorMessage('');
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user', // Prefer front camera
            width: { ideal: 640 },
            height: { ideal: 480 }
          },
          audio: false
        });
        
        activeStream = mediaStream;
        setStream(mediaStream);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
        setPermissionState('granted');
      } catch (err: unknown) {
        console.error('Camera access error:', err);
        setPermissionState('denied');
        let msg = 'Could not access front camera.';
        const errorVal = err as Record<string, string>;
        if (errorVal && (errorVal.name === 'NotAllowedError' || errorVal.name === 'PermissionDeniedError')) {
          msg = 'Camera permission denied. Please allow camera access in your browser.';
        } else if (errorVal && (errorVal.name === 'NotFoundError' || errorVal.name === 'DevicesNotFoundError')) {
          msg = 'No camera found on this device.';
        }
        setErrorMessage(msg);
        showNotification(msg, 'error');
      } finally {
        setCameraLoading(false);
      }
    }

    startCamera();

    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [showNotification]);

  const handleCapture = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const context = canvas.getContext('2d');
    if (!context) return;

    // Use smaller resolution and square crop for beautiful visual & compression
    const size = Math.min(video.videoWidth, video.videoHeight) || 480;
    const startX = ((video.videoWidth || size) - size) / 2;
    const startY = ((video.videoHeight || size) - size) / 2;

    canvas.width = 400;
    canvas.height = 400;

    // Flip horizontally for a mirrored preview (feels natural for selfies)
    context.translate(canvas.width, 0);
    context.scale(-1, 1);

    context.drawImage(
      video,
      startX, startY, size, size,
      0, 0, canvas.width, canvas.height
    );

    // Reset transform
    context.setTransform(1, 0, 0, 1, 0, 0);

    // Compress to 60% quality jpeg
    const dataUrl = canvas.toDataURL('image/jpeg', 0.6);
    setCapturedImage(dataUrl);

    // Stop streams once captured to save battery/power
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const handleRetake = async () => {
    setCapturedImage(null);
    setCameraLoading(true);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 }
        },
        audio: false
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err: unknown) {
      console.error('Error restarting camera:', err);
      showNotification('Could not restart camera.', 'error');
    } finally {
      setCameraLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!capturedImage) return;

    setUploading(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const stamp = Date.now();
      const pathSuffix = actionType === 'check-in' ? 'checkin' : 'checkout';
      const storagePath = `selfies/${adminId}/${employeeId}/${today}_${pathSuffix}_${stamp}.jpg`;
      
      const storageRef = ref(storage, storagePath);
      
      // Upload using base64 format helper string
      await uploadString(storageRef, capturedImage, 'data_url');
      const downloadUrl = await getDownloadURL(storageRef);
      
      showNotification('Selfie uploaded successfully!', 'success');
      onConfirm(downloadUrl);
    } catch (err: unknown) {
      console.error('Selfie upload error:', err);
      showNotification('Failed to upload selfie. Check storage settings or connection.', 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-[32px] w-full max-w-md shadow-2xl overflow-hidden border border-slate-100 flex flex-col my-auto">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-black text-slate-800 tracking-tight">
              Selfie Attendance Verification
            </h3>
            <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mt-0.5">
              Action Required: {actionType === 'check-in' ? 'Check In Selfie' : 'Check Out Selfie'}
            </p>
          </div>
          <button 
            type="button"
            onClick={onCancel}
            disabled={uploading}
            className="p-2 text-slate-400 hover:bg-slate-50 rounded-xl transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Camera / Image Screen */}
        <div className="p-6 bg-slate-950 flex flex-col items-center justify-center relative aspect-square w-full">
          {cameraLoading && !capturedImage && (
            <div className="flex flex-col items-center gap-3 text-slate-400">
              <Loader className="w-8 h-8 text-blue-500 animate-spin" />
              <p className="text-xs font-semibold">Configuring Camera stream...</p>
            </div>
          )}

          {permissionState === 'denied' && (
            <div className="p-8 text-center text-slate-400 space-y-4 max-w-xs">
              <div className="mx-auto w-12 h-12 bg-rose-950/50 text-rose-500 rounded-2xl flex items-center justify-center border border-rose-500/20">
                <AlertCircle className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-200">Camera Permission Required</p>
              <p className="text-xs leading-relaxed text-slate-400">
                {errorMessage || 'Camera access block detected. You cannot save attendance without selfie confirmation.'}
              </p>
              <button
                type="button"
                onClick={onCancel}
                className="mt-2 text-xs bg-slate-800 hover:bg-slate-700 text-white font-bold px-4 py-2.5 rounded-xl cursor-pointer"
              >
                Go Back
              </button>
            </div>
          )}

          {permissionState === 'granted' && !capturedImage && (
            <div className="relative w-full h-full overflow-hidden rounded-2xl">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover scale-x-[-1]" // mirror effect
              />
              <div className="absolute bottom-4 left-0 right-0 flex justify-center">
                <button
                  type="button"
                  onClick={handleCapture}
                  className="bg-white text-slate-900 border border-slate-200 hover:bg-slate-100 font-bold p-4 rounded-full shadow-lg transition-transform active:scale-95 duration-75 flex items-center justify-center cursor-pointer"
                >
                  <Camera className="w-6 h-6" />
                </button>
              </div>
            </div>
          )}

          {capturedImage && (
            <div className="relative w-full h-full rounded-2xl overflow-hidden bg-slate-900 border border-slate-800">
              <img
                src={capturedImage}
                alt="Selfie Preview"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              {uploading && (
                <div className="absolute inset-0 bg-slate-950/80 flex flex-col items-center justify-center gap-3 text-white">
                  <Loader className="w-8 h-8 text-blue-500 animate-spin" />
                  <p className="text-xs font-black tracking-widest uppercase text-slate-300">Uploading Selfie...</p>
                </div>
              )}
            </div>
          )}

          <canvas ref={canvasRef} className="hidden" />
        </div>

        {/* Bottom Actions */}
        <div className="p-6 bg-slate-50 border-t border-slate-100 flex flex-col gap-3">
          {capturedImage ? (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleRetake}
                disabled={uploading}
                className="flex-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold py-3.5 rounded-2xl flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Retake</span>
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={uploading}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-black py-3.5 rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-100 transition-all cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Confirm & Mark</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onCancel}
              className="w-full bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold py-3.5 rounded-2xl text-center transition-all cursor-pointer"
            >
              Cancel
            </button>
          )}
          <p className="text-[10px] text-center text-slate-400 font-bold uppercase tracking-widest mt-1">
            Photos are compressed and kept securely for compliance audits
          </p>
        </div>

      </div>
    </div>
  );
}
