// Drives the app in the system WebKit. Usage: webkit-check URL WIDTH HEIGHT SCENARIO OUTDIR
// Scenario file: blocks starting "//// name [tap=CSS] [keys=text] [shot]", followed by async JavaScript whose return value is printed.
import AppKit
import WebKit
let a = CommandLine.arguments, W = Double(a[2])!, H = Double(a[3])!, out = a[5]
struct Step { var name = "", tap: String?, keys: String?, shot = false, js = "" }
var steps: [Step] = []
for line in try! String(contentsOfFile: a[4], encoding: .utf8).components(separatedBy: "\n") {
  if line.hasPrefix("//// ") {
    var s = Step()
    for (i, p) in line.dropFirst(5).components(separatedBy: " ").enumerated() {
      if i == 0 { s.name = p } else if p.hasPrefix("tap=") { s.tap = String(p.dropFirst(4)).replacingOccurrences(of: "~", with: " ") } else if p.hasPrefix("keys=") { s.keys = String(p.dropFirst(5)) } else if p == "shot" { s.shot = true }
    }
    steps.append(s)
  } else if !steps.isEmpty { steps[steps.count - 1].js += line + "\n" }
}
class Host: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
  var loaded: CheckedContinuation<Void, Never>?
  func webView(_ w: WKWebView, didFinish n: WKNavigation!) { loaded?.resume(); loaded = nil }
  func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) { print("LOAD FAILED", e.localizedDescription); loaded?.resume(); loaded = nil }
  func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { print("PAGE ERROR", m.body) }
}
class Win: NSWindow { override var canBecomeKey: Bool { true }; override var isKeyWindow: Bool { true } }
class Web: WKWebView { override func acceptsFirstMouse(for e: NSEvent?) -> Bool { true } }
@MainActor func run() async {
  let host = Host(), cfg = WKWebViewConfiguration()
  if ProcessInfo.processInfo.environment["KEEP"] == nil { cfg.websiteDataStore = .nonPersistent() }   // KEEP=1 keeps storage between runs
  cfg.limitsNavigationsToAppBoundDomains = true
  cfg.mediaTypesRequiringUserActionForPlayback = .all
  cfg.userContentController.add(host, name: "err")
  cfg.userContentController.addUserScript(WKUserScript(source: "addEventListener('error',e=>webkit.messageHandlers.err.postMessage(String(e.message||e.target?.src)),true);addEventListener('unhandledrejection',e=>webkit.messageHandlers.err.postMessage('rejection '+e.reason));addEventListener('securitypolicyviolation',e=>webkit.messageHandlers.err.postMessage('csp '+e.violatedDirective+' '+e.blockedURI))", injectionTime: .atDocumentStart, forMainFrameOnly: true))
  let win = Win(contentRect: NSRect(x: 40, y: 40, width: W, height: H), styleMask: [.borderless], backing: .buffered, defer: false)
  let web = Web(frame: NSRect(x: 0, y: 0, width: W, height: H), configuration: cfg); web.navigationDelegate = host
  win.contentView = web; win.orderFrontRegardless(); win.makeFirstResponder(web)
  func load() async { await withCheckedContinuation { c in host.loaded = c; web.load(URLRequest(url: URL(string: a[1])!)) }; try? await Task.sleep(nanoseconds: 500_000_000) }
  await load()
  for s in steps {
    if s.name == "reload" { await load() }
    if let sel = s.tap {
      let r = try? await web.callAsyncJavaScript("const b=document.querySelector(s)?.getBoundingClientRect(); return b?[b.x+b.width/2,b.y+b.height/2]:null", arguments: ["s": sel], contentWorld: .page) as? [Double]
      guard let p = r else { print("\(s.name): NO ELEMENT \(sel)"); continue }
      let at = web.convert(NSPoint(x: p[0], y: p[1]), to: nil)
      for t in [NSEvent.EventType.leftMouseDown, .leftMouseUp] { win.sendEvent(NSEvent.mouseEvent(with: t, location: at, modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: win.windowNumber, context: nil, eventNumber: 0, clickCount: 1, pressure: 1)!) }
      try? await Task.sleep(nanoseconds: 350_000_000)
    }
    for ch in s.keys ?? "" {
      let (c, code): (String, UInt16) = ch == "⏎" ? ("\r", 36) : ch == "_" ? (" ", 49) : ch == "⌫" ? ("\u{7f}", 51) : (String(ch), 0)
      for t in [NSEvent.EventType.keyDown, .keyUp] { let e = NSEvent.keyEvent(with: t, location: .zero, modifierFlags: ch.isUppercase ? .shift : [], timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: win.windowNumber, context: nil, characters: c, charactersIgnoringModifiers: c, isARepeat: false, keyCode: code)!; t == .keyDown ? web.keyDown(with: e) : web.keyUp(with: e) }
      try? await Task.sleep(nanoseconds: 60_000_000)
    }
    do { let v = try await web.callAsyncJavaScript(s.js, arguments: [:], contentWorld: .page); print("\(s.name): \(v.map { "\($0)" } ?? "-")") } catch { print("\(s.name): JS ERROR \((error as NSError).userInfo["WKJavaScriptExceptionMessage"] ?? error)") }
    if s.shot { if let img = try? await web.takeSnapshot(configuration: nil), let t = img.tiffRepresentation, let r = NSBitmapImageRep(data: t) { try? r.representation(using: .png, properties: [:])?.write(to: URL(fileURLWithPath: "\(out)/\(s.name)-\(Int(W)).png")) } }
  }
  exit(0)
}
setvbuf(stdout, nil, _IONBF, 0)
let app = NSApplication.shared; if ProcessInfo.processInfo.environment["DARK"] != nil { app.appearance = NSAppearance(named: .darkAqua) }
 app.setActivationPolicy(.accessory)
Task { @MainActor in await run() }
DispatchQueue.main.asyncAfter(deadline: .now() + 100) { print("TIMEOUT"); exit(2) }
app.run()
