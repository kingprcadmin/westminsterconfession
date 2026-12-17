// Draws the app icon: a simple gold outline of Westminster Abbey's west front
// (two towers, the gable and the great door) inside a circle, on oxblood.
// Usage: swift tools/make_app_icon.swift OUT.png SIZE [SCALE]
//   SCALE shrinks the drawing toward the centre (1 for app icons, 0.8 for the maskable web icon).
import Foundation
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers

let args = CommandLine.arguments
let dst = args[1]
let S = Int(args.count > 2 ? args[2] : "1024")!
let shrink = Double(args.count > 3 ? args[3] : "1")!

let rgb = CGColorSpace(name: CGColorSpace.sRGB)!
let ctx = CGContext(data: nil, width: S, height: S, bitsPerComponent: 8, bytesPerRow: 0, space: rgb, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
ctx.setFillColor(CGColor(srgbRed: 0x5b / 255, green: 0x1f / 255, blue: 0x1f / 255, alpha: 1))
ctx.fill(CGRect(x: 0, y: 0, width: S, height: S))

// Work in a 1024 square with y downward.
let k = Double(S) / 1024
ctx.translateBy(x: 0, y: CGFloat(S))
ctx.scaleBy(x: CGFloat(k), y: CGFloat(-k))
ctx.translateBy(x: 512, y: 530)
ctx.scaleBy(x: CGFloat(shrink), y: CGFloat(shrink))
ctx.translateBy(x: -512, y: -530)

ctx.setStrokeColor(CGColor(srgbRed: 0xd4 / 255, green: 0xb2 / 255, blue: 0x6a / 255, alpha: 1))
ctx.setLineWidth(30)
ctx.setLineCap(.round)
ctx.setLineJoin(.round)

let cx = 512.0, cy = 560.0, r = 300.0
func onCircleBelow(_ x: Double) -> Double { cy + (r * r - (x - cx) * (x - cx)).squareRoot() }
func line(_ pts: [(Double, Double)]) {
  ctx.beginPath(); ctx.move(to: CGPoint(x: pts[0].0, y: pts[0].1))
  for p in pts.dropFirst() { ctx.addLine(to: CGPoint(x: p.0, y: p.1)) }
  ctx.strokePath()
}

// The circle, passing behind the towers
ctx.strokeEllipse(in: CGRect(x: cx - r, y: cy - r, width: 2 * r, height: 2 * r))
ctx.setFillColor(CGColor(srgbRed: 0x5b / 255, green: 0x1f / 255, blue: 0x1f / 255, alpha: 1))
for (a, b) in [(318.0, 410.0), (614.0, 706.0)] { ctx.fill(CGRect(x: a + 15, y: 150, width: b - a - 30, height: min(onCircleBelow(a), onCircleBelow(b)) - 40 - 150)) }

// Two towers: their sides rise above the circle; a band crosses each near the top.
let top = 196.0, bar = 252.0
for (a, b) in [(318.0, 410.0), (614.0, 706.0)] {
  line([(a, top), (a, onCircleBelow(a))])
  line([(b, top), (b, onCircleBelow(b))])
  line([(a, bar), (b, bar)])
}

// The string course across the front, and the gable between the towers
let band = 470.0
line([(410, band), (614, band)])
line([(410, band), (512, 392), (614, band)])

// The great west door: a pointed arch standing on the circle
let dl = 466.0, dr = 558.0
line([(dl, onCircleBelow(dl)), (dl, 700), (512, 642), (dr, 700), (dr, onCircleBelow(dr))])

let out = ctx.makeImage()!
let dest = CGImageDestinationCreateWithURL(URL(fileURLWithPath: dst) as CFURL, UTType.png.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(dest, out, nil)
CGImageDestinationFinalize(dest)
print("wrote \(dst) \(S)x\(S)")
