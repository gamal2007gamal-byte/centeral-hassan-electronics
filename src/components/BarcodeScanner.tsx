import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, X, AlertTriangle, RefreshCw, Keyboard } from 'lucide-react';

interface BarcodeScannerProps {
  onScanSuccess: (barcode: string) => void;
  onClose: () => void;
}

export default function BarcodeScanner({ onScanSuccess, onClose }: BarcodeScannerProps) {
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [manualBarcode, setManualBarcode] = useState<string>('');
  const [showManualInput, setShowManualInput] = useState<boolean>(false);
  const qrCodeInstanceRef = useRef<Html5Qrcode | null>(null);
  const scannerId = 'reader-viewport';

  // Request camera list and initialize scanner
  useEffect(() => {
    // Standard delay to ensure container element is mounted in DOM
    const timer = setTimeout(() => {
      startCameraDiscovery();
    }, 200);

    return () => {
      clearTimeout(timer);
      stopScanner();
    };
  }, []);

  const startCameraDiscovery = async () => {
    try {
      // Prompt user for camera permission and list devices
      const devices = await Html5Qrcode.getCameras();
      if (devices && devices.length > 0) {
        setCameras(devices);
        
        // Try to pre-select back camera (usually containing "back" or "rear" in name or label)
        const backCamera = devices.find(
          device => 
            device.label.toLowerCase().includes('back') || 
            device.label.toLowerCase().includes('rear') ||
            device.label.toLowerCase().includes('خلفية')
        );
        const preselectedId = backCamera ? backCamera.id : devices[0].id;
        setSelectedCameraId(preselectedId);
        
        // Start scanner automatically with selected camera
        await startScanning(preselectedId);
      } else {
        setErrorMsg('لم يتم العثور على أي كاميرا متصلة بالجهاز.');
        setShowManualInput(true);
      }
    } catch (err: any) {
      console.error('Camera discovery error:', err);
      setErrorMsg(
        'تعذر الوصول إلى الكاميرا. يرجى التأكد من منح الإذن للكاميرا أو استخدام خيار الإدخال اليدوي.'
      );
      setShowManualInput(true);
    }
  };

  const startScanning = async (cameraId: string) => {
    if (isScanning) {
      await stopScanner();
    }

    setErrorMsg('');
    try {
      const html5QrCode = new Html5Qrcode(scannerId);
      qrCodeInstanceRef.current = html5QrCode;

      setIsScanning(true);
      await html5QrCode.start(
        cameraId,
        {
          fps: 15,
          qrbox: (width, height) => {
            // Ensure scan box dimensions are never smaller than 50px to satisfy library constraints
            const minDim = Math.min(width, height);
            const size = Math.max(80, minDim * 0.7);
            const boxWidth = Math.max(120, Math.floor(size));
            const boxHeight = Math.max(55, Math.floor(size * 0.6));
            return { width: boxWidth, height: boxHeight };
          },
          aspectRatio: 1.0,
        },
        (decodedText) => {
          // Success callback
          stopScanner().then(() => {
            onScanSuccess(decodedText);
          });
        },
        (errorMessage) => {
          // Quietly log scanning feedback
          // This fires multiple times a second during active camera stream, so we ignore it
        }
      );
    } catch (err: any) {
      console.error('Failed to start scanning:', err);
      setErrorMsg(`فشل تشغيل الكاميرا: ${err.message || err}`);
      setIsScanning(false);
    }
  };

  const stopScanner = async () => {
    if (qrCodeInstanceRef.current && qrCodeInstanceRef.current.isScanning) {
      try {
        await qrCodeInstanceRef.current.stop();
      } catch (err) {
        console.error('Error stopping scanner:', err);
      }
    }
    qrCodeInstanceRef.current = null;
    setIsScanning(false);
  };

  const handleCameraChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newId = e.target.value;
    setSelectedCameraId(newId);
    if (newId) {
      await startScanning(newId);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualBarcode.trim()) {
      onScanSuccess(manualBarcode.trim());
    }
  };

  return (
    <div id="barcode-scanner-overlay" className="fixed inset-0 bg-slate-950/90 z-50 flex flex-col items-center justify-center p-2 sm:p-4 backdrop-blur-md">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-[94vw] h-[88vh] md:h-auto max-w-xl overflow-hidden shadow-2xl relative flex flex-col md:max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-800 bg-slate-900/50">
          <div className="flex items-center gap-3">
            <Camera className="w-6 h-6 text-blue-500 animate-pulse" />
            <h3 className="text-lg font-bold text-white font-sans">قارئ الباركود والرموز</h3>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
            title="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 flex-1 overflow-y-auto flex flex-col gap-4 sm:gap-6">
          
          {/* Instructions */}
          <div className="text-center text-slate-300">
            <p className="text-sm">وجه الكاميرا نحو الباركود الخاص بالمنتج لقراءته تلقائياً</p>
            <p className="text-xs text-slate-500 mt-1">يدعم رموز الاستجابة السريعة (QR Code) والباركود العادي</p>
          </div>

          {/* Error Message */}
          {errorMsg && (
            <div className="bg-amber-950/30 border border-amber-900/50 rounded-xl p-4 flex gap-3 text-amber-300 text-sm">
              <AlertTriangle className="w-5 h-5 shrink-0 text-amber-500" />
              <div>
                <p className="font-semibold">تنبيه الكاميرا</p>
                <p className="text-xs mt-1 text-amber-300/80">{errorMsg}</p>
              </div>
            </div>
          )}

          {/* Scanner Viewport */}
          <div className="relative aspect-square sm:aspect-[4/3] w-full max-w-[480px] mx-auto bg-black rounded-2xl overflow-hidden border-2 border-slate-800 flex-1 min-h-[250px] md:flex-initial">
            <div id={scannerId} className="w-full h-full object-cover"></div>
            
            {/* Holographic Laser Grid Overlay */}
            {isScanning && (
              <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
                {/* Visual Scanner Box Corner Accents */}
                <div className="absolute top-6 left-6 w-8 h-8 border-t-4 border-l-4 border-blue-500 rounded-tl-md"></div>
                <div className="absolute top-6 right-6 w-8 h-8 border-t-4 border-r-4 border-blue-500 rounded-tr-md"></div>
                <div className="absolute bottom-6 left-6 w-8 h-8 border-b-4 border-l-4 border-blue-500 rounded-bl-md"></div>
                <div className="absolute bottom-6 right-6 w-8 h-8 border-b-4 border-r-4 border-blue-500 rounded-br-md"></div>
                
                {/* Red animated laser line */}
                <div className="w-[80%] h-0.5 bg-red-500 shadow-[0_0_12px_#ef4444] animate-bounce absolute top-1/2 -translate-y-1/2"></div>
              </div>
            )}
          </div>

          {/* Camera Selector (Only show if multiple cameras found) */}
          {cameras.length > 1 && (
            <div className="flex flex-col gap-2">
              <label className="text-xs text-slate-400 flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5" />
                تغيير الكاميرا النشطة:
              </label>
              <select
                value={selectedCameraId}
                onChange={handleCameraChange}
                className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2.5 text-xs focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              >
                {cameras.map((camera) => (
                  <option key={camera.id} value={camera.id}>
                    {camera.label || `كاميرا ${camera.id.substring(0, 5)}`}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Toggle Manual input fallback */}
          <div className="border-t border-slate-800/80 pt-4 flex flex-col gap-3">
            <button
              onClick={() => setShowManualInput(!showManualInput)}
              className="text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors flex items-center justify-center gap-2"
              type="button"
            >
              <Keyboard className="w-4 h-4" />
              {showManualInput ? 'إخفاء لوحة الإدخال اليدوي' : 'إدخال رقم الباركود يدوياً (للتجربة بدون كاميرا)'}
            </button>

            {showManualInput && (
              <form onSubmit={handleManualSubmit} className="flex gap-2 mt-2">
                <input
                  type="text"
                  placeholder="أدخل رقم الباركود هنا..."
                  value={manualBarcode}
                  onChange={(e) => setManualBarcode(e.target.value)}
                  className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 outline-none"
                  autoFocus
                />
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm px-5 py-2.5 rounded-xl transition-colors shrink-0"
                >
                  بحث
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Footer info */}
        <div className="bg-slate-950/40 p-4 border-t border-slate-800 text-center text-[10px] text-slate-500 font-mono">
          مركز حسن للإلكترونيات - نظام المسح الذكي
        </div>
      </div>
    </div>
  );
}
