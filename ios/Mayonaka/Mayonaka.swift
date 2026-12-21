import UIKit
import WebKit
import Security
import UserNotifications

@main
final class AppDelegate: UIResponder, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    var window: UIWindow?
    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        let window = UIWindow(frame: UIScreen.main.bounds)
        window.rootViewController = StudyController()
        window.makeKeyAndVisible()
        self.window = window
        UNUserNotificationCenter.current().delegate = self
        return true
    }
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification,
                                withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        completionHandler([.banner, .sound])
    }
}

private enum KeyStore {
    static let query: [String: Any] = [
        kSecClass as String: kSecClassGenericPassword,
        kSecAttrService as String: Bundle.main.bundleIdentifier ?? "Mayonaka",
        kSecAttrAccount as String: "deepseek-writing"
    ]
    static func read() -> String? {
        var q = query
        q[kSecReturnData as String] = true
        var result: CFTypeRef?
        guard SecItemCopyMatching(q as CFDictionary, &result) == errSecSuccess,
              let data = result as? Data else { return nil }
        return String(data: data, encoding: .utf8)
    }
    static func save(_ key: String) -> Bool {
        let fields: [String: Any] = [kSecValueData as String: Data(key.utf8),
            kSecAttrAccessible as String: kSecAttrAccessibleWhenUnlockedThisDeviceOnly]
        let result = SecItemUpdate(query as CFDictionary, fields as CFDictionary)
        if result != errSecItemNotFound { return result == errSecSuccess }
        return SecItemAdd(query.merging(fields) { _, new in new } as CFDictionary, nil) == errSecSuccess
    }
}

