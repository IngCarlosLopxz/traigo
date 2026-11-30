import SwiftUI
import WebKit
import UIKit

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
            } else if isLoading {
                VStack(spacing: 14) {
                    ProgressView()
                        .progressViewStyle(.circular)
                        .tint(Color(red: 16 / 255, green: 185 / 255, blue: 129 / 255))
                        .scaleEffect(1.2)
                    Text("Cargando Traigo...")
                        .font(.footnote.weight(.semibold))
                        .foregroundStyle(.gray)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background(Color(red: 12 / 255, green: 12 / 255, blue: 14 / 255).ignoresSafeArea())
            }
        }
        .statusBarHidden(false)
    }
}

struct TraigoWebView: UIViewRepresentable {
    let url: URL
    let reloadTrigger: UUID
    @Binding var isLoading: Bool
    @Binding var loadError: String?

    func makeCoordinator() -> Coordinator {
        Coordinator(parent: self)
    }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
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

        context.coordinator.lastTrigger = reloadTrigger
        webView.load(URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20))
        return webView
    }

    func updateUIView(_ webView: WKWebView, context: Context) {
        if context.coordinator.lastTrigger != reloadTrigger {
            context.coordinator.lastTrigger = reloadTrigger
            webView.load(URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20))
        }
    }

    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate {
        let parent: TraigoWebView
        var lastTrigger: UUID?

        init(parent: TraigoWebView) {
            self.parent = parent
        }

        func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
            DispatchQueue.main.async {
                self.parent.loadError = nil
            }
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            DispatchQueue.main.async {
                self.parent.isLoading = false
                self.parent.loadError = nil
            }
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            let nsError = error as NSError
            if nsError.code == NSURLErrorCancelled { return }
            DispatchQueue.main.async {
                self.parent.isLoading = false
                self.parent.loadError = error.localizedDescription
            }
        }

        @MainActor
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

        @MainActor
        func webView(
            _ webView: WKWebView,
            requestMediaCapturePermissionFor origin: WKSecurityOrigin,
            initiatedByFrame frame: WKFrameInfo,
            type: WKMediaCaptureType,
            decisionHandler: @escaping @MainActor @Sendable (WKPermissionDecision) -> Void
        ) {
            decisionHandler(.grant)
        }
    }
}
