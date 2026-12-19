// Makes the Google Play feature graphic (1024 x 500): the icon, the app's name and subtitle on oxblood.
import AppKit
let w = 1024.0, h = 500.0
let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(w), pixelsHigh: Int(h), bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
NSColor(srgbRed: 0x5B/255.0, green: 0x1F/255.0, blue: 0x1F/255.0, alpha: 1).setFill()
NSRect(x: 0, y: 0, width: w, height: h).fill()
let gold = NSColor(srgbRed: 0xD4/255.0, green: 0xB2/255.0, blue: 0x6A/255.0, alpha: 1)
if let icon = NSImage(contentsOfFile: CommandLine.arguments[1]) {
    let r = NSRect(x: 80, y: 120, width: 260, height: 260)
    let clip = NSBezierPath(roundedRect: r, xRadius: 58, yRadius: 58); clip.addClip()
    icon.draw(in: r)
    NSGraphicsContext.current?.cgContext.resetClip()
    gold.withAlphaComponent(0.6).setStroke(); clip.lineWidth = 2; clip.stroke()
}
func text(_ s: String, _ font: NSFont, _ color: NSColor, _ y: Double) {
    NSAttributedString(string: s, attributes: [.font: font, .foregroundColor: color]).draw(at: NSPoint(x: 400, y: y))
}
let serif = { (size: Double) in NSFont(name: "Hoefler Text", size: size) ?? NSFont.systemFont(ofSize: size) }
text("Glorify & Enjoy", serif(68), .white, 255)
text("Westminster Standards", serif(36), gold, 195)
text("& Scottish Psalter", serif(36), gold, 150)
NSGraphicsContext.current?.flushGraphics()
try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: CommandLine.arguments[2]))
