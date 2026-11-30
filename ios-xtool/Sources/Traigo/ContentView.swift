import SwiftUI
import WebKit
import UIKit
import CoreLocation
import AVFoundation
import UserNotifications

// Cambia entre tu IP local de desarrollo y producción (https://traigo-app.vercel.app)
private let traigoServerURL = URL(string: "http://192.168.1.14:5173")!

struct ContentView: View {
    @State private var isLoading = true
    @State private var loadError: String?
    @State private var reloadTrigger = UUID()

    var body: some View {
        ZStack {
            Color(red: 12 / 255, green: 12 / 255, blue: 14 / 255)
                .ignoresSafeArea()

            TraigoWebView(
                url: traigoServerURL,
                reloadTrigger: reloadTrigger,
                isLoading: $isLoading,
                loadError: $loadError
            )
            .ignoresSafeArea()

            if let errorMessage = loadError {
                VStack(spacing: 16) {
                    Image(systemName: "wifi.exclamationmark")
                        .font(.system(size: 42, weight: .bold))
                        .foregroundStyle(Color(red: 16 / 255, green: 185 / 255, blue: 129 / 255))

                    Text("No se pudo conectar con Traigo")
                        .font(.headline)
                        .foregroundStyle(.white)

                    Text("\(errorMessage)\n\nServidor: \(traigoServerURL.absoluteString)")
                        .font(.caption)
                        .foregroundStyle(.gray)
                        .multilineTextAlignment(.center)
                        .padding(.horizontal, 28)

                    Button {
                        loadError = nil
                        isLoading = true
                        reloadTrigger = UUID()
                    } label: {
                        Text("Reintentar")
                            .font(.subheadline.bold())
                            .foregroundStyle(.black)
                            .padding(.horizontal, 28)
                            .padding(.vertical, 12)
                            .background(Color(red: 16 / 255, green: 185 / 255, blue: 129 / 255))
                            .clipShape(Capsule())
                    }
                    .padding(.top, 4)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background(Color(red: 12 / 255, green: 12 / 255, blue: 14 / 255).ignoresSafeArea())
            }
        }
        .statusBarHidden(false)
    }
}

private let geolocationBridgeJS = """
(function() {
  if (window.__traigoNativeGeoPatched) return;
  window.__traigoNativeGeoPatched = true;

  var watchCallbacks = {};
  var nextWatchId = 1;
  var pendingSingle = [];

  window.__traigoNativeGeoUpdate = function(pos) {
    var payload = {
      coords: {
        latitude: pos.latitude,
        longitude: pos.longitude,
        accuracy: pos.accuracy || 10,
        altitude: pos.altitude !== undefined ? pos.altitude : null,
        altitudeAccuracy: pos.altitudeAccuracy !== undefined ? pos.altitudeAccuracy : null,
        heading: pos.heading !== undefined && pos.heading >= 0 ? pos.heading : null,
        speed: pos.speed !== undefined && pos.speed >= 0 ? pos.speed : null
      },
      timestamp: pos.timestamp || Date.now()
    };

    var singles = pendingSingle.splice(0, pendingSingle.length);
    for (var i = 0; i < singles.length; i++) {
      try { singles[i].success(payload); } catch (e) {}
    }

    var keys = Object.keys(watchCallbacks);
    for (var j = 0; j < keys.length; j++) {
      var cb = watchCallbacks[keys[j]];
      if (cb && cb.success) {
        try { cb.success(payload); } catch (e) {}
      }
    }
  };

  window.__traigoNativeGeoError = function(code, message) {
    var err = {
      code: code || 1,
      message: message || "Ubicación no disponible",
      PERMISSION_DENIED: 1,
      POSITION_UNAVAILABLE: 2,
      TIMEOUT: 3
    };

    var singles = pendingSingle.splice(0, pendingSingle.length);
    for (var i = 0; i < singles.length; i++) {
      if (singles[i].error) {
        try { singles[i].error(err); } catch (e) {}
      }
    }

    var keys = Object.keys(watchCallbacks);
    for (var j = 0; j < keys.length; j++) {
      var cb = watchCallbacks[keys[j]];
      if (cb && cb.error) {
        try { cb.error(err); } catch (e) {}
      }
    }
  };

  var geoShim = {
    getCurrentPosition: function(success, error) {
      if (typeof success !== "function") return;
      pendingSingle.push({ success: success, error: error });
      try {
        window.webkit.messageHandlers.traigoGeo.postMessage({ action: "getCurrentPosition" });
      } catch (e) {
        window.__traigoNativeGeoError(2, "Puente nativo no disponible");
      }
    },
    watchPosition: function(success, error) {
      var id = nextWatchId++;
      watchCallbacks[id] = { success: success, error: error };
      try {
        window.webkit.messageHandlers.traigoGeo.postMessage({ action: "startWatch" });
      } catch (e) {}
      return id;
    },
    clearWatch: function(id) {
      delete watchCallbacks[id];
      if (Object.keys(watchCallbacks).length === 0) {
        try {
          window.webkit.messageHandlers.traigoGeo.postMessage({ action: "stopWatch" });
        } catch (e) {}
      }
    }
  };

  try {
    Object.defineProperty(navigator, "geolocation", {
      value: geoShim,
      configurable: true
    });
  } catch (e) {
    navigator.geolocation = geoShim;
  }

  window.traigoRequestNativePermissions = function() {
    try {
      window.webkit.messageHandlers.traigoGeo.postMessage({ action: "requestAllPermissions" });
    } catch (e) {}
  };
})();
"""

struct TraigoWebView: UIViewRepresentable {
    let url: URL
    let reloadTrigger: UUID
    @Binding var isLoading: Bool
    @Binding var loadError: String?

