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
    }
}

/// White clock and battery over the oxblood bar.
final class MainHost: UIHostingController<ContentView> {
    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }
}