final class StudyController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    private var web: WKWebView!
    private var grading = false
    private let site = Bundle.main.resourceURL!.appendingPathComponent("site/index.html")
    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.067, green: 0.063, blue: 0.102, alpha: 1)
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.add(self, name: "mayonaka")
        web = WKWebView(frame: .zero, configuration: config)
        web.isOpaque = false
        web.navigationDelegate = self
        web.uiDelegate = self
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(web)
        NSLayoutConstraint.activate([
            web.topAnchor.constraint(equalTo: view.topAnchor),
            web.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            web.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            web.trailingAnchor.constraint(equalTo: view.trailingAnchor)
        ])
        web.loadFileURL(site, allowingReadAccessTo: site.deletingLastPathComponent())
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let allowed = action.targetFrame?.isMainFrame == true && action.request.url?.standardizedFileURL == site.standardizedFileURL
        decisionHandler(allowed ? .allow : .cancel)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let alert = UIAlertController(title: "真夜英语", message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "取消", style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "确定", style: .default) { _ in completionHandler(true) })
        present(alert, animated: true)
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }

    private func reply(_ message: [String: Any]) {
        web.callAsyncJavaScript("window.mayonakaReply(msg)", arguments: ["msg": message], in: nil, in: .page, completionHandler: nil)
    }
    private func keyStatus(_ message: String = "") {
        reply(["kind": "key", "ready": KeyStore.read() != nil, "message": message])
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, message.webView === web, web.url?.standardizedFileURL == site.standardizedFileURL,
              let args = message.body as? [String: Any], let action = args["action"] as? String else { return }
        let text = args["text"] as? String ?? ""
        switch action {
        case "status": keyStatus()
        case "open":
            if let link = args["url"] as? String, let url = URL(string: link),
               ["https","mailto"].contains(url.scheme?.lowercased() ?? "") { UIApplication.shared.open(url) }
        case "copy": UIPasteboard.general.string = text
        case "share":
            let controller = UIActivityViewController(activityItems: [text], applicationActivities: nil)
            controller.popoverPresentationController?.sourceView = view
            controller.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
            present(controller, animated: true)
        case "plan":
            guard let times = args["times"] as? [String], let enabled = args["enabled"] as? Bool else { return }
            Task { await schedule(times, enabled: enabled) }
        case "key": editKey()
        case "grade":
            guard let id = args["id"] as? String, let rubric = args["rubric"] as? String,
                  let input = args["input"] as? String else { return }
            Task { await grade(id, rubric: rubric, input: input) }
        default: break
        }
    }

    private func schedule(_ times: [String], enabled: Bool) async {
        let center = UNUserNotificationCenter.current()
        let ids = (0..<7).map { "study-\($0)" }
        do {
            if enabled {
                guard times.count == 7, try await center.requestAuthorization(options: [.alert,.sound]) else {
                    reply(["kind":"plan","error":"请先在系统设置中允许真夜英语发送通知"]); return
                }
            }
            center.removePendingNotificationRequests(withIdentifiers: ids)
            if enabled {
                for (i,time) in times.enumerated() where time != "休" {
                    let fields = time.split(separator: ":").compactMap { Int($0) }
                    guard fields.count == 2, (0..<24).contains(fields[0]), (0..<60).contains(fields[1]) else { continue }
                    var date = DateComponents()
                    date.weekday = (i+1)%7+1
                    date.hour = fields[0]
                    date.minute = fields[1]
                    let content = UNMutableNotificationContent()
                    content.title = "真夜英语"
                    content.body = "到练习时间了。先翻一张预习卡吧。"
                    content.sound = .default
                    let trigger = UNCalendarNotificationTrigger(dateMatching: date, repeats: true)
                    try await center.add(UNNotificationRequest(identifier: ids[i], content: content, trigger: trigger))
                }
            }
            reply(["kind":"plan","enabled":enabled,"times":times,"message":enabled ? "每周提醒已保存" : "提醒已关闭"])
        } catch {
            center.removePendingNotificationRequests(withIdentifiers: ids)
            reply(["kind":"plan","error":"提醒未保存，请重新设置"])
        }
    }

    private func editKey() {
        let alert = UIAlertController(title: "DeepSeek 写作评分", message: "密钥存入本机钥匙串。主动评分会将题目、级别、词数和作文发给 DeepSeek，由你的 API 账户付费。", preferredStyle: .alert)
        alert.addTextField { field in
            field.placeholder = "输入自己的 API Key"
            field.isSecureTextEntry = true
            field.autocapitalizationType = .none
        }
        alert.addAction(UIAlertAction(title: "取消", style: .cancel))
        alert.addAction(UIAlertAction(title: "创建密钥", style: .default) { _ in
            UIApplication.shared.open(URL(string:"https://platform.deepseek.com/api_keys")!)
        })
        if KeyStore.read() != nil {
            alert.addAction(UIAlertAction(title: "移除密钥", style: .destructive) { [weak self] _ in
                let ok = SecItemDelete(KeyStore.query as CFDictionary) == errSecSuccess
                self?.keyStatus(ok ? "已移除" : "移除失败")
            })
        }
        alert.addAction(UIAlertAction(title: "保存", style: .default) { [weak self,weak alert] _ in
            let key = alert?.textFields?.first?.text?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
            guard key.range(of: "^sk-[A-Za-z0-9_-]{12,240}$",options:.regularExpression) != nil else {
                self?.keyStatus("请填写完整的 API Key"); return
            }
            self?.keyStatus(KeyStore.save(key) ? "已保存，提交时验证" : "保存失败")
        })
        present(alert, animated: true)
    }

    private func grade(_ id: String, rubric: String, input: String) async {
        func fail(_ text: String) { reply(["kind":"grade","id":id,"error":text]) }
        guard !grading, rubric.count < 3000, input.count <= 24000, let key = KeyStore.read() else {
            fail("请检查密钥或稍后重试"); return
        }
        grading = true
        defer { grading = false }
        let body: [String: Any] = [
            "model":"deepseek-flash","thinking":["type":"disabled"],"max_tokens":2304,
            "response_format":["type":"json_object"],"stream":false,
            "messages":[["role":"system","content":rubric],["role":"user","content":input]]
        ]
        do {
            var request = URLRequest(url: URL(string:"https://api.deepseek.com/chat/completions")!,timeoutInterval:75)
            request.httpMethod = "POST"
            request.setValue("Bearer \(key)",forHTTPHeaderField:"Authorization")
            request.setValue("application/json",forHTTPHeaderField:"Content-Type")
            request.httpBody = try JSONSerialization.data(withJSONObject: body)
            let session = URLSession(configuration: .ephemeral, delegate: NoRedirect(), delegateQueue: nil)
            defer { session.invalidateAndCancel() }
            let (data,response) = try await session.data(for:request)
            guard let status = (response as? HTTPURLResponse)?.statusCode, status == 200 else {
                fail("请求失败，请检查 DeepSeek 密钥、余额或网络"); return
            }
            guard data.count < 131072, let value = try JSONSerialization.jsonObject(with:data) as? [String:Any],
                  let first = (value["choices"] as? [[String:Any]])?.first, first["finish_reason"] as? String == "stop",
                  let message = first["message"] as? [String:Any], let result = message["content"] as? String else {
                fail("批改结果不完整，请重试"); return
            }
            reply(["kind":"grade","id":id,"content":result])
        } catch { fail("评分连接失败，请稍后重试") }
    }
}
private final class NoRedirect: NSObject, URLSessionTaskDelegate {
    func urlSession(_ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse,
                    newRequest request: URLRequest, completionHandler: @escaping (URLRequest?) -> Void) {
        completionHandler(nil)
    }
}
