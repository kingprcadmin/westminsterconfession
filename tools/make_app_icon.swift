// Draws the app icon: a simple gold outline of Westminster Abbey's west front
// (two towers, the gable and the great door) inside an oval, on oxblood.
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

// Proportions follow the PRC emblem: a wide oval, the towers well apart.
let cx = 512.0, cy = 548.0, rx = 345.0, ry = 240.0
func onCircleBelow(_ x: Double) -> Double { cy + ry * max(0, 1 - pow((x - cx) / rx, 2)).squareRoot() }
func line(_ pts: [(Double, Double)]) {
  ctx.beginPath(); ctx.move(to: CGPoint(x: pts[0].0, y: pts[0].1))
  for p in pts.dropFirst() { ctx.addLine(to: CGPoint(x: p.0, y: p.1)) }
  ctx.strokePath()
}
let towers = [(272.0, 376.0), (648.0, 752.0)]

// The oval, passing behind the towers
ctx.strokeEllipse(in: CGRect(x: cx - rx, y: cy - ry, width: 2 * rx, height: 2 * ry))
ctx.setFillColor(CGColor(srgbRed: 0x5b / 255, green: 0x1f / 255, blue: 0x1f / 255, alpha: 1))
for (a, b) in towers { ctx.fill(CGRect(x: a + 15, y: 150, width: b - a - 30, height: min(onCircleBelow(a), onCircleBelow(b)) - 40 - 150)) }

// Two towers: their sides rise above the oval; a band crosses each near the top.
let top = 238.0, bar = 290.0
for (a, b) in towers {
  line([(a, top), (a, onCircleBelow(a))])
  line([(b, top), (b, onCircleBelow(b))])
  line([(a, bar), (b, bar)])
}

// The string course between the towers, and the gable above it
let band = 500.0
line([(376, band), (648, band)])
line([(376, band), (512, 408), (648, band)])

// The great west door: a round-headed arch standing on the oval
let dl = 466.0, dr = 558.0
ctx.beginPath()
ctx.move(to: CGPoint(x: dl, y: onCircleBelow(dl)))
ctx.addLine(to: CGPoint(x: dl, y: 712))
ctx.addArc(center: CGPoint(x: 512, y: 712), radius: 46, startAngle: .pi, endAngle: 0, clockwise: false)
ctx.addLine(to: CGPoint(x: dr, y: onCircleBelow(dr)))
ctx.strokePath()

let out = ctx.makeImage()!
let dest = CGImageDestinationCreateWithURL(URL(fileURLWithPath: dst) as CFURL, UTType.png.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(dest, out, nil)
CGImageDestinationFinalize(dest)
print("wrote \(dst) \(S)x\(S)")
