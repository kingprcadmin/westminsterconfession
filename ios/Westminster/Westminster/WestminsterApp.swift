import SwiftUI
import AVFoundation

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    /// Normally every orientation; landscape only while a psalm's music is full screen.
    static var orientationLock: UIInterfaceOrientationMask = .all

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        // Let the psalm tunes play even when the ring/silent switch is on silent.
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default)
        // Tab labels in the same serif as the titles.
        if let serif = UIFont(name: "HoeflerText-Regular", size: 12) {
            UITabBarItem.appearance().setTitleTextAttributes([.font: serif], for: .normal)
            UITabBarItem.appearance().setTitleTextAttributes([.font: serif], for: .selected)
            let tabs = UITabBarAppearance()
            tabs.configureWithDefaultBackground()
            for layout in [tabs.stackedLayoutAppearance, tabs.inlineLayoutAppearance, tabs.compactInlineLayoutAppearance] {
                layout.normal.titleTextAttributes = [.font: serif]
                layout.selected.titleTextAttributes = [.font: serif]
            }
            UITabBar.appearance().standardAppearance = tabs
            UITabBar.appearance().scrollEdgeAppearance = tabs
        }
        return true
    }

    func application(_ application: UIApplication, configurationForConnecting session: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: nil, sessionRole: session.role)
        config.delegateClass = SceneDelegate.self
        return config
    }

    func application(_ application: UIApplication, supportedInterfaceOrientationsFor window: UIWindow?) -> UIInterfaceOrientationMask {
        AppDelegate.orientationLock
    }

    static func setOrientation(landscape: Bool) {
        orientationLock = landscape ? .landscape : .all
        guard let scene = UIApplication.shared.connectedScenes.compactMap({ $0 as? UIWindowScene }).first else { return }
        scene.windows.first?.rootViewController?.setNeedsUpdateOfSupportedInterfaceOrientations()
        let mask: UIInterfaceOrientationMask = landscape ? .landscapeRight : .portrait
        scene.requestGeometryUpdate(.iOS(interfaceOrientations: mask)) { _ in }
    }
}

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene: windowScene)
        window.rootViewController = MainHost(rootView: ContentView())
        window.makeKeyAndVisible()
        self.window = window
        report(windowScene)
    }

    // Tell the pages when the window really turns. Opening an iPhone Duo changes the shape of the
    // screen but not its orientation, so it does not count as turning sideways.
    func windowScene(_ windowScene: UIWindowScene, didUpdate previousCoordinateSpace: UICoordinateSpace,
                     interfaceOrientation previousInterfaceOrientation: UIInterfaceOrientation,
                     traitCollection previousTraitCollection: UITraitCollection) {
        report(windowScene)
    }

    // How the phone itself is held. Unfolding an iPhone Duo gives a wide screen while the phone is still
    // held upright, so a wide window alone does not count as sideways.
    private var heldSideways: Bool?
    private var orientationWatch: NSObjectProtocol?

    private func report(_ scene: UIWindowScene) {
        if orientationWatch == nil {
            UIDevice.current.beginGeneratingDeviceOrientationNotifications()
            orientationWatch = NotificationCenter.default.addObserver(forName: UIDevice.orientationDidChangeNotification, object: nil, queue: .main) { [weak self, weak scene] _ in
                MainActor.assumeIsolated { if let scene { self?.report(scene) } }
            }
        }
        let device = UIDevice.current.orientation
        if device.isValidInterfaceOrientation { heldSideways = device.isLandscape }
        else if heldSideways == nil { heldSideways = scene.interfaceOrientation.isLandscape && scene.coordinateSpace.bounds.width < 1000 }
        let size = scene.coordinateSpace.bounds.size
        let land = (heldSideways ?? false) && size.width > size.height
        guard WebModel.isLandscape != land else { return }
        WebModel.isLandscape = land
        NotificationCenter.default.post(name: WebModel.orientationChanged, object: nil)
    }
}

/// White clock and battery over the oxblood bar.
final class MainHost: UIHostingController<ContentView> {
    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }
}