    func makeCoordinator() -> Coordinator {
        Coordinator(parent: self)
    }

    func makeUIView(context: Context) -> WKWebView {
        let contentController = WKUserContentController()
        let geoScript = WKUserScript(
            source: geolocationBridgeJS,
            injectionTime: .atDocumentStart,
            forMainFrameOnly: false
        )
        contentController.addUserScript(geoScript)
        contentController.add(context.coordinator, name: "traigoGeo")

        let config = WKWebViewConfiguration()
        config.userContentController = contentController
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.websiteDataStore = .default()

        let webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = context.coordinator
        webView.uiDelegate = context.coordinator
        webView.isOpaque = false
        webView.backgroundColor = UIColor(red: 12 / 255, green: 12 / 255, blue: 14 / 255, alpha: 1)
        webView.scrollView.backgroundColor = UIColor(red: 12 / 255, green: 12 / 255, blue: 14 / 255, alpha: 1)
        webView.scrollView.bounces = false
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.allowsBackForwardNavigationGestures = true

        context.coordinator.webView = webView
        context.coordinator.lastTrigger = reloadTrigger
        context.coordinator.requestInitialNativePermissions()

        webView.load(URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20))
        return webView
    }

    func updateUIView(_ webView: WKWebView, context: Context) {
        if context.coordinator.lastTrigger != reloadTrigger {
            context.coordinator.lastTrigger = reloadTrigger
            webView.load(URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20))
        }
    }

    static func dismantleUIView(_ uiView: WKWebView, coordinator: Coordinator) {
        uiView.configuration.userContentController.removeScriptMessageHandler(forName: "traigoGeo")
        coordinator.stopLocationUpdates()
    }

    @MainActor
    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, CLLocationManagerDelegate {
        let parent: TraigoWebView
        var lastTrigger: UUID?
        weak var webView: WKWebView?

        private let locationManager = CLLocationManager()
        private var lastLocation: CLLocation?
        private var isWatchingLocation = false
        private var pendingSingleLocationRequest = false
        private var isSequentialPermissionFlowRunning = false
        private var waitingForLocationAuthPrompt = false

        init(parent: TraigoWebView) {
            self.parent = parent
            super.init()
            self.locationManager.delegate = self
            self.locationManager.desiredAccuracy = kCLLocationAccuracyBest
            self.locationManager.distanceFilter = 10
        }

        func requestInitialNativePermissions() {
            guard !isSequentialPermissionFlowRunning else { return }
            isSequentialPermissionFlowRunning = true

            // Paso 1: Ubicación (los siguientes permisos esperan a que el usuario responda este)
            let status = locationManager.authorizationStatus
            if status == .notDetermined {
                waitingForLocationAuthPrompt = true
                locationManager.requestWhenInUseAuthorization()
            } else {
                if status == .authorizedWhenInUse || status == .authorizedAlways {
                    locationManager.startUpdatingLocation()
                }
                scheduleNextPermissionStep {
                    self.requestNotificationsThenMedia()
                }
            }
        }

        private func scheduleNextPermissionStep(_ action: @escaping @MainActor () -> Void) {
            Task { @MainActor in
                try? await Task.sleep(nanoseconds: 350_000_000)
                action()
            }
        }

        private func requestNotificationsThenMedia() {
            // Paso 2: Notificaciones (async/await compatible con Swift 6)
            Task { @MainActor in
                let center = UNUserNotificationCenter.current()
                let settings = await center.notificationSettings()
                if settings.authorizationStatus == .notDetermined {
                    _ = try? await center.requestAuthorization(options: [.alert, .sound, .badge])
                    self.scheduleNextPermissionStep {
                        self.requestMicrophoneThenCamera()
                    }
                } else {
                    self.requestMicrophoneThenCamera()
                }
            }
        }

        private func requestMicrophoneThenCamera() {
            // Paso 3: Micrófono -> Paso 4: Cámara (uno tras otro)
            if AVCaptureDevice.authorizationStatus(for: .audio) == .notDetermined {
                AVCaptureDevice.requestAccess(for: .audio) { _ in
                    Task { @MainActor in
                        self.scheduleNextPermissionStep {
                            self.requestCameraStep()
                        }
                    }
                }
            } else {
                requestCameraStep()
            }
        }

        private func requestCameraStep() {
            if AVCaptureDevice.authorizationStatus(for: .video) == .notDetermined {
                AVCaptureDevice.requestAccess(for: .video) { _ in
                    Task { @MainActor in
                        self.isSequentialPermissionFlowRunning = false
                    }
                }
            } else {
                isSequentialPermissionFlowRunning = false
            }
        }

        func stopLocationUpdates() {
            isWatchingLocation = false
            pendingSingleLocationRequest = false
            locationManager.stopUpdatingLocation()
        }

        private func pushLocationToWeb(_ location: CLLocation) {
            lastLocation = location
            let js = String(
                format: "window.__traigoNativeGeoUpdate && window.__traigoNativeGeoUpdate({latitude:%.7f,longitude:%.7f,accuracy:%.2f,altitude:%.2f,heading:%.2f,speed:%.2f,timestamp:%.0f});",
                location.coordinate.latitude,
                location.coordinate.longitude,
                max(1, location.horizontalAccuracy),
                location.altitude,
                location.course,
                location.speed,
                location.timestamp.timeIntervalSince1970 * 1000
            )
            webView?.evaluateJavaScript(js, completionHandler: nil)
        }

        private func pushLocationErrorToWeb(code: Int, message: String) {
            let escaped = message
                .replacingOccurrences(of: "\\", with: "\\\\")
                .replacingOccurrences(of: "\"", with: "\\\"")
            let js = "window.__traigoNativeGeoError && window.__traigoNativeGeoError(\(code), \"\(escaped)\");"
            webView?.evaluateJavaScript(js, completionHandler: nil)
        }

        // MARK: - WKScriptMessageHandler

        func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
            guard message.name == "traigoGeo",
                  let body = message.body as? [String: Any],
                  let action = body["action"] as? String else {
                return
            }

            switch action {
            case "requestAllPermissions":
                requestInitialNativePermissions()

            case "getCurrentPosition":
                pendingSingleLocationRequest = true
                let status = locationManager.authorizationStatus
                if status == .notDetermined {
                    locationManager.requestWhenInUseAuthorization()
                } else if status == .denied || status == .restricted {
                    pendingSingleLocationRequest = false
                    pushLocationErrorToWeb(code: 1, message: "Permiso de ubicación denegado en Ajustes de iOS.")
                } else if let cached = lastLocation, Date().timeIntervalSince(cached.timestamp) < 15 {
                    pendingSingleLocationRequest = false
                    pushLocationToWeb(cached)
                } else {
                    locationManager.requestLocation()
                }

            case "startWatch":
                isWatchingLocation = true
                let status = locationManager.authorizationStatus
                if status == .notDetermined {
                    locationManager.requestWhenInUseAuthorization()
                } else if status == .denied || status == .restricted {
                    pushLocationErrorToWeb(code: 1, message: "Permiso de ubicación denegado en Ajustes de iOS.")
                } else {
                    locationManager.startUpdatingLocation()
                    if let cached = lastLocation {
                        pushLocationToWeb(cached)
                    }
                }

            case "stopWatch":
                isWatchingLocation = false
                if !pendingSingleLocationRequest {
                    locationManager.stopUpdatingLocation()
                }

            default:
                break
            }
        }

        // MARK: - CLLocationManagerDelegate

        nonisolated func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
            let status = manager.authorizationStatus
            Task { @MainActor in
                switch status {
                case .authorizedWhenInUse, .authorizedAlways:
                    if self.isWatchingLocation || self.pendingSingleLocationRequest {
                        self.locationManager.startUpdatingLocation()
                    } else {
                        self.locationManager.requestLocation()
                    }
                case .denied, .restricted:
                    if self.isWatchingLocation || self.pendingSingleLocationRequest {
                        self.pendingSingleLocationRequest = false
                        self.pushLocationErrorToWeb(code: 1, message: "Permiso de ubicación denegado en iOS.")
                    }
                default:
                    break
                }

                // Si estábamos esperando la respuesta del usuario en el paso 1, continuar con el paso 2
                if self.waitingForLocationAuthPrompt && status != .notDetermined {
                    self.waitingForLocationAuthPrompt = false
                    self.scheduleNextPermissionStep {
                        self.requestNotificationsThenMedia()
                    }
                }
            }
        }

        nonisolated func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
            guard let latest = locations.last else { return }
            Task { @MainActor in
                self.pendingSingleLocationRequest = false
                self.pushLocationToWeb(latest)
                if !self.isWatchingLocation {
                    self.locationManager.stopUpdatingLocation()
                }
            }
        }

        nonisolated func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
            Task { @MainActor in
                let nsErr = error as NSError
                // kCLErrorLocationUnknown (0) suele ser temporal mientras el GPS fija señal
                if nsErr.domain == kCLErrorDomain && nsErr.code == 0 {
                    return
                }
                self.pendingSingleLocationRequest = false
                let code = (nsErr.domain == kCLErrorDomain && nsErr.code == 1) ? 1 : 2
                self.pushLocationErrorToWeb(code: code, message: error.localizedDescription)
            }
        }

        // MARK: - WKNavigationDelegate & WKUIDelegate

        func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
            self.parent.loadError = nil
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            self.parent.isLoading = false
            self.parent.loadError = nil
            if let cached = lastLocation {
                pushLocationToWeb(cached)
            }
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            let nsError = error as NSError
            if nsError.code == NSURLErrorCancelled { return }
            self.parent.isLoading = false
            self.parent.loadError = error.localizedDescription
        }

        func webView(
            _ webView: WKWebView,
            decidePolicyFor navigationAction: WKNavigationAction,
            decisionHandler: @escaping @MainActor @Sendable (WKNavigationActionPolicy) -> Void
        ) {
            guard let targetURL = navigationAction.request.url else {
                decisionHandler(.allow)
                return
            }

            if let scheme = targetURL.scheme?.lowercased(),
               ["tel", "mailto", "sms", "whatsapp"].contains(scheme) {
                UIApplication.shared.open(targetURL)
                decisionHandler(.cancel)
                return
            }

            if navigationAction.targetFrame == nil {
                UIApplication.shared.open(targetURL)
                decisionHandler(.cancel)
                return
            }

            decisionHandler(.allow)
        }

        func webView(
            _ webView: WKWebView,
            requestMediaCapturePermissionFor origin: WKSecurityOrigin,
            initiatedByFrame frame: WKFrameInfo,
            type: WKMediaCaptureType,
            decisionHandler: @escaping @MainActor @Sendable (WKPermissionDecision) -> Void
        ) {
            switch type {
            case .microphone:
                AVCaptureDevice.requestAccess(for: .audio) { granted in
                    Task { @MainActor in
                        decisionHandler(granted ? .grant : .deny)
                    }
                }
            case .camera:
                AVCaptureDevice.requestAccess(for: .video) { granted in
                    Task { @MainActor in
                        decisionHandler(granted ? .grant : .deny)
                    }
                }
            case .cameraAndMicrophone:
                AVCaptureDevice.requestAccess(for: .video) { videoGranted in
                    AVCaptureDevice.requestAccess(for: .audio) { audioGranted in
                        Task { @MainActor in
                            decisionHandler(videoGranted && audioGranted ? .grant : .deny)
                        }
                    }
                }
            @unknown default:
                decisionHandler(.grant)
            }
        }
    }
}
