// Draws the app icon: the gold PRC church emblem on oxblood, no border.
// Usage: swift tools/make_app_icon.swift docs/img/prc-emblem.png out.png SIZE EMBLEM_FRACTION
import Foundation
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers

let args = CommandLine.arguments
let src = args[1], dst = args[2]
let size = Int(args.count > 3 ? args[3] : "1024")!
let frac = Double(args.count > 4 ? args[4] : "0.66")!

guard let isrc = CGImageSourceCreateWithURL(URL(fileURLWithPath: src) as CFURL, nil),
      let img = CGImageSourceCreateImageAtIndex(isrc, 0, nil) else { fatalError("cannot read \(src)") }

// Read the emblem's alpha and find the drawn area.
let w = img.width, h = img.height
var a = [UInt8](repeating: 0, count: w * h)
let gray = CGColorSpaceCreateDeviceGray()
let actx = CGContext(data: &a, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w, space: gray, bitmapInfo: CGImageAlphaInfo.alphaOnly.rawValue)!
actx.draw(img, in: CGRect(x: 0, y: 0, width: w, height: h))
var minX = w, minY = h, maxX = 0, maxY = 0
for y in 0..<h { for x in 0..<w where a[y * w + x] > 20 { minX = min(minX, x); maxX = max(maxX, x); minY = min(minY, y); maxY = max(maxY, y) } }
let crop = img.cropping(to: CGRect(x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1))!

// Scale the emblem's alpha up smoothly, then sharpen its edges.
let S = size
var m = [UInt8](repeating: 0, count: S * S)
let mctx = CGContext(data: &m, width: S, height: S, bitsPerComponent: 8, bytesPerRow: S, space: gray, bitmapInfo: CGImageAlphaInfo.alphaOnly.rawValue)!
mctx.interpolationQuality = .high
let cw = Double(crop.width), ch = Double(crop.height)
let scale = min(Double(S) * frac / cw, Double(S) * frac / ch)
let dw = cw * scale, dh = ch * scale
mctx.draw(crop, in: CGRect(x: (Double(S) - dw) / 2, y: (Double(S) - dh) / 2, width: dw, height: dh))

func smooth(_ v: Double) -> Double { let t = max(0, min(1, (v - 0.30) / 0.40)); return t * t * (3 - 2 * t) }
let bg = (0x5b, 0x1f, 0x1f), fg = (0xd4, 0xb2, 0x6a)
var px = [UInt8](repeating: 255, count: S * S * 4)
for i in 0..<(S * S) {
  let t = smooth(Double(m[i]) / 255)
  px[i * 4] = UInt8(Double(bg.0) + (Double(fg.0) - Double(bg.0)) * t)
  px[i * 4 + 1] = UInt8(Double(bg.1) + (Double(fg.1) - Double(bg.1)) * t)
  px[i * 4 + 2] = UInt8(Double(bg.2) + (Double(fg.2) - Double(bg.2)) * t)
}
let rgb = CGColorSpace(name: CGColorSpace.sRGB)!
let octx = CGContext(data: &px, width: S, height: S, bitsPerComponent: 8, bytesPerRow: S * 4, space: rgb, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
let out = octx.makeImage()!
let dest = CGImageDestinationCreateWithURL(URL(fileURLWithPath: dst) as CFURL, UTType.png.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(dest, out, nil)
CGImageDestinationFinalize(dest)
print("wrote \(dst) \(S)x\(S)")
