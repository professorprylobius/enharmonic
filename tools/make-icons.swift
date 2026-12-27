// swift tools/make-icons.swift   (redraws the icons in icons/)
import AppKit
for (name, size, scale) in [("icon-180", 180, 1.0), ("icon-192", 192, 1.0), ("icon-512", 512, 1.0), ("icon-maskable-512", 512, 0.8)] {
  let s = CGFloat(size)
  let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: size, pixelsHigh: size, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
  NSGraphicsContext.saveGraphicsState(); NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
  let ink = NSColor(srgbRed: 0.09, green: 0.24, blue: 0.37, alpha: 1), paper = NSColor(srgbRed: 0.93, green: 0.96, blue: 0.98, alpha: 1)
  ink.setFill(); NSRect(x: 0, y: 0, width: s, height: s).fill()
  paper.setFill(); let half = NSBezierPath(); half.move(to: .init(x: 0, y: 0)); half.line(to: .init(x: s, y: 0)); half.line(to: .init(x: s, y: s)); half.close(); half.fill()
  func draw(_ t: String, _ x: CGFloat, _ y: CGFloat, _ c: NSColor) {
    let a = NSAttributedString(string: t, attributes: [.font: NSFont(name: "Georgia-Bold", size: s * 0.56 * scale) ?? .boldSystemFont(ofSize: s * 0.56 * scale), .foregroundColor: c]), b = a.size()
    a.draw(at: .init(x: s * (0.5 + (x - 0.5) * scale) - b.width / 2, y: s * (0.5 + (y - 0.5) * scale) - b.height / 2))
  }
  draw("♯", 0.29, 0.68, paper); draw("♭", 0.71, 0.34, ink)
  NSGraphicsContext.restoreGraphicsState()
  try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: "icons/\(name).png"))
}
