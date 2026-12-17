// Draws the app icon: a simple gold outline of Westminster Abbey's west front
// (two towers, the gable and the great door) on oxblood.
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

func line(_ pts: [(Double, Double)], close: Bool = false) {
  ctx.beginPath(); ctx.move(to: CGPoint(x: pts[0].0, y: pts[0].1))
  for p in pts.dropFirst() { ctx.addLine(to: CGPoint(x: p.0, y: p.1)) }
  if close { ctx.closePath() }
  ctx.strokePath()
}

// The outline of the west front: two towers, the gable between them, standing on one base line.
let base = 806.0, towerTop = 300.0, eaves = 520.0, peak = 410.0
let L0 = 236.0, L1 = 372.0, R0 = 652.0, R1 = 788.0
// One outline runs round the towers and gable and in round the door, so the door is open at the foot.
// The building is filled a darker red; the door shows the background.
let dl = 458.0, dr = 566.0
let front = CGMutablePath()
front.addLines(between: [(dl, base), (L0, base), (L0, towerTop), (L1, towerTop), (L1, eaves), (512, peak), (R0, eaves), (R0, towerTop),
                         (R1, towerTop), (R1, base), (dr, base), (dr, 690), (512, 618), (dl, 690)].map { CGPoint(x: $0.0, y: $0.1) })
front.closeSubpath()
ctx.addPath(front)
ctx.setFillColor(CGColor(srgbRed: 0x3d / 255, green: 0x12 / 255, blue: 0x12 / 255, alpha: 1))
ctx.fillPath()
ctx.addPath(front)
ctx.strokePath()

// Pinnacles at the corners of each tower
for x in [L0, L1, R0, R1] { line([(x, towerTop), (x, towerTop - 74)]) }


let out = ctx.makeImage()!
let dest = CGImageDestinationCreateWithURL(URL(fileURLWithPath: dst) as CFURL, UTType.png.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(dest, out, nil)
CGImageDestinationFinalize(dest)
print("wrote \(dst) \(S)x\(S)")
