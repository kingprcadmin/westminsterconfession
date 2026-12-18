import SwiftUI

enum AppTab: Hashable { case psalter, catechesis, standards }

struct ContentView: View {
    @State private var tab: AppTab = .psalter
    @StateObject private var psalter = WebModel(start: "/psalter/")
    @StateObject private var catechesis = WebModel(start: "/memory/")
    @StateObject private var standards = WebModel(start: "/standards/")
    @State private var showSettings = false
    @AppStorage("theme") private var theme = "light"

    var body: some View {
        TabView(selection: $tab) {
            WebTab(model: psalter, rootTitle: "Psalter", showSettings: $showSettings)
                .tabItem { Label("Psalter", systemImage: "music.note.list") }
                .tag(AppTab.psalter)
            WebTab(model: catechesis, rootTitle: "Catechesis", showSettings: $showSettings)
                .tabItem { Label("Catechesis", systemImage: "checklist") }
                .tag(AppTab.catechesis)
            WebTab(model: standards, rootTitle: "Standards", showSettings: $showSettings)
                .tabItem { Label("Standards", systemImage: "book.closed") }
                .tag(AppTab.standards)
        }
        .tint(Color("AccentColor"))
        .preferredColorScheme(theme == "dark" ? .dark : theme == "light" ? .light : nil)
        .sheet(isPresented: $showSettings, onDismiss: refreshLook) {
            SettingsSheet()
        }
        .onAppear { psalter.onTheme = { theme = $0 } }
    }

    private func refreshLook() {
        [psalter, catechesis, standards].forEach { $0.reapplyLook() }
        psalter.readTheme()
    }
}

struct WebTab: View {
    @ObservedObject var model: WebModel
    let rootTitle: String
    @Binding var showSettings: Bool

    var body: some View {
        NavigationStack {
            WebView(model: model)
                .ignoresSafeArea(.container, edges: model.isFullscreen ? .all : .bottom)
                .background(Color("Paper").ignoresSafeArea())
                .navigationTitle(model.canGoBack ? model.title : rootTitle)
                .navigationBarTitleDisplayMode(.inline)
                .toolbarBackground(Color("Oxblood"), for: .navigationBar)
                .toolbarBackground(.visible, for: .navigationBar)
                .toolbarColorScheme(.dark, for: .navigationBar)
                .toolbar {
                    // The page title in a Garamond-style serif, like the website
                    ToolbarItem(placement: .principal) {
                        Text(model.canGoBack ? model.title : rootTitle)
                            .font(.custom("HoeflerText-Regular", size: 22))
                            .foregroundStyle(.white)
                            .lineLimit(1)
                    }
                    ToolbarItem(placement: .topBarLeading) {
                        if model.canGoBack {
                            Button { model.goBack() } label: {
                                Label("Back", systemImage: "chevron.left").labelStyle(.titleAndIcon)
                            }
                            .tint(.white)
                        } else {
                            // The abbey logo, where the Back button goes on inner pages
                            Image("Abbey").resizable().scaledToFit()
                                .frame(width: 30, height: 30)
                                .accessibilityLabel("The Westminster Standards")
                        }
                    }
                    .withoutGlass()
                    ToolbarItem(placement: .topBarTrailing) {
                        // Text size and theme: a gold serif "Aa", in the same gold as the logo
                        Button { showSettings = true } label: {
                            Text("Aa")
                                .font(.custom("HoeflerText-Regular", size: 23))
                                .foregroundStyle(Color.gold)
                                .frame(width: 36, height: 30)
                        }
                        .accessibilityLabel("Settings")
                    }
                    .withoutGlass()
                }
                .toolbar(model.isFullscreen ? .hidden : .visible, for: .navigationBar)
                .toolbar(model.isFullscreen || model.tabsHidden ? .hidden : .visible, for: .tabBar)
                .statusBarHidden(model.isFullscreen)
        }
    }
}

struct SettingsSheet: View {
    @StateObject private var model = WebModel(start: "/settings/")
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            WebView(model: model)
                .ignoresSafeArea(.container, edges: .bottom)
                .navigationTitle("Settings")
                .navigationBarTitleDisplayMode(.inline)
                .toolbar {
                    ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() } }
                }
        }
    }
}

extension ToolbarContent {
    /// On iOS 26 and later, stops the bar drawing a glass bubble behind this item.
    @ToolbarContentBuilder func withoutGlass() -> some ToolbarContent {
        if #available(iOS 26.0, *) { self.sharedBackgroundVisibility(.hidden) } else { self }
    }
}

extension Color {
    /// The gold of the logo outline (#d4b26a).
    static let gold = Color(red: 0xd4 / 255, green: 0xb2 / 255, blue: 0x6a / 255)
}
