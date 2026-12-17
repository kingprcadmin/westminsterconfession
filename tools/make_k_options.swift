// Draws K options for the King PRC page from the abbey logo.
// Usage: swiftc -O tools/make_k_options.swift -o mk && ./mk OUTDIR
// Writes k1.png … k6.png (1024 square) and k-options.png (a labelled sheet of all six).
import Foundation
import CoreGraphics
import CoreText
import ImageIO
import UniformTypeIdentifiers

let outDir = CommandLine.arguments[1]
let rgb = CGColorSpace(name: CGColorSpace.sRGB)!
func col(_ h: Int) -> CGColor { CGColor(srgbRed: CGFloat((h >> 16) & 255) / 255, green: CGFloat((h >> 8) & 255) / 255, blue: CGFloat(h & 255) / 255, alpha: 1) }
let oxblood = col(0x5b1f1f), deep = col(0x3d1212), gold = col(0xd4b26a), navy = col(0x1f2d44), navyDeep = col(0x15203a)

func pts(_ a: [(Double, Double)]) -> [CGPoint] { a.map { CGPoint(x: $0.0, y: $0.1) } }

// The abbey outline, as in the app icon (y downward, 1024 square).
func abbey(door: Bool) -> CGPath {
  let p = CGMutablePath()
  if door {
    p.addLines(between: pts([(458, 806), (236, 806), (236, 300), (372, 300), (372, 520), (512, 410), (652, 520), (652, 300),
                             (788, 300), (788, 806), (566, 806), (566, 690), (512, 618), (458, 690)]))
  } else {
    p.addLines(between: pts([(236, 806), (236, 300), (372, 300), (372, 520), (512, 410), (652, 520), (652, 300), (788, 300), (788, 806)]))
  }
  p.closeSubpath(); return p
}
let pinnacles: [[(Double, Double)]] = [236.0, 372, 652, 788].map { [($0, 300), ($0, 226)] }

// A K drawn in the same manner: an upright wall with two arms that lean out like the towers.
func kShape(door: Bool) -> CGPath {
  let p = CGMutablePath()
  var a: [(Double, Double)] = [(250, 236), (420, 236), (420, 404), (624, 236), (790, 236), (586, 512), (790, 788), (624, 788), (420, 620), (420, 788)]
  // The great door at the foot of the upright, open at the bottom as in the abbey.
  if door { a += [(374, 788), (374, 706), (335, 656), (296, 706), (296, 788)] }
  a += [(250, 788)]
  p.addLines(between: pts(a)); p.closeSubpath(); return p
}

func tile(_ ctx: CGContext, _ n: Int) {
  let bg = n == 6 ? navy : oxblood, fill = n == 6 ? navyDeep : deep
  ctx.setFillColor(bg); ctx.fill(CGRect(x: 0, y: 0, width: 1024, height: 1024))
  ctx.setStrokeColor(gold); ctx.setLineWidth(30); ctx.setLineCap(.round); ctx.setLineJoin(.round)
  func draw(_ path: CGPath) { ctx.addPath(path); ctx.setFillColor(fill); ctx.fillPath(); ctx.addPath(path); ctx.strokePath() }
  func lines(_ l: [[(Double, Double)]]) { for s in l { ctx.beginPath(); ctx.addLines(between: pts(s)); ctx.strokePath() } }
  ctx.saveGState()
  switch n {
  case 1, 2:
    // The logo itself, turned a quarter to the right: the base becomes the stem, the towers the arms.
    ctx.translateBy(x: 1024 + 10, y: 0); ctx.rotate(by: .pi / 2)
    draw(abbey(door: n == 1)); if n == 1 { lines(pinnacles) }
  case 3, 6:
    draw(kShape(door: true))
    // Pinnacles on the top corners, as on the towers
    lines([250.0, 420, 624, 790].map { [($0, 236), ($0, 166)] })
  case 4:
    draw(kShape(door: true))
  default:
    draw(kShape(door: false))
  }
  ctx.restoreGState()
}

func save(_ img: CGImage, _ name: String) {
  let d = CGImageDestinationCreateWithURL(URL(fileURLWithPath: outDir + "/" + name) as CFURL, UTType.png.identifier as CFString, 1, nil)!
  CGImageDestinationAddImage(d, img, nil); CGImageDestinationFinalize(d)
}
func newCtx(_ w: Int, _ h: Int) -> CGContext {
  let c = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0, space: rgb, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
  c.translateBy(x: 0, y: CGFloat(h)); c.scaleBy(x: 1, y: -1); return c
}

for n in 1...6 { let c = newCtx(1024, 1024); tile(c, n); save(c.makeImage()!, "k\(n).png") }

// The sheet: three across, two down, a number under each.
let T = 400, G = 40, W = 3 * T + 4 * G, H = 2 * (T + 70) + 2 * G
let s = newCtx(W, H)
s.setFillColor(col(0xf8f5ee)); s.fill(CGRect(x: 0, y: 0, width: W, height: H))
for n in 1...6 {
  let i = (n - 1) % 3, j = (n - 1) / 3
  let x = G + i * (T + G), y = G + j * (T + 70 + G)
  s.saveGState(); s.translateBy(x: CGFloat(x), y: CGFloat(y)); s.scaleBy(x: CGFloat(T) / 1024, y: CGFloat(T) / 1024)
  s.addPath(CGPath(roundedRect: CGRect(x: 0, y: 0, width: 1024, height: 1024), cornerWidth: 180, cornerHeight: 180, transform: nil)); s.clip()
  tile(s, n); s.restoreGState()
  let font = CTFontCreateWithName("Helvetica-Bold" as CFString, 34, nil)
  let str = NSAttributedString(string: "\(n)", attributes: [NSAttributedString.Key(kCTFontAttributeName as String): font, NSAttributedString.Key(kCTForegroundColorAttributeName as String): col(0x5b1f1f)])
  let line = CTLineCreateWithAttributedString(str)
  s.saveGState(); s.textMatrix = .identity
  s.translateBy(x: CGFloat(x + T / 2 - 10), y: CGFloat(y + T + 50)); s.scaleBy(x: 1, y: -1)
  s.textPosition = .zero; CTLineDraw(line, s); s.restoreGState()
}
save(s.makeImage()!, "k-options.png")
print("wrote k1-k6 and k-options.png to \(outDir)")
